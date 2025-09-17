from pydantic import BaseModel, Field
from enums import (DepositMethodsEnum, CryptoCurrencyEnum, 
                   DepositStatusEnum, WithdrawalMethodsEnum)
from datetime import datetime
from typing import Literal


class SwapCreate(BaseModel):
    from_currency: CryptoCurrencyEnum
    from_currency_quantity: float
    to_currency: CryptoCurrencyEnum = Field(validation_alias='to_currency')

class WithdrawalCreate(BaseModel):
    amount: float
    currency: CryptoCurrencyEnum
    wallet_address: str | None = None
    method: WithdrawalMethodsEnum

class DepositCreate(BaseModel):
    amount: float
    method: DepositMethodsEnum
    currency: CryptoCurrencyEnum


class BaseTransaction(BaseModel):
    id: int
    user_id: int
    type: Literal['deposit', 'withdrawal', 'swap', 'bonus', 'other']
    created_at: datetime

class TransactionAction(BaseTransaction): # Deposit, Withdrawal
    currency: CryptoCurrencyEnum
    amount: float

class WithdrawalDetails(TransactionAction):
    type: Literal['withdrawal'] = Field(default='withdrawal')
    is_accepted: bool
    to_wallet: str | None = Field(validation_alias='wallet_address')

class WithdrawalExtendedDetails(WithdrawalDetails):
    username: str | None

class WithdrawalExtendedDetailsList(BaseModel):
    withdrawals: list[WithdrawalExtendedDetails]
    total_pages: int

class DepositDetails(TransactionAction):
    type: Literal['deposit'] = Field(default='deposit')
    status: DepositStatusEnum
    to_wallet: str | None = Field(
        validation_alias='wallet_address',
        description='None when deposit created by extrnal API')
    method: DepositMethodsEnum

class DepositExtendedDetails(DepositDetails):
    username: str | None
    accepted_at: datetime | None
    wallet_address: str | None

class DepositsExtendedDetailsList(BaseModel):
    deposits: list[DepositExtendedDetails]
    total_pages: int

class SwapDetails(BaseTransaction, SwapCreate):
    type: Literal['swap'] = Field(default='swap')
    to_currency_quantity: float

class SwapExtendedDetails(SwapDetails):
    username: str | None
    rate: float

class SwapExtendedDetailsList(BaseModel):
    swaps: list[SwapExtendedDetails]
    total_pages: int

class SpecialTransactionDetails(BaseTransaction):
    '''Other transactions(bonuses or manually changes from admin)'''
    type: Literal['bonus', 'other']
    amount: float # currency - only RUB
    comment: str | None
    currency: CryptoCurrencyEnum

TransactionDetails = (WithdrawalDetails | DepositDetails 
                      | SwapDetails | SpecialTransactionDetails)