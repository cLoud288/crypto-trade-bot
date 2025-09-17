from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from database.models import (User, Trade as OrderDBModel, Swap as SwapDBModel,
                             ChartCorrection as ChartCorrectionDBModel,
                               BalanceChangesLog, LoginLog)
from database.dao import (OrdersDAO, WithdrawalDAO, DepositDAO, CardNumberDAO,
                           ChartCorrectionsDAO, UserDAO, PromocodeDAO, SwapDAO,
                           FortuneWheelDAO)
from ..schemas import (UserProfile, Order, OrderCreate, WithdrawalCreate,
                        ChatCorrectionSearchParams, ChartCorrection, SwapCreate,
                          CryptoBalance as BalanceModel, TransactionDetails,
                          DepositDetails, WithdrawalDetails, SwapDetails,
                            SpecialTransactionDetails, DepositCreate, LoginLogCreate, 
                            LoginLogDetails)
from database.database import get_session, async_session
from typing import Annotated, Literal
from .depends import load_user
from sqlalchemy.ext.asyncio import AsyncSession
from enums import DepositMethodsEnum, CurrencyEnum, CryptoCurrencyEnum, DepositStatusEnum
from utils import currency_exchange, binance_ws, ucaller_client, vk_client
from bot.handlers import bot, dp
from bot import keyboards as bot_kb
# from bot.handlers.states import SendDepositConfirmation
# from aiogram.fsm.storage.base import StorageKey
# from aiogram.fsm.context import FSMContext
import asyncio
from aiocryptopay.models.update import Update
from aiocryptopay import AioCryptoPay, Networks
import config
import random
import datetime as dt
import string


router = APIRouter()
crypto = AioCryptoPay(token=config.CB_API_KEY,
     network=Networks.TEST_NET if config.CB_USE_TEST_NET else Networks.MAIN_NET)


@router.get('/my')
async def get_my_profile(user: Annotated[User, Depends(load_user)],
                         session: Annotated[AsyncSession, Depends(get_session)]):
    user_dao = UserDAO(session)
    order_dao = OrdersDAO(session)
    fw_dao = FortuneWheelDAO(session)
    profit_trades = await user_dao.get_profit_trades_count(user=user)
    loose_trades = await user_dao.get_loss_trades_count(user=user)
    profile = UserProfile(
        balance=0,
        is_verificated=user.is_verificated,
        volume=await user_dao.get_trading_volume(user=user),
        trades=profit_trades + loose_trades,
        profit_trades=profit_trades,
        loose_trades=loose_trades,
        fortune_wheel_filling=user.fortune_wheel_filling,
        fortune_wheel_filling_allowed=(
            user.fortune_wheel_active_until
             < (dt.datetime.now() + dt.timedelta(days=30)).date()),
        can_spin_fortune_wheel_today=await fw_dao.check_wheel_active(user=user),
        vk_linked=user.vk_linked,
        is_subscribed=user.is_subscribed if config.SUBSCRIPTION_CHANNEL_ID else True
    )
    for currency in await user.awaitable_attrs.balances:
        profile.balances[currency.currency] = BalanceModel(
            amount=currency.amount,
            is_hidden=currency.is_hidden)
    profile.balance = profile.balances[CryptoCurrencyEnum.tether].amount
    amount_in_orders = await order_dao.get_amount_in_orders(user=user)
    profile.balance += amount_in_orders
    profile.balances[CryptoCurrencyEnum.rub] = BalanceModel(
        amount=user.rub_balance, is_hidden=False)
    profile.balances[CryptoCurrencyEnum.tether].amount += amount_in_orders
    return profile


@router.get('/orders', response_model=list[Order])
async def get_orders(session: Annotated[AsyncSession, Depends(get_session)], 
                     user: Annotated[User, Depends(load_user)],
                     filter: Literal['all', 'opened', 'closed'] = 'all'):
    dao = OrdersDAO(session)
    if filter == 'all':
        orders = await dao.get_all_orders(user=user)
    else:
        orders = await dao.get_orders(user=user, filter=filter)
    res = []
    for order in orders:
        res.append(Order(
            id=order.id,
            trade=order.trade,
            currency=order.currency,
            amount=order.amount,
            duration=(order.closed_at - order.opened_at).total_seconds(),
            is_closed=order.is_closed,
            opened_at=order.opened_at,
            closing_price=order.closing_price,
            opening_price=order.opening_price,
            closed_at=order.closed_at if order.is_closed else None,
            profit=order.profit
        ))
    return res



