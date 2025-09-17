from fastapi import APIRouter, Depends
from database.database import get_session
from typing import Annotated
from database.models import User
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import DepositDAO, UserDAO, WithdrawalDAO, OrdersDAO
from api.schemas import JeneralStatistic, ActiveOrderStat
import datetime as dt
from ..depends import check_admin


router = APIRouter()

@router.get('/statistic', response_model=JeneralStatistic)
async def get_statistic(session: Annotated[AsyncSession, Depends(get_session)],
                        admin: Annotated[User, Depends(check_admin)],
                        start_date: dt.datetime | None = None,
                        end_date: dt.datetime | None = None):
    user_dao = UserDAO(session)
    withdrawal_dao = WithdrawalDAO(session)
    deposit_dao = DepositDAO(session)
    order_dao = OrdersDAO(session)
    deposits_count, deposits_total_amount = await deposit_dao.get_stat(start_date, end_date)
    deposit_fee = await deposit_dao.calculate_fee(start_date, end_date)
    withdrawal_fee = await withdrawal_dao.calculate_fee(start_date, end_date)
    withdrawals_count, withdrawals_total_amount = await withdrawal_dao.get_stat(
        start_date, end_date)
    net_income = (deposits_total_amount - withdrawals_total_amount 
                  - deposit_fee - withdrawal_fee)
    return JeneralStatistic(
        users_count=await user_dao.get_new_users_count(start_date, end_date),
        deposits_count=deposits_count,
        deposits_total_amount=deposits_total_amount,
        withdrawals_count=withdrawals_count,
        withdrawals_total_amount=withdrawals_total_amount,
        orders_count=await order_dao.get_opening_orders_count(start_date, end_date),
        order_stats=await order_dao.get_stat(start_date, end_date),
        payment_gateways_stats=await deposit_dao.get_payment_gateway_stat(
            start_date, end_date),
        net_income=net_income
    )

@router.get('/order_stat', response_model=ActiveOrderStat)
async def get_active_order_stat(session: Annotated[AsyncSession, Depends(get_session)],
                                admin: Annotated[User, Depends(check_admin)]):
    return await OrdersDAO(session).get_active_orders_stat()