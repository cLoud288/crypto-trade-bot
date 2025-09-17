from fastapi import APIRouter, Depends, HTTPException
from database.database import get_session
from typing import Annotated
from database.models import User, LoginLog
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import UserDAO, OrdersDAO, DepositDAO, WithdrawalDAO
from api.schemas import (VerificationUserRequest, BlockUserRequest,
                         SetUserRoleRequest, UserIdentifier, LoginLogDetails,
                           UserProfileExtendedDetails, UserExtendedDetailsList,
                           UserProfileDetails)
from ..depends import check_admin
from sqlalchemy import select
import math
import logging
from .utils import get_by_ident, get_total_balance


router = APIRouter()
logger = logging.getLogger(__name__)


@router.get('/users/{user_id}/login-history', response_model=list[LoginLogDetails])
async def get_login_history(
    session: Annotated[AsyncSession, Depends(get_session)],
    user_id: int,
    page_id: int,
    page_size: int,
    admin: Annotated[User, Depends(check_admin)]
):
    user = await UserDAO(session).get(id=user_id)
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Пользователь не найден"
        )
    query = (
        select(LoginLog)
        .where(LoginLog.user_id == user_id)
        .order_by(LoginLog.created_at.desc())
        .offset(page_id * page_size)
        .limit(page_size)
    )
    result = await session.execute(query)
    logs = result.scalars().all()
    
    return [
        LoginLogDetails.model_validate(
            log, from_attributes=True
        ) for log in logs
    ]

@router.get('/user_info', response_model=UserProfileDetails)
async def get_user_info(session: Annotated[AsyncSession, Depends(get_session)],
                        admin: Annotated[User, Depends(check_admin)],
                        ident: UserIdentifier):
    user = await get_by_ident(session, ident)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    return user

@router.post('/verificated_users')
async def verficate_users(session: Annotated[AsyncSession, Depends(get_session)],
                          admin: Annotated[User, Depends(check_admin)],
                          verification_request: VerificationUserRequest):
    user = await get_by_ident(session, verification_request)
    await UserDAO(session).verif(user, verification_request.passport)
    try:
        await session.commit()
    except:
        await session.rollback()
        raise HTTPException(status_code=400, detail='Passport already verificated')


@router.post('/blocked_users')
async def block_user(session: Annotated[AsyncSession, Depends(get_session)],
                     admin: Annotated[User, Depends(check_admin)],
                     block_user: BlockUserRequest):
    user = await get_by_ident(session, block_user)
    user.is_blocked = block_user.block
    session.add(user)
    await session.commit()

@router.post('/roles')
async def change_role(session: Annotated[AsyncSession, Depends(get_session)],
                      admin: Annotated[User, Depends(check_admin)],
                      set_role: SetUserRoleRequest):
    user = await get_by_ident(session, set_role)
    user.role = set_role.role
    session.add(user)
    await session.commit()

@router.get('/all_users', response_model=UserExtendedDetailsList)
async def get_all_users(session: Annotated[AsyncSession, Depends(get_session)],
                        admin: Annotated[User, Depends(check_admin)],
                        page_id: int=0, page_size: int=10,q: str | None = None):
    res = []
    deposit_dao = DepositDAO(session)
    withdrawal_dao = WithdrawalDAO(session)
    if not q:
        users = await UserDAO(session).get_all(page_id=page_id, page_size=page_size)
        count = await UserDAO(session).get_total_count()
    else:
        users, count = await UserDAO(session).get_by_query(q, page_id=page_id,
                                                            page_size=page_size)
    for u in users:
        income = (await deposit_dao.get_total_amount_for_user(u.id)
                   - await withdrawal_dao.get_total_amount_for_user(u.id))
        res.append(UserProfileExtendedDetails(
            **vars(u),
            total_balance=await get_total_balance(u),
            income=income
        ))
    return UserExtendedDetailsList(users=res, total_pages=math.ceil(count/page_size))

@router.post('/trades/top-up')
async def set_as_win(session: Annotated[AsyncSession, Depends(get_session)],
                     admin: Annotated[User, Depends(check_admin)],
                     trade_id: int):
    trade = await OrdersDAO(session).get(id=trade_id)
    if not trade:
        raise HTTPException(status_code=404, detail='Trade not found')
    trade.must_win = True
    trade.must_loose = False
    session.add(trade)
    await session.commit()

@router.post('/trades/looses')
async def set_as_loose(session: Annotated[AsyncSession, Depends(get_session)],
                      admin: Annotated[User, Depends(check_admin)],
                      trade_id: int):
    trade = await OrdersDAO(session).get(id=trade_id)
    if not trade:
        raise HTTPException(status_code=404, detail='Trade not found')
    trade.must_win = False
    trade.must_loose = True
    session.add(trade)
    await session.commit()