import hmac
import hashlib
import urllib.parse
from fastapi import Header, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database.database import get_session
from database.dao import UserDAO
from database.models import User
import config
from fastapi import HTTPException, status
import json
from typing import Annotated, Optional
from enums import RolesEnum
from jose import jwt, JWTError
from datetime import datetime, timezone
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import time

EXPITATION_TIME = 60 * 15

def validate_init_data(init_data: str, bot_token: str) -> bool:
    data = dict(urllib.parse.parse_qsl(init_data))
    if 'hash' not in data:
        return False
    received_hash = data.pop('hash')
    data_check_string = '\n'.join([f'{k}={v}' for k, v in sorted(data.items())])
    secret_key = hmac.new(b"WebAppData", bot_token.encode('utf-8'), 
                          hashlib.sha256).digest()
    calculated_hash = hmac.new(secret_key, data_check_string.encode('utf-8'),
                                hashlib.sha256).hexdigest()

    if received_hash != calculated_hash:
        return False
    try:
        auth_date = int(data.get('auth_date'))
    except (TypeError, ValueError):
        return False
    
    current_time = int(time.time())
    if not config.DEBUG and current_time - auth_date > EXPITATION_TIME:
        return False
    return True
    
async def load_user(session: Annotated[AsyncSession, Depends(get_session)],
              x_init_data: str = Header()) -> User:
    '''Dependency for getting user by initData'''
    if not validate_init_data(init_data=x_init_data, bot_token=config.BOT_TOKEN):
        raise HTTPException(status_code=401, detail="bad init data")
    data = urllib.parse.parse_qs(x_init_data)
    user_tg_id = json.loads(data['user'][0])['id']
    dao = UserDAO(session)
    user = await dao.get_by_tg_id(tg_id=user_tg_id)
    if not user:
        raise HTTPException(status_code=401, detail="user not found")
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="user is blocked")
    return user


security = HTTPBearer()

async def get_current_role(
    credentials: HTTPAuthorizationCredentials,
    required_role: Optional[RolesEnum] = RolesEnum.admin
) -> RolesEnum:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, config.JWT_SECRET_KEY,
                              algorithms=[config.JWT_ALGORITHM])
        
        # Проверяем срок действия токена
        exp = payload.get('exp')
        if not exp or datetime.fromtimestamp(exp, tz=timezone.utc) < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Токен истек"
            )
            
        # Получаем данные админа из токена
        username = payload.get('sub')
        admin_id = payload.get('admin_id')
        role = payload.get('role')
        if not all([username, admin_id, role]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Некорректный токен"
            )
        role = RolesEnum[role]
        # Проверяем роль если она требуется
        if role != required_role and role != RolesEnum.admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Требуется роль {required_role}"
            )
            
        return role
        
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Некорректный токен"
        )
    
def role_checker(required_role: RolesEnum = RolesEnum.admin):
    """Фабрика зависимостей для проверки ролей"""
    async def check_role(
        credentials: HTTPAuthorizationCredentials = Depends(security)
    ) -> RolesEnum:
        return await get_current_role(credentials, required_role)
    return check_role

# Создаем конкретные зависимости с захардкоженными ролями
check_admin = role_checker(RolesEnum.admin)
check_manager = role_checker(RolesEnum.manager)
check_finmanager = role_checker(RolesEnum.fin_manager)