async def remove_after_expiration(order_id: int, delay: int):
    await asyncio.sleep(delay)
    async with async_session() as session:
        dao = OrdersDAO(session)
        order = await dao.get(order_id)
        if order.must_loose or order.must_win:
            print('1')
            if order.must_loose:
                closing_price = order.opening_price * random.uniform(0.9, 0.5)
            else:
                closing_price = order.opening_price * random.uniform(1.1, 1.5)
            correction = ChartCorrectionDBModel(
                currency=order.currency,
                price=closing_price,
                user_id=order.user_id,
                time=order.closed_at)
            session.add(correction)
        else:
            closing_price = await binance_ws.get_price(order.currency)
        await dao.close_trade(trade=order, closing_price=closing_price)
        await session.commit()

@router.post('/orders')
async def create_order(session: Annotated[AsyncSession, Depends(get_session)],
                       user: Annotated[User, Depends(load_user)],
                       order: OrderCreate):
    dao = OrdersDAO(session)
    user_dao = UserDAO(session)
    usdt_balance = await user_dao.get_balance(user=user, currency=CryptoCurrencyEnum.tether)
    if usdt_balance < order.amount:
        raise HTTPException(status_code=400, detail="Not enough USDT balance")
    trade = await dao.create_order(
        user=user, order=order,
        opening_price=await binance_ws.get_price(order.currency))
    await session.commit()
    asyncio.create_task(remove_after_expiration(
        trade.id, (trade.closed_at - trade.opened_at).total_seconds()))
    return {'id': trade.id}

@router.get('/withdrawals', response_model=list[WithdrawalDetails])
async def get_withdrawals(session: Annotated[AsyncSession, Depends(get_session)],
                          user: Annotated[User, Depends(load_user)]):
    dao = WithdrawalDAO(session)
    withdrawals = await dao.get_withdrawals(user=user)
    return withdrawals

@router.post('/withdrawals')
async def create_withdrawal(session: Annotated[AsyncSession, Depends(get_session)],
                            user: Annotated[User, Depends(load_user)],
                            withdrawal: WithdrawalCreate):
    dao = WithdrawalDAO(session)
    user_dao = UserDAO(session)
    if await user_dao.get_balance(
        user=user, currency=withdrawal.currency) < withdrawal.amount:
        raise HTTPException(status_code=400, detail="not enough balance")
    await dao.create_withdrawal(withdrawal=withdrawal, user=user)
    await session.commit()
    return

def get_deposit_message(deposit: DepositCreate, bank: str | None, card_number: str) -> str:
    name = "карту" if deposit.currency == CryptoCurrencyEnum.rub else 'кошелёк'
    return (f"Отправьте <code>{deposit.amount}</code> {deposit.currency.value} "
          f"на {name} <code>{card_number}</code>(Банк: <b>{bank}</b>)")

# async def set_state_wait_image_for_user(user: User):
#     '''Sets state to wait for screenshot of transaction'''
#     key = StorageKey(bot_id=bot.id, user_id=user.tg_id, chat_id=user.tg_id)
#     state = FSMContext(storage=dp.storage, key=key)
#     await state.update_data()
#     await state.set_state(SendDepositConfirmation.wait_image)

@router.post('/deposit')
async def deposit(session: Annotated[AsyncSession, Depends(get_session)],
                  user: Annotated[User, Depends(load_user)],
                  deposit: DepositCreate):
    dao = DepositDAO(session)
    invoice_id = None
    if deposit.method == DepositMethodsEnum.cryptobot:
        card_number = None
        if deposit.currency == CryptoCurrencyEnum.tether:
            price = 1
        else: price = await binance_ws.get_price(deposit.currency)
        fee = deposit.amount * config.CRYPTO_BOT_FEE * price
        if deposit.currency == CryptoCurrencyEnum.rub:
            invoice = await crypto.create_invoice(amount=deposit.amount,
                                                  fiat='RUB', currency_type='fiat')
        else:
            invoice = await crypto.create_invoice(asset=deposit.currency.value,
                                                amount=deposit.amount)
        user.cryptobot_invoice_id = invoice.invoice_id
        session.add(user)
        await bot.send_message(
            user.tg_id, f"Оплатите счет через cryptobot",
            reply_markup=bot_kb.get_pay_kb(invoice.bot_invoice_url))
        invoice_id = invoice.invoice_id
    else:
        fee = 0
        card_number = await CardNumberDAO(session).get_card(amount=deposit.amount,
                                                            currency=deposit.currency,
                                                            method=deposit.method)
    deposit_db = dao.create_deposit(deposit=deposit, user=user, invoice_id=str(invoice_id),
                       wallet_address=card_number, is_pending=invoice_id is not None,
                       fee=fee)
    await session.commit()
    if deposit.method != DepositMethodsEnum.cryptobot:
        await bot.send_message(
            user.tg_id,
            get_deposit_message(
                deposit, card_number.bank,
                card_number.number if card_number else "номер не найден"),
            reply_markup=bot_kb.get_deposit_kb(str(deposit_db.id)),
            parse_mode='HTML')

