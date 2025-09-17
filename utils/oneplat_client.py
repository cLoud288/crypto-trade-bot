from aiohttp import ClientSession
import config
import uuid
from pprint import pprint


class OneplatClient:
    session: ClientSession


    async def create_invoice(self, amount: float, user_id: int) -> str:
        'return URL for payment'
        headers = {
            'x-shop': config.ONEPLAT_SHOP_ID,
            'x-secret': config.ONEPLAT_SECRET
        }
        body = {
            'merchant_order_id': str(uuid.uuid4()),
            'user_id': user_id,
            'amount': amount
        }
        async with self.session.post(
            'https://1plat.cash/api/merchant/order/create/by-api',
            headers=headers, json=body) as response:
            json_data = await response.json()
            pprint(body)
            pprint(json_data)
            ...
            return json_data['url']

oneplat_client = OneplatClient()