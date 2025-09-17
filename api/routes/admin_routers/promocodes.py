from fastapi import APIRouter, Depends, HTTPException
from database.database import get_session
from typing import Annotated, Literal
from database.models import User, Promocode
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import PromocodeDAO
from api.schemas import PromocodeModel, PromocodeCreate
from ..depends import check_admin


router = APIRouter()

@router.get('/promocodes', response_model=list[PromocodeModel], tags=['admin - promocodes'])
async def get_promocodes(session: Annotated[AsyncSession, Depends(get_session)],
                         admin: Annotated[User, Depends(check_admin)]):
    res = []
    for promocode in await PromocodeDAO(session).get_all():
        res.append(PromocodeModel(
            id=promocode.id,
            code=promocode.code,
            amount=promocode.amount,
            activations=promocode.activations_remains
        ))
    return res

@router.post('/promocodes', tags=['admin - promocodes'])
async def create_promocode(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           promocode: PromocodeCreate):
    promocode = Promocode(
        code=promocode.code,
        amount=promocode.amount,
        activations_remains=promocode.activations
    )
    session.add(promocode)
    await session.commit()
    return {'id': promocode.id}

@router.delete('/promocodes/{id}', tags=['admin - promocodes'])
async def delete_promocode(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           id: int):
    promocode = await PromocodeDAO(session).get(id=id)
    if not promocode:
        raise HTTPException(status_code=404, detail='Promocode not found')
    promocode.activations_remains = 0
    await session.commit()
    return
