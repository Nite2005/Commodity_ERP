from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Broker, Commodity, Company, Contract, Party, PaymentTerm, Tax, Unit
from app.models.enums import ContractStatus, ContractType, RateType
from app.schemas.contract import ContractCreate, ContractUpdate, PrintOptions
from app.services.sequence_service import SequenceService
from app.utils.ids import as_db_id, db_get


def _format_party_address(party: Party | None) -> str | None:
    if not party:
        return None
    parts = [
        (party.address_line or "").strip(),
        (party.city or "").strip(),
        (party.state or "").strip(),
        (party.pincode or "").strip(),
    ]
    line = ", ".join(p for p in parts if p)
    return line or None


class ContractService:
    @staticmethod
    def _require_active_party(db: Session, party_id: UUID, label: str) -> Party:
        row = db_get(db, Party, party_id)
        if not row or not row.is_active:
            raise HTTPException(status_code=400, detail=f"{label} not found or inactive.")
        return row

    @staticmethod
    def _require_active_fk(db: Session, model, entity_id: UUID, label: str):
        row = db_get(db, model, entity_id)
        if not row or not getattr(row, "is_active", True):
            raise HTTPException(status_code=400, detail=f"{label} not found or inactive.")
        return row

    @staticmethod
    def _require_party_for_company(party: Party, company_id: str, label: str) -> None:
        p_comp = str(party.company_id or "").replace("-", "")
        c_comp = str(company_id or "").replace("-", "")
        if p_comp != c_comp:
            raise HTTPException(
                status_code=400,
                detail=f"{label} does not belong to the selected company.",
            )

    @staticmethod
    def _validate_parties_for_company(
        seller: Party, buyer: Party, company_id: str
    ) -> None:
        ContractService._require_party_for_company(seller, company_id, "Seller")
        ContractService._require_party_for_company(buyer, company_id, "Buyer")

    @staticmethod
    def _resolve_contract_no(db: Session, contract_no: str | None) -> str:
        if contract_no:
            no = contract_no.strip()
            if db.query(Contract).filter(Contract.contract_no == no).first():
                raise HTTPException(status_code=400, detail="Contract number already exists.")
            return no
        return SequenceService.next_code(db, "CONTRACT")

    @staticmethod
    def _initial_status(contract_type: ContractType) -> ContractStatus:
        if contract_type == ContractType.CANCEL:
            return ContractStatus.CANCELLED
        return ContractStatus.CONTRACT_OPEN

    @staticmethod
    def _apply_print_options(row: Contract, options: PrintOptions | None) -> None:
        if not options:
            return
        row.print_despatch_si = options.despatch_si
        row.print_tr_final_docs = options.tr_final_docs
        row.print_payment = options.payment

    @classmethod
    def create(cls, db: Session, payload: ContractCreate) -> Contract:
        company = cls._require_active_fk(db, Company, payload.company_id, "Company")
        seller = cls._require_active_party(db, payload.seller_id, "Seller")
        buyer = cls._require_active_party(db, payload.buyer_id, "Buyer")
        cls._validate_parties_for_company(seller, buyer, str(company.id))
        commodity = cls._require_active_fk(db, Commodity, payload.commodity_id, "Commodity")
        tax = cls._require_active_fk(db, Tax, payload.tax_id, "Tax")
        broker = (
            cls._require_active_fk(db, Broker, payload.broker_id, "Broker")
            if payload.broker_id
            else db.query(Broker).filter(Broker.is_active.is_(True)).first()
        )
        payment_term = (
            cls._require_active_fk(db, PaymentTerm, payload.payment_term_id, "Payment term")
            if payload.payment_term_id
            else None
        )
        weightment_unit = (
            cls._require_active_fk(db, Unit, payload.weightment_unit_id, "Weightment unit")
            if payload.weightment_unit_id
            else None
        )

        commodity_row = db_get(db, Commodity, payload.commodity_id)
        quality = payload.quality_allowance
        if quality is None and commodity_row:
            quality = commodity_row.quality_allowance

        contract_no = cls._resolve_contract_no(db, payload.contract_no)
        contract_date = payload.contract_date or date.today()

        row = Contract(
            contract_no=contract_no,
            contract_type=payload.contract_type,
            contract_date=contract_date,
            company_id=str(company.id),
            seller_id=str(seller.id),
            buyer_id=str(buyer.id),
            is_nominee=payload.is_nominee,
            commodity_id=str(commodity.id),
            quality_allowance=quality,
            notes=payload.notes,
            ship_to_details=payload.ship_to_details,
            packing=(payload.packing or "NA").strip(),
            qty_low=payload.qty_low,
            qty_high=payload.qty_high,
            qty_unit=payload.qty_unit,
            rate=payload.rate,
            rate_unit=payload.rate_unit,
            currency=payload.currency,
            tax_id=str(tax.id),
            payment_term_id=str(payment_term.id) if payment_term else None,
            weightment_unit_id=str(weightment_unit.id) if weightment_unit else None,
            despatch_from=payload.despatch_from,
            despatch_to=payload.despatch_to,
            broker_id=str(broker.id) if broker else None,
            broker_rate=payload.broker_rate if payload.broker_rate is not None else Decimal("0"),
            broker_rate_type=payload.broker_rate_type or RateType.FIXED,
            status=cls._initial_status(payload.contract_type),
        )
        cls._apply_print_options(row, payload.print_options)
        db.add(row)
        db.commit()
        db.refresh(row)
        return row

    @classmethod
    def update(cls, db: Session, contract_id: str, payload: ContractUpdate) -> Contract:
        row = db_get(db, Contract, contract_id)
        if not row:
            raise HTTPException(status_code=404, detail="Contract not found")
        if row.status == ContractStatus.CANCELLED:
            raise HTTPException(status_code=400, detail="Cancelled contracts cannot be updated.")

        data = payload.model_dump(exclude_unset=True)
        print_options = data.pop("print_options", None)

        seller_id = data.get("seller_id", row.seller_id)
        buyer_id = data.get("buyer_id", row.buyer_id)

        if "company_id" in data:
            comp = cls._require_active_fk(db, Company, data["company_id"], "Company")
            company_id = str(comp.id)
            data["company_id"] = company_id
        else:
            company_id = row.company_id

        if company_id:
            seller = cls._require_active_party(db, seller_id, "Seller")
            buyer = cls._require_active_party(db, buyer_id, "Buyer")
            cls._validate_parties_for_company(seller, buyer, company_id)

        despatch_from = data.get("despatch_from", row.despatch_from)
        despatch_to = data.get("despatch_to", row.despatch_to)
        if despatch_to < despatch_from:
            raise HTTPException(
                status_code=400, detail="Despatch To Date must be on or after From Date."
            )

        qty_low = data.get("qty_low", row.qty_low)
        qty_high = data.get("qty_high", row.qty_high)
        if Decimal(str(qty_high)) < Decimal(str(qty_low)):
            raise HTTPException(status_code=400, detail="Qty High must be >= Qty Low.")

        if "contract_no" in data and data["contract_no"]:
            no = data["contract_no"].strip()
            exists = db.query(Contract).filter(
                Contract.contract_no == no, Contract.id != row.id
            ).first()
            if exists:
                raise HTTPException(status_code=400, detail="Contract number already exists.")
            data["contract_no"] = no

        fk_map = {
            "company_id": ("Company", Company),
            "seller_id": ("Seller", Party),
            "buyer_id": ("Buyer", Party),
            "commodity_id": ("Commodity", Commodity),
            "tax_id": ("Tax", Tax),
            "broker_id": ("Broker", Broker),
            "payment_term_id": ("Payment term", PaymentTerm),
            "weightment_unit_id": ("Weightment unit", Unit),
        }
        for field, (label, model) in fk_map.items():
            if field in data and data[field] is not None:
                if field in ("seller_id", "buyer_id"):
                    fk_row = cls._require_active_party(db, data[field], label)
                else:
                    fk_row = cls._require_active_fk(db, model, data[field], label)
                data[field] = str(fk_row.id)

        # Changing type only resets status while the contract is still open.
        if "contract_type" in data and row.status == ContractStatus.CONTRACT_OPEN:
            row.status = cls._initial_status(data["contract_type"])

        for key, value in data.items():
            setattr(row, key, value)

        if print_options:
            cls._apply_print_options(row, PrintOptions(**print_options))

        db.commit()
        db.refresh(row)
        return row

    @staticmethod
    def close_contract(db: Session, contract_id: str, final_qty: Decimal) -> Contract:
        row = db_get(db, Contract, contract_id)
        if not row:
            raise HTTPException(status_code=404, detail="Contract not found")
        if row.status == ContractStatus.CANCELLED:
            raise HTTPException(status_code=400, detail="Cancelled contract cannot be closed.")

        if final_qty <= 0:
            raise HTTPException(status_code=400, detail="Final Quantity must be greater than zero.")

        fulfilled_qty = Decimal(str(row.fulfilled_qty or 0))
        billed_qty = Decimal(str(row.billed_qty or 0))
        committed_qty = max(fulfilled_qty, billed_qty)

        if committed_qty > 0 and final_qty < committed_qty:
            unit = row.qty_unit.value if hasattr(row.qty_unit, "value") else str(row.qty_unit)
            if fulfilled_qty > 0 and billed_qty > 0:
                committed_type = "delivered/billed"
            elif fulfilled_qty > 0:
                committed_type = "delivered"
            else:
                committed_type = "billed"
            raise HTTPException(
                status_code=400,
                detail=f"Final Quantity ({final_qty} {unit}) cannot be less than already {committed_type} quantity ({committed_qty} {unit}).",
            )

        row.final_qty = final_qty
        row.status = ContractStatus.CLOSED
        db.commit()
        db.refresh(row)
        return row

    @staticmethod
    def billing_quantity(contract: Contract) -> Decimal:
        if contract.final_qty is not None:
            return Decimal(str(contract.final_qty))
        return Decimal(str(contract.qty_high))

    @classmethod
    def balance(cls, contract: Contract) -> dict:
        billing_qty = cls.billing_quantity(contract)
        fulfilled = Decimal(str(contract.fulfilled_qty))
        billed = Decimal(str(contract.billed_qty or 0))
        tolerance = Decimal(str(contract.tolerance_percent))
        max_allowed = billing_qty + (billing_qty * tolerance / Decimal("100"))
        remaining = max(Decimal("0"), billing_qty - fulfilled)
        remaining_billable = max(Decimal("0"), billing_qty - billed)
        return {
            "contract_no": contract.contract_no,
            "billing_qty": billing_qty,
            "qty_low": Decimal(str(contract.qty_low)),
            "qty_high": Decimal(str(contract.qty_high)),
            "final_qty": Decimal(str(contract.final_qty)) if contract.final_qty is not None else None,
            "fulfilled_qty": fulfilled,
            "billed_qty": billed,
            "remaining_qty": remaining,
            "remaining_billable": remaining_billable,
            "max_allowed_qty": max_allowed,
            "tolerance_percent": tolerance,
            "status": contract.status,
        }

    @staticmethod
    def to_detail(contract: Contract) -> dict:
        seller = contract.seller
        buyer = contract.buyer
        return {
            **{c.name: getattr(contract, c.name) for c in contract.__table__.columns},
            "seller_name": seller.name if seller else None,
            "seller_address": _format_party_address(seller),
            "seller_gst_tin": seller.gst_tin if seller else None,
            "seller_bank_name": seller.bank_name if seller else None,
            "seller_account_no": seller.account_no if seller else None,
            "seller_ifsc_code": seller.ifsc_code if seller else None,
            "buyer_name": buyer.name if buyer else None,
            "buyer_address": _format_party_address(buyer),
            "buyer_gst_tin": buyer.gst_tin if buyer else None,
            "buyer_bank_name": buyer.bank_name if buyer else None,
            "buyer_account_no": buyer.account_no if buyer else None,
            "buyer_ifsc_code": buyer.ifsc_code if buyer else None,
            "company_name": contract.company.name if contract.company else None,
            "company_address": contract.company.address if contract.company else None,
            "company_gstin": contract.company.gst_tin if contract.company else None,
            "company_phone": contract.company.phone if contract.company else None,
            "commodity_name": contract.commodity.commodity_name if contract.commodity else None,
            "commodity_short_name": (
                contract.commodity.comm_short_name if contract.commodity else None
            ),
            "tax_name": contract.tax.tax_name if contract.tax else None,
            "broker_name": contract.broker.broker_name if contract.broker else None,
            "payment_term_name": (
                contract.payment_term.term_name if contract.payment_term else None
            ),
            "weightment_unit_name": (
                contract.weightment_unit.unit_name if contract.weightment_unit else None
            ),
        }
