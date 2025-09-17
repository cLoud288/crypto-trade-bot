from aiohttp import ClientSession
import config


class UCallerClient:
    URL = 'https://api.ucaller.ru/v1.0/initCall'
    session: ClientSession

    async def verificate(self, phone: str):
        headers = {
            "Authorization": f"Bearer {config.UCALLER_SECRET}.{config.UCALLER_SERVICE_ID}",
            "Content-Type": "application/json"
        }
        data = {
            'phone': phone, # E.164
        }
        async with self.session.post(self.URL, json=data, headers=headers) as response:
            return (await response.json())['code']
        
ucaller_client = UCallerClient()