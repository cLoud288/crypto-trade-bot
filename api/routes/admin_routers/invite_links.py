from fastapi import APIRouter, Depends, HTTPException
from database.database import get_session
from typing import Annotated, Literal
from database.models import User, InviteLink
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import InviteLinkDAO
from api.schemas import InviteLinkCreate, InviteLinkDetails, InviteLinkDetailsList
from ..depends import check_admin
import math


router = APIRouter()

@router.post('/invite_links')
async def get_invite_links(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           invite_link: InviteLinkCreate):
    link = InviteLink(**invite_link.model_dump())
    session.add(link)
    await session.commit()
    return {'id': link.id}

@router.delete('/invite_links/{id}')
async def delete_invite_link(session: Annotated[AsyncSession, Depends(get_session)],
                             admin: Annotated[User, Depends(check_admin)],
                             id: int):
    link = await InviteLinkDAO(session).get(id=id)
    if not link:
        raise HTTPException(status_code=404, detail='Invite link not found')
    await session.delete(link)
    await session.commit()
    return

@router.get('/invite_links', response_model=InviteLinkDetailsList)
async def get_invite_links(session: Annotated[AsyncSession, Depends(get_session)],
                           admin: Annotated[User, Depends(check_admin)],
                           page_id: int=0, page_size: int=10,
                           filter: Literal['all', 'used', 'unused'] = 'all'):
    if filter == 'all': 
        links, count = await InviteLinkDAO(session).get_all_with_page_count(
            page_id=page_id, page_size=page_size)
    elif filter == 'used':
        links, count =  await InviteLinkDAO(session).get_with_filter_by_status(
            is_activated=True, page_id=page_id, page_size=page_size)
    elif filter == 'unused':
        links, count = await InviteLinkDAO(session).get_with_filter_by_status(
            is_activated=False, page_id=page_id, page_size=page_size)
    return InviteLinkDetailsList(
        links=[InviteLinkDetails.model_validate(link) for link in links], 
        total_pages=math.ceil(count/page_size))
        
    