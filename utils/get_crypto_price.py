import aiohttp
from enums import CryptoCurrencyEnum
import datetime
from typing import Optional

import asyncio
import websockets
import json
import logging


logger = logging.getLogger(__name__)

class BinanceWebSocket:
    def __init__(self):
        self.uri = "wss://stream.binance.com:9443/stream?streams="
        self.latest_prices = {}  # Словарь для хранения последних цен
        self.websocket = None
        self.task = None

    async def connect(self):
        # Формируем URI для всех криптовалют
        streams = [f"{crypto.value.lower()}usdt@trade" for crypto in CryptoCurrencyEnum]
        self.uri += "/".join(streams)
        self.websocket = await websockets.connect(self.uri)
        self.task = asyncio.create_task(self.listen())

    async def listen(self):
        async for message in self.websocket:
            data = json.loads(message)
            stream = data['stream']
            symbol = stream.split('@')[0].upper()  # Получаем символ (например, BTCUSDT)
            price = float(data['data']['p'])
            self.latest_prices[symbol] = price

    async def get_price(self, crypto_currency: CryptoCurrencyEnum):
        symbol = f"{crypto_currency.value}USDT"
        return self.latest_prices.get(symbol, None)

    async def close(self):
        if self.websocket:
            await self.websocket.close()
        if self.task:
            self.task.cancel()

binance_ws = BinanceWebSocket()


class CoinGeckoClient: # ! ONLY FOR GETTING HISTORICAL PRICES - very strict limited on API !!!
    session: aiohttp.ClientSession

    async def get_price_at(self, currency: CryptoCurrencyEnum,
                            date: Optional[datetime.datetime] = None) -> float:
        if date is None:
            date = datetime.datetime.now()
        if not getattr(self, 'session', None):
            await self.async_init()
        url = (f'https://api.coingecko.com/api/v3/coins/{currency.name}/history'
               + f'?date={date.strftime("%d-%m-%Y")}&localization=false')
        try:
            async with self.session.get(url) as response:
                data = await response.json()
                return data['market_data']['current_price']['usd']
        except Exception as e:
            logger.error(f"Error during {currency} price reload: {e}(URL: {url})")
    async def close(self):
        if getattr(self, 'session', None):
            await self.session.close()

coin_gecko_client = CoinGeckoClient() # Singleton
