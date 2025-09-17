from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from database.dao import OrdersDAO
from config import DATABASE_URL

from .models import Base

engine = create_async_engine(DATABASE_URL, pool_recycle=1600)

async_session = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)
async def init_models():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with async_session() as session:
        await OrdersDAO(session).close_overdue_trades()
        await session.commit()


async def get_session() -> AsyncSession: # type: ignore
    async with async_session() as session:
        yield session