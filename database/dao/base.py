from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Type


class BaseDAO[T]:
    model: Type[T]

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get(self, id: int) -> T:
        return await self.session.get(self.model, id)
    
    async def get_all(self, page_id: int | None=None, page_size: int | None=None):
        if page_id is None or page_size is None:
            return await self.session.scalars(select(self.model))
        return (await self.session.scalars(
            select(self.model)
            .order_by(self.model.id)
            .offset(page_id*page_size)
            .limit(page_size))).all()
    async def get_all_with_page_count(self, 
                                      page_id: int, page_size: int) -> tuple[list[T], int]:
        base_query = select(self.model)
        final_query = (base_query
            .order_by(self.model.id)
            .offset(page_id*page_size)
            .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count
    
    async def get_total_count(self):
        return await self.session.scalar(select(func.count(self.model.id)))