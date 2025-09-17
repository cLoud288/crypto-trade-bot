from ..models import User, Trade
from enums import TradesEnum, CryptoCurrencyEnum
from sqlalchemy import select, func, update
from sqlalchemy.orm import selectinload
from .base import BaseDAO
from .finance import BalanceLogDAO
from .user import UserDAO
from datetime import datetime, timedelta
from utils import coin_gecko_client, binance_ws
from api.schemas import OrderCreate, Order, OrderStat, ActiveOrderStat
import decimal
import config


class OrdersDAO(BaseDAO[Trade]):
    model = Trade

    async def get_orders(self, user: User, filter: str):
        s = False if filter == 'opened' else True
        orders = (await self.session.scalars(
            select(Trade)
            .where(Trade.user_id == user.id,
                   Trade.is_closed == s))).all()
        if filter == 'opened':
            for order in orders:
                order.profit = self._calculate_profit(
                    order, await binance_ws.get_price(order.currency))
        return orders
    
    async def get_all_orders(self, user: User):
        return await self.session.scalars(
            select(Trade)
            .where(Trade.user_id == user.id))
    
    async def create_order(self,
                            order: OrderCreate, user: User, opening_price: float) -> Trade:
        trade = Trade(
            user_id=user.id,
            currency=order.currency,
            amount=order.amount,
            trade=order.trade,
            closed_at=datetime.now()+timedelta(seconds=order.duration),
            opening_price=opening_price,
        )
        if user.count_of_profit_trades > 0:
            trade.must_win = True
            user.count_of_profit_trades -= 1
        await UserDAO(self.session).change_balance(
            user_id=user.id, currency=CryptoCurrencyEnum.tether, amount=-order.amount)
        self.session.add(user)
        self.session.add(trade)
        return trade

    def _calculate_profit(self, order: Trade, closing_price: float) -> int:
        if closing_price >= order.opening_price:
            return round(order.amount * config.ORDER_WIN_PROFIT_PERCENT, 2)
        return -order.amount
        # price_change_percent = ((closing_price - order.opening_price)
        #                          / order.opening_price) * 100

        # if order.trade == TradesEnum.short:
        #     price_change_percent = -price_change_percent

        # profit = order.amount * (price_change_percent / 100)
        # return round(profit, 2)
    
    async def close_trade(self, trade: Trade, closing_price: float):
        trade.closing_price = closing_price
        await self.session.flush()
        profit = self._calculate_profit(trade, closing_price)
        await UserDAO(self.session).change_balance(
            user_id=trade.user_id,
            currency=CryptoCurrencyEnum.tether,
            amount=trade.amount+profit
        )
        await BalanceLogDAO(self.session).create_order_info(
            user_id=trade.user_id, profit=profit, order=trade
        )
        trade.profit = profit
        trade.is_closed = True
        self.session.add(trade)

    async def close_overdue_trades(self):
        overdue_trades = await self.session.scalars(
            select(Trade)
            .where(Trade.is_closed == False)
            .where(Trade.closed_at <= datetime.now()))
        for trade in overdue_trades:
            closing_price = await coin_gecko_client.get_price_at(
                currency=trade.currency, date=trade.closed_at)
            await self.close_trade(trade, closing_price)

    async def get_opening_orders_count(self, start_date: datetime | None,
                                  end_date: datetime | None) -> int:
        return await self.session.scalar(
            select(func.count())
            .where(Trade.opened_at <= (end_date or datetime.max),
                   Trade.opened_at >= (start_date or datetime.min))
        )
    
    async def get_stat(self, start_date: datetime | None,
                       end_date: datetime | None) -> list[OrderStat]:
        data = await self.session.execute(
            select(Trade.currency.label('name'),
                   func.sum(Trade.amount).label('trade_in'),
                   func.sum(Trade.profit).label('trade_profit'),
                   func.count().label('count'))
            .where(Trade.opened_at <= (end_date or datetime.max),
                   Trade.opened_at >= (start_date or datetime.min))
            .group_by(Trade.currency)
        )
        null = decimal.Decimal(0)
        return [OrderStat(name=row.name.value+'USDT', amount_in=row.trade_in or null,
                           amount_out=(row.trade_in or null)+decimal.Decimal(row.trade_profit or 0),
                           count=row.count) for row in data.all()]
    

    async def get_active_orders_stat(self) -> ActiveOrderStat:
        active_orders = (await self.session.scalars(
            select(Trade)
            .where(Trade.is_closed == False)
        )).all()
        stat = ActiveOrderStat(
            long_count=0,
            long_total_amount=0,
            short_count=0,
            short_total_amount=0,
            total_potential_profit=0,
            active_orders=[]
        )
        for order in active_orders:
            if order.trade == TradesEnum.long:
                stat.long_count += 1
                stat.long_total_amount += order.amount
            else:
                stat.short_count += 1
                stat.short_total_amount += order.amount
            actual_price = await binance_ws.get_price(order.currency)
            profit = self._calculate_profit(order, actual_price)
            stat.total_potential_profit += profit
            stat.active_orders.append(Order(
                id=order.id,
                trade=order.trade,
                currency=order.currency,
                amount=order.amount,
                duration=(order.closed_at - order.opened_at).total_seconds(),
                is_closed=order.is_closed,
                opened_at=order.opened_at,
                closing_price=actual_price,
                opening_price=order.opening_price,
                closed_at=None,
                profit=profit
            ))
        return stat

    async def get_amount_in_orders(self, user: User) -> float:
        amount = 0
        orders = await self.session.scalars(
            select(Trade)
            .where(Trade.user_id == user.id, Trade.is_closed == False)
        )
        for order in orders.all():
            amount += order.amount
            amount += self._calculate_profit(
                order, await binance_ws.get_price(order.currency))
        return amount    
    
    async def get_by_user(self, user: User, page_id: int, page_size: int):
        base_query = (select(Trade)
                      .where(Trade.user_id == user.id)
                      .options(selectinload(Trade.user)))
        final_query = (base_query
                       .order_by(Trade.id)
                       .offset(page_id*page_size)
                       .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count
