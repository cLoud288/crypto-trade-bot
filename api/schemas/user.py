from pydantic import BaseModel, Field
from enums import TradesEnum, CryptoCurrencyEnum
from datetime import datetime
from pydantic import model_validator


class CryptoBalance(BaseModel):
    amount: float
    is_hidden: bool

class UserProfile(BaseModel):
    balance: float
    is_verificated: bool
    volume: float
    trades: int
    profit_trades: int
    loose_trades: int
    balances: dict[CryptoCurrencyEnum, CryptoBalance] = {}
    can_spin_fortune_wheel_today: bool
    fortune_wheel_filling: float
    fortune_wheel_filling_allowed: float
    vk_linked: bool
    is_subscribed: bool

class OrderCreate(BaseModel):
    currency: CryptoCurrencyEnum
    amount: float
    trade: TradesEnum
    duration: int

class Order(OrderCreate):
    id: int
    opened_at: datetime
    opening_price: float
    is_closed: bool
    closing_price: float | None
    closed_at: datetime | None
    profit: float | None

class OrderList(BaseModel):
    orders: list[Order]
    total_pages: int

class ChatCorrectionSearchParams(BaseModel):
    currency: CryptoCurrencyEnum
    start_date: datetime
    end_date: datetime | None = None

    @model_validator(mode='before') # for suppress pydantic warn
    def set_default_end_date(cls, values):
        if values.get('end_date') is None:
            values['end_date'] = datetime.now()
        return values

class ChartCorrection(BaseModel):
    currency: CryptoCurrencyEnum
    time: datetime
    price: float

class LoginLogCreate(BaseModel):
    device_info: str

class LoginLogDetails(LoginLogCreate):
    id: int
    user_id: int
    created_at: datetime
    ip: str


class InviteLinkCreate(BaseModel):
    fortune_wheel_duration: int
    count_of_profit_trades: int
    code: str

class InviteLinkDetails(InviteLinkCreate):
    id: int
    is_activated: bool
    created_at: datetime

    class Config:
        from_attributes = True

class InviteLinkDetailsList(BaseModel):
    links: list[InviteLinkDetails]
    total_pages: int