from pydantic import BaseModel, Field
from enums import RolesEnum, CryptoCurrencyEnum
from datetime import datetime
from .user import Order


class CardNumberCreate(BaseModel):
    currency: CryptoCurrencyEnum
    number: str
    interval_start: int | None
    interval_end: int | None
    recipient_name: str | None
    is_sbp: bool = False
    bank: str | None = None

class CardNumberModel(CardNumberCreate):
    id: int
    is_active: bool


class UserIdentifier(BaseModel):
    user_id: int | None = None
    user_tg_id: int | None = None

class VerificationUserRequest(UserIdentifier):
    passport: str

class BlockUserRequest(UserIdentifier):
    block: bool

class SetUserRoleRequest(UserIdentifier):
    role: RolesEnum

class ChangeUserBalanceRequest(UserIdentifier):
    amount: float
    is_bonus: bool = False
    comment: str | None = None


class PaymentGatewayStat(BaseModel):
    name: str
    count: int
    total_amount: float = Field(
        description="Total amount in RUB calculated without fee")
    fee: float
    # total: float

class OrderStat(BaseModel):
    name: str
    count: int
    amount_in: float
    amount_out: float
    # profit: float

class JeneralStatistic(BaseModel):
    deposits_count: int
    deposits_total_amount: float
    withdrawals_count: int
    withdrawals_total_amount: float
    users_count: int
    #active_users_count: int
    orders_count: int
    payment_gateways_stats: list[PaymentGatewayStat]
    order_stats: list[OrderStat]
    net_income: float

class ActiveOrderStat(BaseModel):
    long_count: int
    long_total_amount: float
    short_count: int
    short_total_amount: float
    total_potential_profit: float
    active_orders: list[Order]

class UserProfileDetails(BaseModel):
    id: int
    tg_id: int
    username: str | None
    fname: str | None
    lname: str | None
    rub_balance: float

class UserProfileExtendedDetails(UserProfileDetails):
    phone: str | None = None
    vk_linked: bool
    passport: str | None
    registered_at: datetime = Field(alias='created_on')
    total_balance: float
    last_activity: datetime = Field(alias='last_login')
    is_verificated: bool
    is_blocked: bool
    income: float

class UserExtendedDetailsList(BaseModel):
    users: list[UserProfileExtendedDetails]
    total_pages: int

class PromocodeCreate(BaseModel):
    code: str
    activations: int
    amount: float

class PromocodeModel(PromocodeCreate):
    id: int

class ChangeBalanceOut(BaseModel):
    id: int
    user_id: int
    amount: float # in RUB
    is_bonus: bool
    is_trade_result: bool
    comment: str | None
    username: str | None
    created_at: datetime

class ChangeBalanceList(BaseModel):
    changes: list[ChangeBalanceOut]
    total_pages: int