from ..models import User, Trade, Balances
from enums import CryptoCurrencyEnum, TradesEnum
from sqlalchemy import select, func, or_, and_, not_, update
from .base import BaseDAO
from datetime import datetime
from aiocryptopay.models.invoice import Invoice as CryptobotInvoice


class UserDAO(BaseDAO[User]):
    model = User

    async def get_by_tg_id(self, tg_id) -> User | None:
        return await self.session.scalar(select(User).where(User.tg_id == tg_id))

    async def get_by_query(self, q: str, page_id: int | None=None,
                            page_size: int | None=None):
        base_query = (select(self.model)
            .where(or_(
                User.tg_id.contains(q),
                User.fname.contains(q),
                User.lname.contains(q),
                User.username.contains(q)
            )))
        final_query = (base_query
            .order_by(User.id)
            .offset(page_id*page_size)
            .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count
    
    async def verif(self, user: User, passport: str):
        user.is_verificated = True
        user.passport = passport
        self.session.add(user)

    async def change_currency_visibility(self, user: User, currency: CryptoCurrencyEnum):
        await self.session.execute(
            update(Balances)
            .where(Balances.user_id==user.id,
                   Balances.currency==currency)
            .values(is_hidden=not_(Balances.is_hidden))
        )
        
    async def swap(self, user: User,
                    from_currency_quantity: float,
                    to_currency_quantity: float,
                    from_currency: CryptoCurrencyEnum,
                    to_currency: CryptoCurrencyEnum):
        await self.change_balance(user.id, from_currency, -from_currency_quantity)
        await self.change_balance(user.id, to_currency, to_currency_quantity)

    async def get_trading_volume(self, user: User) -> float:
        return await self.session.scalar(
            select(func.sum(Trade.amount))
            .where(Trade.user_id == user.id)
        ) or 0

    async def get_profit_trades_count(self, user: User) -> int:
        return await self.session.scalar(
            select(func.count())
            .where(Trade.user_id == user.id,
                   Trade.is_closed == True,
                   or_(
                       and_(
                           Trade.closing_price >= Trade.opening_price,
                           Trade.trade == TradesEnum.long
                       ),
                       and_(
                           Trade.closing_price <= Trade.opening_price,
                           Trade.trade == TradesEnum.short
                       )
                   ))
        )

    async def get_loss_trades_count(self, user: User) -> int:
        return await self.session.scalar(
            select(func.count())
            .where(Trade.user_id == user.id,
                   Trade.is_closed == True,
                   or_(
                       and_(
                           Trade.closing_price < Trade.opening_price,
                           Trade.trade == TradesEnum.long
                       ),
                       and_(
                           Trade.closing_price > Trade.opening_price,
                           Trade.trade == TradesEnum.short
                       )
                   ))
        )
    
    async def get_balance(self, user: User, currency: CryptoCurrencyEnum):
        if currency == CryptoCurrencyEnum.rub:
            return user.rub_balance
        return await self.session.scalar(
            select(Balances.amount)
            .where(Balances.user_id==user.id,
                   Balances.currency==currency)
        )

    async def change_balance(self, user_id: int, currency: CryptoCurrencyEnum,
                              amount: float):
        if currency == CryptoCurrencyEnum.rub:
            await self.session.execute(
                update(User)
                .where(User.id==user_id)
                .values(rub_balance=User.rub_balance+amount))
        else:
            await self.session.execute(
                update(Balances)
                .where(Balances.user_id==user_id,
                       Balances.currency==currency)
                .values(amount=Balances.amount+amount))

    async def accept_cb_invoice(self, user: User, invoice: CryptobotInvoice):
        await self.session.execute(
            update(User)
            .where(User.id==user.id)
            .values(cryptobot_invoice_id=None)
        )
        
    
    async def get_by_cb_invoice_id(self, invoice_id: int) -> User | None:
        return await self.session.scalar(
            select(User)
            .where(User.cryptobot_invoice_id==invoice_id)
        )
    
    async def get_new_users_count(self, start_date: datetime | None,
                                  end_date: datetime | None):
        return await self.session.scalar(
            select(func.count())
            .where(User.created_on <= (end_date or datetime.max),
                   User.created_on >= (start_date or datetime.min))
        )
    
    