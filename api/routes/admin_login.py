from fastapi import APIRouter, HTTPException, Request, Depends, status
from datetime import datetime, timedelta
from datetime import timezone
from .depends import check_admin
from jose import jwt
from config import (JWT_SECRET_KEY, JWT_ALGORITHM,
                    JWT_ACCESS_TOKEN_EXPIRE_MINUTES, TOTP_SECRET, DEBUG)
from database.models import AdminAccessCredentials, AllowedIps
from sqlalchemy import select
from database.database import async_session
from enums import RolesEnum
from api.schemas.auth import (LoginRequest, CredentialsIpCreate,
                               CredentialsCreate, CredentialsDetails,
                                 CredentialsIpDetails)
from api.utils.security import verify_password, get_password_hash
from sqlalchemy.orm import selectinload
import pyotp


totp = pyotp.TOTP(TOTP_SECRET)

router = APIRouter()

@router.post('/login')
async def login(request: LoginRequest, client_request: Request):
    client_ip = client_request.client.host
    
    async with async_session() as session:
        # Проверяем учетные данные администратора
        query = select(AdminAccessCredentials).where(
            AdminAccessCredentials.username == request.username
        )
        result = await session.execute(query)
        admin = result.scalar_one_or_none()
        
        if not admin or not verify_password(request.password,
                                             admin.hashed_password):
            raise HTTPException(
                status_code=401,
                detail="Неверные учетные данные"
            )
            
        # Проверяем IP-адрес
        allowed_ips = [ip.ip for ip in 
                       await admin.awaitable_attrs.allowed_ips]
        if client_ip not in allowed_ips:
            print(allowed_ips, client_ip)
            raise HTTPException(
                status_code=403,
                detail="Доступ запрещен с этого IP-адреса"
            )
        if admin.role == RolesEnum.admin:
            if not request.totp_code:
                raise HTTPException(
                    status_code=401,
                    detail='Для админа обязателен TOTP код'
                )
            if not DEBUG and totp.now() != request.totp_code:
                raise HTTPException(
                    status_code=401,
                    detail='Неверный TOTP код'
                )
        
        token_expires = datetime.now(timezone.utc) + timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
        token_data = {
            "sub": admin.username,
            "exp": token_expires,
            "admin_id": admin.id,
            "role": str(admin.role.name)
        }
        token = jwt.encode(token_data, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        return {"access_token": token, "token_type": "bearer"}


@router.post('/credentials')
async def create_new_credentials(
    credentials: CredentialsCreate,
    role: RolesEnum = Depends(check_admin)
):
    async with async_session() as session:
        # Хешируем пароль перед сохранением
        hashed_password = get_password_hash(credentials.password)
        new_credentials = AdminAccessCredentials(
            username=credentials.username,
            hashed_password=hashed_password,
            role=credentials.role
        )
        session.add(new_credentials)
        await session.commit()
        await session.refresh(new_credentials)
        return {"id": new_credentials.id}

@router.get('/credentials', response_model=list[CredentialsDetails])
async def get_all_credentials(role: RolesEnum = Depends(check_admin)):
    async with async_session() as session:
        query = (
            select(AdminAccessCredentials)
            .options(selectinload(AdminAccessCredentials.allowed_ips)))
        result = await session.execute(query)
        credentials = result.scalars().all()
        
        # Преобразуем в схему ответа
        return [
            CredentialsDetails(
                id=cred.id,
                username=cred.username,
                role=cred.role,
                ips=[
                    CredentialsIpDetails(
                        id=ip.id,
                        ip=ip.ip,
                        credentials_id=ip.credentials_id
                    ) for ip in cred.allowed_ips
                ]
            ) for cred in credentials
        ]

@router.delete('/credentials/{credentials_id}')
async def delete_credentials(
    credentials_id: int,
    role: RolesEnum = Depends(check_admin)
):
    async with async_session() as session:
        # Проверяем существование учетных данных
        query = select(AdminAccessCredentials).where(
            AdminAccessCredentials.id == credentials_id
        )
        result = await session.execute(query)
        credentials = result.scalar_one_or_none()
        
        if not credentials:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Учетные данные не найдены"
            )
        
        # Удаляем учетные данные
        await session.delete(credentials)
        await session.commit()
        
        return {"status": "success"}

@router.post('/credentials/{credentials_id}/ips')
async def add_allowed_ip(
    credentials_id: int,
    ip_data: CredentialsIpCreate,
    role: RolesEnum = Depends(check_admin)
):
    async with async_session() as session:
        # Проверяем существование учетных данных
        query = select(AdminAccessCredentials).where(
            AdminAccessCredentials.id == credentials_id
        )
        result = await session.execute(query)
        credentials = result.scalar_one_or_none()
        
        if not credentials:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Учетные данные не найдены"
            )
        
        # Создаем новую запись IP
        new_ip = AllowedIps(
            ip=ip_data.ip,
            credentials_id=credentials_id
        )
        session.add(new_ip)
        await session.commit()
        await session.refresh(new_ip)
        
        return CredentialsIpDetails(
            id=new_ip.id,
            ip=new_ip.ip,
            credentials_id=new_ip.credentials_id
        )

@router.get('/credentials/{credentials_id}/ips', response_model=list[CredentialsIpDetails])
async def get_allowed_ips(
    credentials_id: int,
    role: RolesEnum = Depends(check_admin)
):
    async with async_session() as session:
        # Проверяем существование учетных данных
        query = select(AdminAccessCredentials).where(
            AdminAccessCredentials.id == credentials_id
        )
        result = await session.execute(query)
        credentials = result.scalar_one_or_none()
        
        if not credentials:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Учетные данные не найдены"
            )
        
        # Получаем список IP-адресов
        query = select(AllowedIps).where(
            AllowedIps.credentials_id == credentials_id
        )
        result = await session.execute(query)
        ips = result.scalars().all()
        
        return [
            CredentialsIpDetails(
                id=ip.id,
                ip=ip.ip,
                credentials_id=ip.credentials_id
            ) for ip in ips
        ]

@router.delete('/credentials/ips/{ip_id}')
async def delete_allowed_ip(
    ip_id: int,
    role: RolesEnum = Depends(check_admin)
):
    async with async_session() as session:
        # Проверяем существование IP
        query = select(AllowedIps).where(
            AllowedIps.id == ip_id
        )
        result = await session.execute(query)
        ip = result.scalar_one_or_none()
        
        if not ip:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="IP-адрес не найден"
            )
        
        # Удаляем IP
        await session.delete(ip)
        await session.commit()
        
        return {"status": "success"}

