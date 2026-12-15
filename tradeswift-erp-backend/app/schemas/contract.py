from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import ContractStatus, ContractType, Currency, QtyUnit, RateType


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PrintOptions(BaseModel):
    despatch_si: bool = False
    tr_final_docs: bool = False
    payment: bool = False


class ContractCreate(BaseModel):
    contract_no: str | None = Field(default=None, max_length=20)
    contract_type: ContractType
    contract_date: date | None = None
    company_id: UUID
    seller_id: UUID
    buyer_id: UUID
    is_nominee: bool = False
    commodity_id: UUID
    quality_allowance: str | None = Field(default=None, max_length=1000)
    notes: str | None = None
    ship_to_details: str | None = None
    packing: str = Field(default="NA", max_length=100)
    qty_low: Decimal = Field(gt=0)
    qty_high: Decimal = Field(gt=0)
    qty_unit: QtyUnit
    rate: Decimal = Field(gt=0)
    rate_unit: QtyUnit | None = None
    currency: Currency = Currency.INR
    tax_id: UUID
    payment_term_id: UUID | None = None
    weightment_unit_id: UUID | None = None
    despatch_from: date
    despatch_to: date
    broker_id: UUID | None = None
    broker_rate: Decimal = Field(default=Decimal("0"), ge=0)
    broker_rate_type: RateType = RateType.FIXED
    print_options: PrintOptions | None = None

    @model_validator(mode="after")
    def validate_contract(self):
        if self.despatch_to < self.despatch_from:
            raise ValueError("Despatch To Date must be on or after From Date.")
        if self.qty_high < self.qty_low:
            raise ValueError("Qty High must be greater than or equal to Qty Low.")
        return self


class ContractUpdate(BaseModel):
    contract_no: str | None = Field(default=None, max_length=20)
    contract_type: ContractType | None = None
    contract_date: date | None = None
    company_id: UUID | None = None
    seller_id: UUID | None = None
    buyer_id: UUID | None = None
    is_nominee: bool | None = None
    commodity_id: UUID | None = None
    quality_allowance: str | None = Field(default=None, max_length=1000)
    notes: str | None = None
    ship_to_details: str | None = None
    packing: str | None = Field(default=None, max_length=100)
    qty_low: Decimal | None = Field(default=None, gt=0)
    qty_high: Decimal | None = Field(default=None, gt=0)
    qty_unit: QtyUnit | None = None
    rate: Decimal | None = Field(default=None, gt=0)
    rate_unit: QtyUnit | None = None
    currency: Currency | None = None
    tax_id: UUID | None = None
    payment_term_id: UUID | None = None
    weightment_unit_id: UUID | None = None
    despatch_from: date | None = None
    despatch_to: date | None = None
    broker_id: UUID | None = None
    broker_rate: Decimal | None = Field(default=None, ge=0)
    broker_rate_type: RateType | None = None
    print_options: PrintOptions | None = None


class ContractClosure(BaseModel):
    final_qty: Decimal = Field(gt=0)


class ContractResponse(ORMModel):
    id: UUID
    contract_no: str
    contract_type: ContractType
    contract_date: date
    company_id: UUID | None
    seller_id: UUID
    buyer_id: UUID
    is_nominee: bool
    commodity_id: UUID
    quality_allowance: str | None
    notes: str | None = None
    ship_to_details: str | None = None
    packing: str | None = None
    qty_low: Decimal
    qty_high: Decimal
    qty_unit: QtyUnit
    rate: Decimal
    rate_unit: QtyUnit | None = None
    currency: Currency
    tax_id: UUID
    payment_term_id: UUID | None
    weightment_unit_id: UUID | None
    despatch_from: date
    despatch_to: date
    broker_id: UUID | None = None
    broker_rate: Decimal | None = None
    broker_rate_type: RateType = RateType.FIXED
    final_qty: Decimal | None
    tolerance_percent: Decimal
    fulfilled_qty: Decimal
    billed_qty: Decimal = Decimal("0")
    status: ContractStatus
    print_despatch_si: bool
    print_tr_final_docs: bool
    print_payment: bool
    version: int
    is_active: bool
    created_at: datetime


class ContractDetailResponse(ContractResponse):
    company_name: str | None = None
    company_address: str | None = None
    company_gstin: str | None = None
    company_phone: str | None = None
    seller_name: str | None = None
    seller_address: str | None = None
    seller_gst_tin: str | None = None
    seller_bank_name: str | None = None
    seller_account_no: str | None = None
    seller_ifsc_code: str | None = None
    buyer_name: str | None = None
    buyer_address: str | None = None
    buyer_gst_tin: str | None = None
    buyer_bank_name: str | None = None
    buyer_account_no: str | None = None
    buyer_ifsc_code: str | None = None
    commodity_name: str | None = None
    commodity_short_name: str | None = None
    tax_name: str | None = None
    broker_name: str | None = None
    payment_term_name: str | None = None
    weightment_unit_name: str | None = None


class ContractCreateResponse(BaseModel):
    status: str = "SUCCESS"
    contract_no: str
    message: str = "Contract created successfully"
    id: UUID


class ContractBalanceResponse(BaseModel):
    contract_no: str
    billing_qty: Decimal
    qty_low: Decimal
    qty_high: Decimal
    final_qty: Decimal | None
    fulfilled_qty: Decimal
    billed_qty: Decimal = Decimal("0")
    remaining_qty: Decimal
    remaining_billable: Decimal = Decimal("0")
    max_allowed_qty: Decimal
    tolerance_percent: Decimal
    status: ContractStatus
