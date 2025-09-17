from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import UserDAO
from fastapi.exceptions import HTTPException
from database.models import User
from api.schemas import UserIdentifier
from utils import currency_exchange
from enums import CurrencyEnum


async def get_by_ident(session: AsyncSession, ident: UserIdentifier) -> User:
    if ident.user_tg_id:
        user = await UserDAO(session).get_by_tg_id(tg_id=ident.user_id)
    else:
        user = await UserDAO(session).get(id=ident.user_id)
    if not user:
        raise HTTPException(status_code=404, detail='Target user not found')
    return user

async def get_total_balance(user: User):
    balance = 0
    for currency in await user.awaitable_attrs.balances:
        balance += await currency_exchange.get_rate(from_currency=currency.currency,
                                              to_currency=CurrencyEnum.usd,
                                              amount=currency.amount)
    balance += await currency_exchange.get_rate(from_currency=CurrencyEnum.rub,
                                                      to_currency=CurrencyEnum.usd,
                                                      amount=user.rub_balance)
    return balance