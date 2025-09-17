from fastapi import APIRouter, Depends, HTTPException
from database.database import get_session
from typing import Annotated, Literal
from database.models import User
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import CardNumberDAO
from api.schemas import CardNumberCreate, CardNumberModel
from ..depends import check_admin, check_finmanager
from enums import CryptoCurrencyEnum


router = APIRouter()


@router.post('/card_numbers', tags=['admin - card_numbers'])
async def add_card_number(session: Annotated[AsyncSession, Depends(get_session)],
                          admin: Annotated[User, Depends(check_admin)],
                          card_number_model: CardNumberCreate):
    dao = CardNumberDAO(session)
    if card_number_model.is_sbp and card_number_model.currency != CryptoCurrencyEnum.rub:
        raise HTTPException(status_code=400, detail='SBP only for rub')
    if not card_number_model.bank and card_number_model.currency == CryptoCurrencyEnum.rub:
        raise HTTPException(status_code=400, detail='Bank required for rub')
    card_number = dao.add_card(card=card_number_model)
    await session.commit()
    return {'id': card_number.id}

@router.get('/card_numbers', response_model=list[CardNumberModel],
             tags=['admin - card_numbers'])
async def get_card_numbers(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)]):
    return await CardNumberDAO(session).get_all()

@router.delete('/card_numbers/{id}', tags=['admin - card_numbers'])
async def delete_card_number(session: Annotated[AsyncSession, Depends(get_session)],
                             admin: Annotated[User, Depends(check_admin)],
                             id: int):
    card = await CardNumberDAO(session).get(id=id)
    if not card:
        raise HTTPException(status_code=404, detail='Card not found')
    await session.delete(card)
    await session.commit()
    return


@router.patch('/card_numbers/{id}', tags=['admin - card_numbers'])
async def update_card_number(session: Annotated[AsyncSession, Depends(get_session)],
                             admin: Annotated[User, Depends(check_admin)],
                             id: int, status: Literal['active', 'inactive']):
    card = await CardNumberDAO(session).get(id=id)
    if not card:
        raise HTTPException(status_code=404, detail='Card not found')
    card.is_active = status == 'active'
    await session.commit()
    return