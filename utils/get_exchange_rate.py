import aiohttp
from datetime import datetime
from enums import CurrencyEnum, CryptoCurrencyEnum
import logging


logger = logging.getLogger(__name__)


class CurrencyExchange:
    TIME_BETWEEN_UPDATE_COURSE = 1  # in hours
    DECIMAL_PLACES = 10
    session: aiohttp.ClientSession

    @property
    def rates_are_expired(self) -> bool:
        return self.last_reload_time is None or self.exchange_rates is None or (
                datetime.now().hour - self.last_reload_time.hour
                >= self.TIME_BETWEEN_UPDATE_COURSE)
    
    def __init__(self):
        self.exchange_rates: dict[CurrencyEnum, float] = {}
        self.last_reload_time: datetime | None = None

    async def get_rndr_rate(self):
        url = "https://api.binance.com/api/v3/ticker/price?symbol=RNDRUSDT"
        try:
            async with self.session.get(url) as response:
                return float((await response.json())["price"])
        except Exception as e:
            logger.error(f"Error during RNDR rate reload: {e}")

    async def reload_currencies_rates(self):
        url = f'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api\
@latest/v1/currencies/usd.min.json'
        async with self.session.get(url) as response:
            if response.status != 200:
                logger.info(f'Error: {response.status}, {await response.text()}')
                return
            data = (await response.json())['usd']
            self.exchange_rates[CurrencyEnum.rub] = data['rub']
            self.exchange_rates[CurrencyEnum.usd] = data['usd']
            for currency in CryptoCurrencyEnum:
                if currency == CryptoCurrencyEnum.render:
                    self.exchange_rates[currency] = await self.get_rndr_rate()
                else:
                    self.exchange_rates[currency] = data[currency.value.lower()]

        self.last_reload_time = datetime.now()

    async def get_exchange_rate(self, to_currency: CurrencyEnum, amount: int) -> float:
        '''Return amount in to_currency from USD'''
        if to_currency == CurrencyEnum.usd:
            return amount

        if self.rates_are_expired:
            await self.reload_currencies_rates()
        return round(self.exchange_rates[to_currency] * amount, self.DECIMAL_PLACES)
    
    async def get_exchange_rates(self) -> dict:
        if self.rates_are_expired:
            await self.reload_currencies_rates()
        return self.exchange_rates

    async def get_rate(self, from_currency: CurrencyEnum, to_currency: CurrencyEnum,
                       amount: int) -> float:
        if amount == 0: return 0
        if from_currency == CurrencyEnum.usd:
            return await self.get_exchange_rate(to_currency, amount)
        elif to_currency == CurrencyEnum.usd:
            return round(amount / (await self.get_exchange_rate(from_currency, 1)),
                         self.DECIMAL_PLACES)
        else:
            return round((amount / (await self.get_exchange_rate(from_currency, 1))
                          * await self.get_exchange_rate(to_currency, 1)), self.DECIMAL_PLACES)

    async def convert_to_usd(self, from_currency: CurrencyEnum, amount: float) -> float:
        '''Convert amount from given currency to USD'''
        if from_currency == CurrencyEnum.usd:
            return amount

        if self.rates_are_expired:
            await self.reload_currencies_rates()

        exchange_rate = self.exchange_rates[from_currency]
        return amount / exchange_rate

    async def close(self):
        await self.session.close()


currency_exchange = CurrencyExchange()