@router.get('/chart_corrections', response_model=list[ChartCorrection])
async def get_chart_corrections(session: Annotated[AsyncSession, Depends(get_session)],
                                user: Annotated[User, Depends(load_user)],
                                get: ChatCorrectionSearchParams = Depends()):
    dao = ChartCorrectionsDAO(session)
    return await dao.get_corrections(user=user, get=get)

@router.post('/change_visibility')
async def change_visibility(session: Annotated[AsyncSession, Depends(get_session)],
                             user: Annotated[User, Depends(load_user)],
                             currency: CryptoCurrencyEnum):
    if currency == CryptoCurrencyEnum.rub:
        raise HTTPException(status_code=400, detail="Can't hide rub")
    await UserDAO(session).change_currency_visibility(user=user, currency=currency)
    await session.commit()

@router.post('/swap')
async def swap(session: Annotated[AsyncSession, Depends(get_session)],
              user: Annotated[User, Depends(load_user)],
              swap: SwapCreate):
    user_dao = UserDAO(session)
    if swap.from_currency_quantity > await user_dao.get_balance(user,
                                                                 swap.from_currency):
        raise HTTPException(400, 'User dont have enough balance')
    to_currency_quantity=await currency_exchange.get_rate(
            from_currency=swap.from_currency,
            to_currency=swap.to_currency,
            amount=swap.from_currency_quantity
        )
    await user_dao.swap(user=user, **swap.model_dump(), 
                        to_currency_quantity=to_currency_quantity)
    swap = SwapDBModel(**swap.model_dump(), user_id=user.id, 
                       rate=to_currency_quantity/swap.from_currency_quantity,
                       to_currency_quantity=to_currency_quantity)
    session.add(swap)
    await session.commit()
    return {'to_currency_quantity': to_currency_quantity}

@router.get('/transaction_history', response_model=list[TransactionDetails])
async def get_transaction_history(session: Annotated[AsyncSession, Depends(get_session)],
                                  user: Annotated[User, Depends(load_user)],
                                  currency: CryptoCurrencyEnum):
    result = []
    for withdrawal in await WithdrawalDAO(session).get_by_currency(user, currency):
        result.append(WithdrawalDetails.model_validate(
            withdrawal, from_attributes=True
        ))
    for deposit in await DepositDAO(session).get_by_currency(user, currency):
        result.append(DepositDetails.model_validate(
            deposit, from_attributes=True,
        ))
    for swap in await SwapDAO(session).get_by_currency(user, currency):
        result.append(SwapDetails.model_validate(
            swap, from_attributes=True
        ))
    if currency == CryptoCurrencyEnum.rub:
        for balance_change in await user.awaitable_attrs.balances_log:
            if balance_change.is_trade_result: continue
            result.append(SpecialTransactionDetails(
                type='bonus' if balance_change.is_bonus else 'other',
                **vars(balance_change), currency=CryptoCurrencyEnum.rub
            ))
    elif currency == CryptoCurrencyEnum.tether:
        for balance_change in await user.awaitable_attrs.balances_log:
            if balance_change.is_trade_result:
                result.append(SpecialTransactionDetails(
                    type='bonus' if balance_change.is_bonus else 'other',
                    **vars(balance_change), currency=CryptoCurrencyEnum.tether
                ))
    return sorted(result, key=lambda x: x.created_at, reverse=True)

@router.patch('/user/deposit/{id}', tags=['admin - finances'])
async def close_deposit(session: Annotated[AsyncSession, Depends(get_session)],
                         admin: Annotated[User, Depends(load_user)],
                         id: int, status: Literal['pending', 'cancelled']):
    dao = DepositDAO(session)
    deposit = await dao.get(id=id)
    if not deposit:
        raise HTTPException(status_code=404, detail='Deposit not found')
    if deposit.status != DepositStatusEnum.created:
        raise HTTPException(status_code=400, detail='This action not allowed')
    deposit.status = DepositStatusEnum[status]
    session.add(deposit)
    await session.commit()
    return

        
