import config
import logging
from contextlib import asynccontextmanager
from aiogram import types
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from api.routes import api_router, admin_router, admin_login
from bot.handlers import user_router, bot, dp
from database.database import init_models
from typing import Any
import uvicorn
import aiohttp
from utils import (currency_exchange, coin_gecko_client, binance_ws, 
                   oneplat_client, ucaller_client, vk_client)
import os
from fastapi.middleware.cors import CORSMiddleware


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.DEBUG if config.DEBUG else logging.INFO,
    format='[%(asctime)s] %(levelname)s - %(name)s - %(message)s', 
    datefmt="%Y-%m-%d %H:%M:%S")



dp.include_routers(user_router)


@asynccontextmanager
async def lifespan(_: FastAPI):
    webhook_url = f"{config.WEBHOOK_URL}{config.WEBHOOK_PATH}"
    webhook_info = await bot.get_webhook_info()
    if webhook_info.url == webhook_url:
        await bot.set_webhook(
            url=webhook_url,
            allowed_updates=["message", "inline_query", "chat_member", "callback_query"]
        )
    logger.info("Bot started")
    session = aiohttp.ClientSession()
    currency_exchange.session = coin_gecko_client.session = session
    oneplat_client.session = ucaller_client.session = vk_client.session = session
    await binance_ws.connect()
    await init_models()
    yield
    await binance_ws.close()
    await session.close()
    await bot.session.close()
    logger.info("Bot stopped")

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://*.telegram.org",
        "https://web.telegram.org", # Разрешаем запросы из Telegram WebView
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Убираем X-Frame-Options (или разрешаем встраивание), тоже для WebView
@app.middleware("http")
async def disable_xframe_options(request, call_next):
    response = await call_next(request)
    if "X-Frame-Options" in response.headers:
        del response.headers["X-Frame-Options"]
    return response

app.include_router(api_router, prefix="/api", tags=["common"])
app.include_router(admin_router, prefix="/api", tags=["admin"])
app.include_router(admin_login.router, prefix="/api", tags=["admin_login"])
app.mount("/static", StaticFiles(directory="cryptoFront"), name="static")

# Обработчик для HTML-файлов
@app.get("/{path:path}")
async def serve_frontend(path: str, request: Request):
    # Если запрос начинается с /api, пропускаем его (он будет обработан API-маршрутами)
    if path.startswith("api/") or path.endswith(config.CB_WEBHOOK_PATH):
        return {"detail": "Not Found"}
    
    # Если запрос на корневой путь или HTML-файл
    if path == "" or path == "index.html":
        return FileResponse("cryptoFront/index.html")
    
    # Проверяем, существует ли файл
    file_path = os.path.join("cryptoFront", path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
    
    # Если файл не найден, возвращаем index.html для SPA
    if path.endswith(".html") or "/" in path:
        html_path = os.path.join("cryptoFront", path)
        if os.path.exists(html_path):
            return FileResponse(html_path)
        
        # Проверяем, существует ли директория и index.html в ней
        dir_path = os.path.join("cryptoFront", path)
        index_path = os.path.join(dir_path, "index.html")
        if os.path.exists(index_path) and os.path.isfile(index_path):
            return FileResponse(index_path)
    
    # Если ничего не найдено, возвращаем главную страницу
    return FileResponse("cryptoFront/index.html")

@app.post(config.WEBHOOK_PATH)
async def webhook(update: dict[str, Any]) -> None:
    try:
        await dp.feed_webhook_update(bot=bot, update=types.Update(**update))
    except Exception as e:
        logger.error(e, exc_info=True)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=config.API_PORT)