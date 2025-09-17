from fastapi import APIRouter, Depends, HTTPException
from database.database import get_session
from typing import Annotated
from database.models import User, BalanceChangesLog
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import (DepositDAO, UserDAO, WithdrawalDAO,
                           OrdersDAO, SwapDAO, BalanceLogDAO)
from api.schemas import (Order, OrderList,
                           SwapExtendedDetails,SwapExtendedDetailsList,
                           ChangeUserBalanceRequest, ChangeBalanceOut, ChangeBalanceList,
                           DepositExtendedDetails, DepositsExtendedDetailsList,
                           WithdrawalExtendedDetails, WithdrawalExtendedDetailsList)
from enums import DepositStatusEnum, WithdrawalMethodsEnum
from typing import Literal
from ..depends import check_admin, check_finmanager
from .utils import get_by_ident
import math
from bot.handlers import bot
from ..api_routes import crypto
import logging


router = APIRouter()
logger = logging.getLogger(__name__)

@router.patch('/admin/deposit/{id}', tags=['admin - finances'])
async def close_deposit(session: Annotated[AsyncSession, Depends(get_session)],
                         admin: Annotated[User, Depends(check_finmanager)],
                         id: int, status: DepositStatusEnum):
    dao = DepositDAO(session)
    deposit = await dao.get(id=id)
    if not deposit:
        raise HTTPException(status_code=404, detail='Deposit not found')
    if (
        (deposit.status in (DepositStatusEnum.accepted, DepositStatusEnum.cancelled))
        or (deposit.status == status)
        or status == DepositStatusEnum.created):
        raise HTTPException(status_code=400, detail='This action not allowed')
    if status == DepositStatusEnum.accepted:
        await dao.close_deposit(deposit=deposit)
        user_tg_id = (await deposit.awaitable_attrs.user).tg_id
        await bot.send_message(user_tg_id, 'Ваш депозит успешно зачислен')
    else:
        deposit.status = status
        session.add(deposit)
    await session.commit()
    return

@router.patch('/withdrawal/{id}', tags=['admin - finances'])
async def close_withdrawal(session: Annotated[AsyncSession, Depends(get_session)],
                            admin: Annotated[User, Depends(check_admin)],
                            id: int, status: Literal['success'] = 'success'):
    dao = WithdrawalDAO(session)
    withdrawal = await dao.get(id=id)
    if not withdrawal:
        raise HTTPException(status_code=404, detail='Withdrawal not found')
    await dao.close_withdrawal(withdrawal=withdrawal)
    if withdrawal.method == WithdrawalMethodsEnum.cryptobot:
        user_tg_id = (await withdrawal.awaitable_attrs.user).tg_id
        try:
            check = await crypto.create_check(
                withdrawal.currency.value, withdrawal.amount)
        except:
            logger.error("Can't create invoice", exc_info=True)
            await session.rollback()
            return
        await bot.send_message(user_tg_id, check.bot_check_url)
    await session.commit()

@router.post('/change_user_balance', tags=['admin - finances'])
async def change_user_balance(session: Annotated[AsyncSession, Depends(get_session)],
                               admin: Annotated[User, Depends(check_admin)],
                               change_balance: ChangeUserBalanceRequest):
    user = await get_by_ident(session, change_balance)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    user.rub_balance += change_balance.amount
    log = BalanceChangesLog(user_id=user.id, amount=change_balance.amount,
                           is_bonus=change_balance.is_bonus,
                           comment=change_balance.comment)
    session.add(log)
    session.add(user)
    await session.commit()

@router.get('/all_swaps', tags=['admin - finances'])
async def get_all_swaps(session: Annotated[AsyncSession, Depends(get_session)],
                        admin: Annotated[User, Depends(check_admin)],
                        page_id: int=0, page_size: int=10, q: str | None = None):
    result = []
    swaps, count = await SwapDAO(session).load_all_with_user(page_id=page_id, 
                                                          page_size=page_size, q=q)
    for swap in swaps:
        result.append(SwapExtendedDetails(**vars(swap), username=swap.user.username))
    return SwapExtendedDetailsList(swaps=result, total_pages=math.ceil(count/page_size))


@router.get('/users/{user_id}/swaps/', tags=['admin - finances'])
async def get_user_swaps(session: Annotated[AsyncSession, Depends(get_session)],
                         admin: Annotated[User, Depends(check_admin)],
                         user_id: int, page_id: int=0, page_size: int=10):
    result = []
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    swaps, count = await SwapDAO(session).get_by_user(page_id=page_id, 
                                                      page_size=page_size, user=user)
    for swap in swaps:
        result.append(SwapExtendedDetails(**vars(swap), username=swap.user.username))
    return SwapExtendedDetailsList(swaps=result, total_pages=math.ceil(count/page_size))

@router.get('/all_deposits', response_model=DepositsExtendedDetailsList,
             tags=['admin - finances'])