@router.post(config.CB_WEBHOOK_PATH, include_in_schema=True)
async def cryptobot_webhook(cryptopay_update: Update, 
                            session: Annotated[AsyncSession, Depends(get_session)]) -> None:
    user_dao = UserDAO(session)
    deposit_dao = DepositDAO(session)
    invoice_id = cryptopay_update.payload.invoice_id
    if (user := await user_dao.get_by_cb_invoice_id(invoice_id)):
        await user_dao.accept_cb_invoice(user, cryptopay_update)
        deposit = await deposit_dao.get_deposit_by_cb_invoice_id(invoice_id)
        await deposit_dao.close_deposit(deposit)
        await session.commit()
        await bot.send_message(user.tg_id, 'Ваш депозит успешно зачислен')

@router.post('/activate_promocode')
async def activate_promocode(session: Annotated[AsyncSession, Depends(get_session)],
                             user: Annotated[User, Depends(load_user)],
                             code: str):
    dao = PromocodeDAO(session)
    promocode = await dao.get_by_code(code)
    if not promocode:
        raise HTTPException(404, detail='promocode not found')
    try: 
        await dao.activate_promocode(promocode, user)
    except ValueError:
        await session.rollback()
        raise HTTPException(400, detail='User already activated this promocode')
    else:
        await session.commit()
    return {'amount': promocode.amount}


@router.post('/start_phone_verification', tags=['verification - phone'])
async def start_phone_verification(session: Annotated[AsyncSession, Depends(get_session)],
                             user: Annotated[User, Depends(load_user)],
                             phone: str):
    if user.phone or user.ucaller_code: 
        raise HTTPException(400, detail='User already verified phone')
    user.ucaller_code = await ucaller_client.verificate(phone)
    user.phone = phone
    session.add(user)
    await session.commit()

@router.post('/complete_phone_verification', tags=['verification - phone'])
async def complete_phone_verification(session: Annotated[AsyncSession, Depends(get_session)],
                                      user: Annotated[User, Depends(load_user)],
                                      code: str):
    if not user.ucaller_code:
        raise HTTPException(400, detail='User not started phone verification')
    if user.ucaller_code != code:
        raise HTTPException(400, detail='Wrong code')
    user.ucaller_code = None
    session.add(user)
    await session.commit()

@router.post('/fortune_wheel_spin')
async def fortune_wheel_spin(session: Annotated[AsyncSession, Depends(get_session)],
                              user: Annotated[User, Depends(load_user)]) -> float:
    dao = FortuneWheelDAO(session)
    if not await dao.check_wheel_active(user):
        raise HTTPException(400, detail='Wheel is not available for this user')
    gain = await dao.spin(
        user,
        config.FORTUNE_WHEEL_DAILY_GAIN - (await dao.get_today_total_gain())
    )
    log = BalanceChangesLog(
        amount=gain, user_id=user.id, is_bonus=True, comment='Колесо фортуны')
    session.add(log)
    await session.commit()
    return gain


@router.get('/vk/login_url')
async def gen_vk_login_url(user: Annotated[User, Depends(load_user)]):
    '''Generate link for loggining with VK'''
    if user.vk_linked: 
        raise HTTPException(400, detail='VK account already linked')
    code_verifier = ''.join(random.choices(string.ascii_letters+string.digits, k=50))
    state = ''.join(random.choices(string.ascii_letters, k=25))
    return {'url': vk_client.start_auth(code_verifier, str(user.id), state=state)}

@router.get('/vk/callback')
async def process_vk_callback(session: Annotated[AsyncSession, Depends(get_session)],
                              code: str, state: str, device_id: str):
    '''Only for calling from VK'''
    dao = UserDAO(session)
    user_id = vk_client.get_user_id(state)
    if not user_id:
        raise HTTPException(400, detail='User not found')
    user = await dao.get(user_id)
    if user.vk_linked:
        raise HTTPException(400, detail='VK account already linked')
    if not await vk_client.validate_code(code=code, state=state, device_id=device_id,
                                         code_verifier=vk_client.code_verifiers[state]):
        raise HTTPException(400, detail='Invalid code')
    user.vk_linked = True
    log = BalanceChangesLog(
        amount=25, user_id=user.id, is_bonus=True,
        comment='Подключение аккаунта VK'
    )
    session.add_all([user, log])
    await session.commit()
    return RedirectResponse('/static/index.html')


@router.post('/users/login-history', response_model=LoginLogDetails)
async def create_login_log(
    session: Annotated[AsyncSession, Depends(get_session)],
    login_log: LoginLogCreate,
    user: Annotated[User, Depends(load_user)],
    client_request: Request
):
    new_log = LoginLog(
        ip=client_request.client.host,
        device_info=login_log.device_info,
        user_id=user.id
    )
    session.add(new_log)
    await session.commit()
    await session.refresh(new_log)
    
    return LoginLogDetails.model_validate(new_log, from_attributes=True)
