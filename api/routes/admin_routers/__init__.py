from fastapi import APIRouter
from .card_numbers import router as card_numbers_router
from .promocodes import router as promocodes_router
from .user_managment import router as user_managment_router
from .invite_links import router as invite_links_router
from .finance import router as finance_router
from .stat import router as stat_router


router = APIRouter()
router.include_router(card_numbers_router)
router.include_router(promocodes_router)
router.include_router(user_managment_router)
router.include_router(invite_links_router)
router.include_router(finance_router)
router.include_router(stat_router)