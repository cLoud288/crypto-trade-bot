from sqlalchemy import ForeignKey, Table, VARCHAR, Column, event
from sqlalchemy.orm import Mapped, mapped_column, relationship, DeclarativeBase, Session
from datetime import datetime, date, timedelta
from enums import (RolesEnum, TradesEnum, DepositMethodsEnum, WithdrawalMethodsEnum,
                    CryptoCurrencyEnum, DepositStatusEnum)
from sqlalchemy.ext.asyncio import AsyncAttrs
from random import randint


class Base(AsyncAttrs, DeclarativeBase):
    pass


user_activated_promocodes_assotiation_table = Table(
    "user_activated_promocodes",
    Base.metadata,
    Column("user_id", ForeignKey("users.id")),
    Column("promocode_id", ForeignKey("promocodes.id")),
)

class User(Base):
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    role: Mapped[RolesEnum] = mapped_column(default=RolesEnum.user)
    tg_id: Mapped[str] = mapped_column(VARCHAR(10), unique=True, nullable=False)
    fname: Mapped[str | None] = mapped_column(VARCHAR(100))
    lname: Mapped[str | None] = mapped_column(VARCHAR(100))
    username: Mapped[str | None] = mapped_column(VARCHAR(100))
    last_login: Mapped[datetime] = mapped_column(default=datetime.now)
    created_on: Mapped[datetime] = mapped_column(default=datetime.now)
    phone: Mapped[str | None] = mapped_column(VARCHAR(100), unique=True)
    ucaller_code: Mapped[str | None] = mapped_column(VARCHAR(100), unique=True)
    cryptobot_invoice_id: Mapped[int | None] = mapped_column(nullable=True, unique=True)
    count_of_profit_trades: Mapped[int] = mapped_column(
        default=0)  # кол-во сделок, которые пойдут в плюс
    fortune_wheel_filling: Mapped[float] = mapped_column(default=0)
    fortune_wheel_active_until: Mapped[date] = mapped_column(
        default=lambda: (datetime.now() - timedelta(days=1)).date())
    rub_balance: Mapped[int] = mapped_column(default=0, nullable=False)
    is_verificated: Mapped[bool] = mapped_column(default=False)
    is_subscribed: Mapped[bool] = mapped_column(default=False)
    vk_linked: Mapped[bool] = mapped_column(default=False)
    is_blocked: Mapped[bool] = mapped_column(default=False)
    passport: Mapped[str | None] = mapped_column(VARCHAR(30), default=None, unique=True)
    trades: Mapped[list['Trade']] = relationship(back_populates="user")
    deposits: Mapped[list['Deposit']] = relationship(back_populates="user")
    withdrawals: Mapped[list['Withdrawal']] = relationship(back_populates="user")
    swaps: Mapped[list['Swap']] = relationship(back_populates="user")
    balances: Mapped[list['Balances']] = relationship(back_populates="user")
    balances_log: Mapped[list['BalanceChangesLog']] = relationship(back_populates="user")
    login_logs: Mapped[list['LoginLog']] = relationship(back_populates='user')
    activated_promocodes: Mapped[list['Promocode']] = relationship(
        back_populates="users", secondary=user_activated_promocodes_assotiation_table)

class Trade(Base):
    __tablename__ = "trades"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="trades")
    currency: Mapped[CryptoCurrencyEnum]
    opened_at: Mapped[datetime] = mapped_column(default=datetime.now)
    opening_price: Mapped[float]
    closing_price: Mapped[float | None] = mapped_column(default=None)
    is_closed: Mapped[bool] = mapped_column(default=False)
    closed_at: Mapped[datetime | None] = mapped_column(default=None)
    amount: Mapped[int]
    profit: Mapped[float | None] = mapped_column(default=None)
    trade: Mapped[TradesEnum]
    must_win: Mapped[bool] = mapped_column(default=False)
    must_loose: Mapped[bool] = mapped_column(default=False)


class Withdrawal(Base):
    __tablename__ = "withdrawals"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="withdrawals")
    amount: Mapped[float]
    fee: Mapped[float] = mapped_column(default=0.0) # in USD
    currency: Mapped[CryptoCurrencyEnum]
    wallet_address: Mapped[str | None] = mapped_column(VARCHAR(100))
    method: Mapped[WithdrawalMethodsEnum] = mapped_column(
        default=WithdrawalMethodsEnum.manual)
    is_accepted: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    accepted_at: Mapped[datetime | None] = mapped_column(default=None)

class Deposit(Base):
    __tablename__ = "deposits"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="deposits")
    amount: Mapped[float]
    currency: Mapped[CryptoCurrencyEnum]
    method: Mapped[DepositMethodsEnum]
    invoice_id: Mapped[str | None] = mapped_column(VARCHAR(100),
        default=None) # not null only if have dependency of external API
    wallet_address: Mapped[str | None] = mapped_column(VARCHAR(100), default=None)
    fee: Mapped[float] = mapped_column(default=0.0) # i USD
    status: Mapped[DepositStatusEnum] = mapped_column(default=DepositStatusEnum.created)
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    accepted_at: Mapped[datetime | None] = mapped_column(default=None)

