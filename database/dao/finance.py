from ..models import User, Withdrawal, Deposit, Balances, Swap, BalanceChangesLog, Trade
from api.schemas import WithdrawalCreate, DepositCreate as DepositModel, PaymentGatewayStat
from .base import BaseDAO
from .user import UserDAO
from sqlalchemy import select, func, update, case, or_
from sqlalchemy.orm import selectinload
from datetime import datetime, timedelta
from enums import CryptoCurrencyEnum, DepositStatusEnum, CurrencyEnum
import config
from utils import currency_exchange, binance_ws


class BaseFinModelDAO[T](BaseDAO[T]):
    model: Swap | BalanceChangesLog | Deposit | Withdrawal

    async def get_by_user(self, page_id: int | None=None, page_size: int | None=None,
                          user: User=None) -> tuple[list[T], int]:
        base_query = (select(self.model)
            .where(self.model.user_id == user.id)
            .options(selectinload(self.model.user)))
        final_query = (base_query
            .order_by(self.model.id)
            .offset(page_id*page_size)
            .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count

    async def load_all_with_user(self, page_id: int | None=None, page_size: int | None=None,
                                 q:str | None=None) -> tuple[list[T], int]:
        '''return tuple (all models in page, total count)'''
        base_query = (select(self.model)
            .join(User)
            .where(User.username.contains(q or ''))
            .options(selectinload(self.model.user)))
        final_query = (base_query
            .order_by(self.model.id)
            .offset(page_id*page_size)
            .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        swaps = (await self.session.scalars(final_query)).all()
        return swaps, count

    async def _gen_cases_for_price_calculation(self):
        '''generate expression for price convertion to USD from each currency'''
        currency_rates = {}
        for crypto in CryptoCurrencyEnum:
            if crypto == CryptoCurrencyEnum.rub: 
                currency_rates[crypto] = await currency_exchange.convert_to_usd(
                    CurrencyEnum.rub, 1)
            elif crypto == CryptoCurrencyEnum.tether: 
                currency_rates[crypto] = 1
            else:
                currency_rates[crypto] = await binance_ws.get_price(crypto)
        amount_in_base_currency = case(
        *[(self.model.currency == currency, self.model.amount * rate) 
          for currency, rate in currency_rates.items()],
        else_=self.model.amount
        )
        return amount_in_base_currency
    

class WithdrawalDAO(BaseFinModelDAO[Withdrawal]):
    model = Withdrawal

    async def get_withdrawals(self, user: User):
        return await self.session.scalars(
            select(Withdrawal)
            .where(Withdrawal.user_id == user.id))
    
    async def calculate_fee(self, start_date: datetime | None,
                                  end_date: datetime | None) -> float:
        return (await self.session.scalar(
            select(func.sum(Withdrawal.fee))
            .where(Withdrawal.created_at <= (end_date or datetime.max),
                   Withdrawal.created_at >= (start_date or datetime.min))) or 0.0)

    async def create_withdrawal(self, withdrawal: WithdrawalCreate, user: User):
        withdrawal_model = Withdrawal(
            user_id=user.id,
            **withdrawal.model_dump()
        )
        if withdrawal_model.currency == CryptoCurrencyEnum.rub:
            withdrawal_model.fee = withdrawal.amount * 0.15
        await UserDAO(self.session).change_balance(
            user_id=user.id, currency=withdrawal.currency, amount=-withdrawal.amount)
        self.session.add(withdrawal_model)

    async def close_withdrawal(self, withdrawal: Withdrawal):
        withdrawal.is_accepted = True
        withdrawal.accepted_at = datetime.now()
        self.session.add(withdrawal)

    async def get_by_currency(self, user: User, currency: CryptoCurrencyEnum):
        return (await self.session.scalars(
            select(Withdrawal)
            .where(Withdrawal.user_id==user.id, 
                   Withdrawal.currency == currency)
        )).all()
    
    async def get_stat(self, start_date: datetime | None,
                                  end_date: datetime | None) -> tuple[int, float]:
        return (await self.session.execute(
            select(func.count(),
                   func.coalesce(
                       func.sum(await self._gen_cases_for_price_calculation()), 0.0))
            .where(Withdrawal.created_at <= (end_date or datetime.max),
                   Withdrawal.created_at >= (start_date or datetime.min),
                   Withdrawal.is_accepted == True))).first()

    async def get_total_amount_for_user(self, user_id: int) -> float:
        return (await self.session.scalar(
            select(func.coalesce(
                func.sum(await self._gen_cases_for_price_calculation()), 0.0))
            .where(Withdrawal.user_id == user_id,
                   Withdrawal.is_accepted == True)))
        

class DepositDAO(BaseFinModelDAO[Deposit]):
    model = Deposit

    def create_deposit(self, deposit: DepositModel, user: User, is_pending: bool = False,
                        invoice_id: str | None = None, wallet_address: str | None = None,
                        fee: float=0):
        deposit_orm = Deposit(
            user_id=user.id,
            amount=deposit.amount,
            method=deposit.method,
            currency=deposit.currency,
            invoice_id=invoice_id,
            wallet_address=wallet_address,
            fee=fee
        )
        if is_pending:
            deposit_orm.status = DepositStatusEnum.pending
        self.session.add(deposit_orm)
        return deposit_orm

    async def calculate_fee(self, start_date: datetime | None,
                                  end_date: datetime | None) -> float:
        return (await self.session.scalar(
            select(func.sum(Deposit.fee))
            .where(Deposit.created_at <= (end_date or datetime.max),
                   Deposit.created_at >= (start_date or datetime.min))) or 0.0)

    async def close_deposit(self, deposit: Deposit):
        await UserDAO(self.session).change_balance(
            user_id=deposit.user_id, currency=deposit.currency, amount=deposit.amount
        )            
        deposit.status = DepositStatusEnum.accepted
        deposit.accepted_at = datetime.now()
        self.session.add(deposit)
        user = await self.session.get(User, deposit.user_id)
        if user.fortune_wheel_active_until < (datetime.now() + timedelta(days=30)).date():
            user.fortune_wheel_filling += await currency_exchange.get_rate(
                deposit.currency, CryptoCurrencyEnum.rub, deposit.amount
            )
            if user.fortune_wheel_filling >= config.FORTUNE_WHEEL_AVAILABLE_AFTER:
                user.fortune_wheel_active_until += timedelta(days=31)
                user.fortune_wheel_filling = 0
            self.session.add(user)
            
    async def get_unaccepted_deposits(self):
        return await self.session.scalars(
            select(Deposit)
            .where(Deposit.status == DepositStatusEnum.pending)
        )

    async def get_deposit_by_cb_invoice_id(self, invoice_id: int):
        return await self.session.scalar(
            select(Deposit)
            .where(Deposit.invoice_id==str(invoice_id))
        )
    
    async def get_by_currency(self, user: User, currency: CryptoCurrencyEnum):
        return (await self.session.scalars(
            select(Deposit)
            .where(Deposit.user_id==user.id, 
                   Deposit.currency == currency)
        )).all()
    
    async def get_stat(self, start_date: datetime | None,
                                  end_date: datetime | None) -> tuple[list,float]:
        query = select(
            func.count().label("deposit_count"),
            func.coalesce(func.sum(await self._gen_cases_for_price_calculation()), 0.0)
            .label("total_amount")
        ).where(
            Deposit.created_at <= (end_date or datetime.max),
            Deposit.created_at >= (start_date or datetime.min),
            Deposit.status == DepositStatusEnum.accepted
        )
        result = await self.session.execute(query)
        row = result.fetchone()

        return row.deposit_count, row.total_amount

    async def get_payment_gateway_stat(self, start_date: datetime | None,
                                  end_date: datetime | None) -> list[PaymentGatewayStat]:
        data = await self.session.execute(
            select(Deposit.method.label('name'),
                   func.count().label('count'),
                   func.coalesce(
                       func.sum(await self._gen_cases_for_price_calculation()), 0.0)
                       .label("amount"),
                   func.sum(Deposit.fee).label('fee'))
            .where(Deposit.created_at <= (end_date or datetime.max),
                   Deposit.created_at >= (start_date or datetime.min),
                   Deposit.status == DepositStatusEnum.accepted)
            .group_by(Deposit.method)
        )
        return [PaymentGatewayStat(name=row.name.value, count=row.count,
                                   total_amount=row.amount,
                                   fee=row.fee) for row in data.all()]

    async def get_by_status(self, is_pending: bool, page_id: int,
                            page_size: int) -> tuple[list[Deposit], int]:
        if is_pending:
            base_query = select(Deposit).where(Deposit.status == DepositStatusEnum.pending)
        else:
            base_query = select(Deposit).where(Deposit.status != DepositStatusEnum.pending)
        final_query = (base_query
                       .order_by(Deposit.id)
                       .offset(page_id * page_size)
                       .limit(page_size)
                       .options(selectinload(Deposit.user)))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count
    
    async def get_total_amount_for_user(self, user_id: int) -> float:
        return (await self.session.scalar(
            select(func.coalesce(
                func.sum(await self._gen_cases_for_price_calculation()), 0.0))
            .where(Deposit.user_id == user_id,
                   Deposit.status == DepositStatusEnum.accepted)))

class SwapDAO(BaseFinModelDAO[Swap]):
    model = Swap
    
    async def get_by_currency(self, user: User, currency: CryptoCurrencyEnum):
        return (await self.session.scalars(
            select(Swap)
            .where(
                or_(
                    Swap.from_currency == currency,
                    Swap.to_currency == currency),
                Swap.user_id == user.id))
            ).all()

class BalanceLogDAO(BaseFinModelDAO[BalanceChangesLog]):
    model = BalanceChangesLog
    
    async def create_order_info(self, profit: float, user_id: int, order: Trade):
        log = BalanceChangesLog(
            amount=profit, user_id=user_id, is_bonus=False,
            is_trade_result=True,
            comment=f'Ставка на {order.currency.value} {order.trade.value.upper()}'
             f' (сумма: {order.amount}$)')
        self.session.add(log)