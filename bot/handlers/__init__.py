from .user_handlers import router as user_router
import config
from aiogram import Bot, Dispatcher


bot = Bot(token=config.BOT_TOKEN)
dp = Dispatcher()