class BalanceChangesLog(Base):
    __tablename__ = "balance_changes_log"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="balances_log")
    amount: Mapped[float]
    is_bonus: Mapped[bool]
    is_trade_result: Mapped[bool] = mapped_column(default=False)
    comment: Mapped[str | None] = mapped_column(VARCHAR(1000), default=None)
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)

class Swap(Base):
    __tablename__ = 'swaps'

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="swaps")
    from_currency: Mapped[CryptoCurrencyEnum]
    from_currency_quantity: Mapped[float]
    to_currency: Mapped[CryptoCurrencyEnum]
    to_currency_quantity: Mapped[float]
    rate: Mapped[float] # in from_currency
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)


class Promocode(Base):
    __tablename__ = "promocodes"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(VARCHAR(100), nullable=False)
    amount: Mapped[float]
    activations_remains: Mapped[int]
    users: Mapped[list['User']] = relationship(
        back_populates="activated_promocodes", 
        secondary=user_activated_promocodes_assotiation_table)
    
class InviteLink(Base):
    __tablename__ = "invite_links"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    fortune_wheel_duration: Mapped[int] = mapped_column(default=0) # кол-во дней
    count_of_profit_trades: Mapped[int] = mapped_column(default=0)
    code: Mapped[str] = mapped_column(
        VARCHAR(10), unique=True, nullable=False,
        default=lambda: ''.join([randint(1,10) in range(10)]))
    is_activated: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)

class CardNumber(Base):
    __tablename__ = 'card_numbers'

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(VARCHAR(100), nullable=False)
    currency: Mapped[CryptoCurrencyEnum]
    interval_start: Mapped[int | None]
    interval_end: Mapped[int | None]
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)

    # only for RUB:
    recipient_name: Mapped[str | None] = mapped_column(
        VARCHAR(100), default=None) # None only when currency is not RUB
    bank: Mapped[str | None] = mapped_column(VARCHAR(100), default=None)
    is_sbp: Mapped[bool] = mapped_column(default=False)
    

class Balances(Base):
    __tablename__ = 'balances'

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = relationship(back_populates="balances")
    amount: Mapped[float] = mapped_column(default=0, nullable=False)
    currency: Mapped[CryptoCurrencyEnum]
    is_hidden: Mapped[bool] = mapped_column(default=True)

class ChartCorrection(Base):
    __tablename__ = 'chart_corrections'

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    currency: Mapped[CryptoCurrencyEnum]
    time: Mapped[datetime] = mapped_column(default=datetime.now)
    price: Mapped[float]

class FortuneWheelSpin(Base):
    __tablename__ = 'fortune_wheel_spins'

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    gain: Mapped[float]
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)

class AdminAccessCredentials(Base):
    __tablename__ = 'admin_access_credentials'

    id: Mapped[int] = mapped_column(primary_key=True)
    role: Mapped[RolesEnum] = mapped_column(default=RolesEnum.admin)
    username: Mapped[str] = mapped_column(VARCHAR(100), nullable=False)
    hashed_password: Mapped[str] = mapped_column(VARCHAR(100), nullable=False)
    allowed_ips: Mapped[list['AllowedIps']] = relationship(back_populates="credentials",
                                                               cascade='all, delete-orphan')

class AllowedIps(Base):
    __tablename__ = 'allowed_ips'

    id: Mapped[int] = mapped_column(primary_key=True)
    ip: Mapped[str] = mapped_column(VARCHAR(100), nullable=False)
    credentials_id: Mapped[int] = mapped_column(
        ForeignKey("admin_access_credentials.id"), nullable=False)
    credentials: Mapped[AdminAccessCredentials] = relationship(back_populates="allowed_ips")
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)


class LoginLog(Base):
    __tablename__ = 'login_logs'

    id: Mapped[int] = mapped_column(primary_key=True)
    ip: Mapped[str] = mapped_column(VARCHAR(15), nullable=False)
    device_info: Mapped[str] = mapped_column(VARCHAR(100))
    user_id: Mapped[int] = mapped_column(
        ForeignKey('users.id'), nullable=False
    )
    user: Mapped[User] = relationship(back_populates='login_logs')
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)

@event.listens_for(User, 'after_insert')
def user_after_insert(mapper, connection, target): # type: ignore
    DEFAULT_VISIBLE_CURRENCIES = {CryptoCurrencyEnum.rub, CryptoCurrencyEnum.bitcoin,
                                  CryptoCurrencyEnum.toncoin, CryptoCurrencyEnum.tether}
    with Session(bind=connection) as session:
        balances = []
        for currency in CryptoCurrencyEnum:
            if currency == CryptoCurrencyEnum.rub: continue
            balances.append(Balances(user_id=target.id, currency=currency,
                                     is_hidden=currency not in DEFAULT_VISIBLE_CURRENCIES))
        session.add_all(balances)
        session.commit()