async def get_all_deposits(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           page_id: int=0, page_size: int=10, q: str | None = None,
                           filter: Literal['all', 'opened', 'closed'] = 'all'):
    if filter == 'all':
        deposits, count = await DepositDAO(session).load_all_with_user(
            page_id=page_id, page_size=page_size, q=q)
    elif filter == 'opened':
        deposits, count = await DepositDAO(session).get_by_status(
            page_id=page_id, page_size=page_size, is_pending=True)
    elif filter == 'closed':
        deposits, count = await DepositDAO(session).get_by_status(
            page_id=page_id, page_size=page_size, is_pending=False)
    result = []
    for deposit in deposits:
        result.append(DepositExtendedDetails(**vars(deposit),
                                              username=deposit.user.username))
    return DepositsExtendedDetailsList(deposits=result, 
                                       total_pages=math.ceil(count/page_size))

@router.get('/users/{user_id}/deposits/', response_model=DepositsExtendedDetailsList,
             tags=['admin - finances'])
async def get_user_deposits(session: Annotated[AsyncSession, Depends(get_session)],
                            admin: Annotated[User, Depends(check_admin)],
                            user_id: int, page_id: int=0, page_size: int=10):
    result = []
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    deposits, count = await DepositDAO(session).get_by_user(
        page_id=page_id, page_size=page_size, user=user)
    for deposit in deposits:
        result.append(DepositExtendedDetails(**vars(deposit),
                                              username=deposit.user.username))
    return DepositsExtendedDetailsList(deposits=result, 
                                       total_pages=math.ceil(count/page_size))

@router.get('/all_withdrawals', response_model=WithdrawalExtendedDetailsList,
             tags=['admin - finances'])
async def get_all_withdrawals(session: Annotated[AsyncSession, Depends(get_session)],
                              admin: Annotated[User, Depends(check_admin)],
                              page_id: int=0, page_size: int=10, q: str | None = None):
    withdrawals, count = await WithdrawalDAO(session).load_all_with_user(
        page_id=page_id, page_size=page_size, q=q)
    result = []
    for withdrawal in withdrawals:
        result.append(WithdrawalExtendedDetails(**vars(withdrawal),
                                              username=withdrawal.user.username))
    return WithdrawalExtendedDetailsList(withdrawals=result, 
                                         total_pages=math.ceil(count/page_size))

@router.get('/users/{user_id}/withdrawals/', response_model=WithdrawalExtendedDetailsList,
             tags=['admin - finances'])
async def get_user_withdrawals(session: Annotated[AsyncSession, Depends(get_session)],
                               admin: Annotated[User, Depends(check_admin)],
                               user_id: int, page_id: int=0, page_size: int=10):
    result = []
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    withdrawals, count = await WithdrawalDAO(session).get_by_user(
        page_id=page_id, page_size=page_size, user=user)
    for withdrawal in withdrawals:
        result.append(WithdrawalExtendedDetails(**vars(withdrawal),
                                              username=withdrawal.user.username))
    return WithdrawalExtendedDetailsList(withdrawals=result, 
                                         total_pages=math.ceil(count/page_size))

@router.get('/users/{user_id}/trades/', response_model=OrderList)
async def get_user_trades(session: Annotated[AsyncSession, Depends(get_session)],
                          admin: Annotated[User, Depends(check_admin)],
                          user_id: int, page_id: int=0, page_size: int=10):
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    trades, count = await OrdersDAO(session).get_by_user(
        page_id=page_id, page_size=page_size, user=user)
    result = []
    for trade in trades:
        data = vars(trade)
        data['closed_at'] = trade.closed_at if trade.is_closed else None
        result.append(Order(
            **data, duration=(trade.closed_at - trade.opened_at).total_seconds()
            ))
    trades = OrderList(orders=result, total_pages=math.ceil(count/page_size))
    return trades

@router.get('/users/{user_id}/balance_changes/')
async def get_user_balance_changes(session: Annotated[AsyncSession, Depends(get_session)],
                                admin: Annotated[User, Depends(check_admin)],
                                user_id: int, page_id: int=0, page_size: int=10):
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    result = []
    balance_changes, count = await BalanceLogDAO(session).get_by_user(
        page_id=page_id, page_size=page_size, user=user)
    for change in balance_changes:
        result.append(ChangeBalanceOut(**vars(change), username=change.user.username))
    return ChangeBalanceList(changes=result, 
                             total_pages=math.ceil(count/page_size))


@router.get('/all_balance_changes/', response_model=ChangeBalanceList,
             tags=['admin - finances'])
async def get_user_balance(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           page_id: int=0, page_size: int=10, q: str | None = None):
    dao = BalanceLogDAO(session)
    result = []
    logs, count = await dao.load_all_with_user(page_id=page_id, page_size=page_size, q=q)
    for log in logs:
        result.append(ChangeBalanceOut(**vars(log), username=log.user.username))
    return ChangeBalanceList(changes=result, total_pages=math.ceil(count/page_size))