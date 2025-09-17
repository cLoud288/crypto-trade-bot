from aiohttp.client import ClientSession
import hashlib
import base64
import urllib.parse
import config

class VkClient:
    session: ClientSession
    REDIRECT_URI = '/api/vk/callback'

    def __init__(self):
        self.data: dict[str, str] = {} # value: user_id
        self.code_verifiers = {}
    
    def start_auth(self, code_verifier: str, user_id: str, state: str):
        sha256_hash = hashlib.sha256(code_verifier.encode('ascii')).digest()
        code_challenge = base64.urlsafe_b64encode(sha256_hash).rstrip(b'=').decode('ascii')
        params = {
            "response_type": "code",
            "client_id": config.VK_CLIENT_ID,
            "code_challenge": code_challenge,
            "code_challenge_method": "S256",
            "redirect_uri": config.WEBHOOK_URL + self.REDIRECT_URI,
            "state": state
        }
        url = 'https://id.vk.com/authorize?' + urllib.parse.urlencode(params)
        self.data[state] = user_id
        self.code_verifiers[state] = code_verifier
        return url

    def get_user_id(self, state: str):
        return self.data.get(state)
    
    async def validate_code(self, code: str, state: str,
                             device_id: str, code_verifier: str):
        headers = {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
        body = {
            'grant_type': 'authorization_code',
            'code_verifier': code_verifier,
            'code': code,
            'client_id': config.VK_CLIENT_ID,
            'device_id': device_id,
            'state': state,
            'redirect_uri': config.WEBHOOK_URL + self.REDIRECT_URI
        }
        async with self.session.post('https://id.vk.com/oauth2/auth',
                                     headers=headers, data=body) as response:
            if response.status != 200: # access token не нужен, просто убеждаемся,
                return False     # что был передан валидный код
        return True

vk_client = VkClient()
