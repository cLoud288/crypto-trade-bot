from pydantic import BaseModel
from enums import RolesEnum
from datetime import datetime

class LoginRequest(BaseModel):
    username: str
    password: str
    totp_code: str | None = None

class BaseCredentials(BaseModel):
    username: str
    role: RolesEnum

class CredentialsCreate(BaseCredentials):
    password: str

class CredentialsIpCreate(BaseModel):
    ip: str

class CredentialsIpDetails(CredentialsIpCreate):
    credentials_id: int
    id: int
    
class CredentialsDetails(BaseCredentials):
    id: int
    ips: list[CredentialsIpDetails]

