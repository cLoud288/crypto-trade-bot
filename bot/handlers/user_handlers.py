from aiogram import Router, F, Bot
from aiogram.types import Message, CallbackQuery
from aiogram.filters import Command
from bot.handlers.states import WaitPromocode
from aiogram.fsm.context import FSMContext
from database.models import User, Deposit
from sqlalchemy.ext.asyncio import AsyncSession
from database.dao import InviteLinkDAO
from middlewares import AuthorizeMiddleware
from aiogram.types import ChatMemberUpdated
from datetime import datetime, timedelta
from aiogram.filters.chat_member_updated import (ChatMemberUpdatedFilter,
                                                  IS_MEMBER, IS_NOT_MEMBER)
from config import SUBSCRIPTION_CHANNEL_ID
from enums import DepositStatusEnum
from bot import keyboards as kb
import logging


router = Router()

router.message.middleware(AuthorizeMiddleware())
router.callback_query.middleware(AuthorizeMiddleware())
router.chat_member.middleware(AuthorizeMiddleware())

logger = logging.getLogger(__name__)


async def process_accounting(message: Message, state: FSMContext):
    if (await state.get_data()).get('sign_up_now'):
        await message.answer(
            'Добро пожаловать!\n'
            'Зайдите в mini app чтобы начать торговать 🚀\n'
            'У вас есть промокод?', reply_markup=kb.get_have_promocode_kb())
        await state.set_state(WaitPromocode.wait_btn_click)
    else:
        await message.answer('Добро пожаловать!\n'
                             'Зайдите в mini app чтобы начать торговать 🚀')

FORBID_TEXT = '''❗️Для использования бота необходимо подписаться на канал!
Дальше отправьте команду /start, либо же нажмите кнопку ниже'''

@router.message(Command("start"))
async def cmd_start(message: Message, user: User, state: FSMContext):
    sign_up_now = user.created_on + timedelta(seconds=2) > datetime.now()
    if sign_up_now:
        await state.update_data(sign_up_now=True)
    if not user.is_subscribed and SUBSCRIPTION_CHANNEL_ID:
        await message.answer(FORBID_TEXT, reply_markup=kb.get_subscribe_kb())
    else:
        await process_accounting(message, state)

@router.callback_query(F.data == 'subscribed')
async def subscribed(cb: CallbackQuery, user: User, state: FSMContext, session: AsyncSession):
    if not user.is_subscribed:
        global CHANNEL_ID
        await update_channel_id(cb.bot)
        status = await cb.bot.get_chat_member(CHANNEL_ID, user.tg_id)
        user.is_subscribed = status.status in ['member', 'administrator', 'creator']
        session.add(user)
    await cb.answer()
    if user.is_subscribed:
        await cb.message.delete()
        await process_accounting(cb.message, state)
    else:

        await cb.message.answer(FORBID_TEXT, reply_markup=kb.get_subscribe_kb())

@router.callback_query(F.data == 'have_promocode')
async def have_promocode(cb: CallbackQuery, state: FSMContext):
    await cb.answer()
    await cb.message.delete()
    await cb.message.answer('Введите промокод')
    await state.set_state(WaitPromocode.wait_promocode)
    await state.update_data(sign_up_now=False)

@router.callback_query(F.data == 'no_promocode')
async def without_promocode(cb: CallbackQuery, state: FSMContext):
    await cb.answer()
    await cb.message.delete()
    await state.clear()
    await state.update_data(sign_up_now=False)
    await cb.message.answer('Добро пожаловать!\n'
                            'Зайдите в mini app чтобы начать торговать 🚀')
    
@router.callback_query(F.data == 'enter_invite_code_again')
async def enter_invite_code_again(cb: CallbackQuery, state: FSMContext):
    await cb.answer()
    await cb.message.delete()
    await cb.message.answer('Введите промокод')
    await state.set_state(WaitPromocode.wait_promocode)

@router.message(F.text, WaitPromocode.wait_promocode)
async def enter_promocode(message: Message, state: FSMContext, session: AsyncSession,
                          user: User):
    invite_link = await InviteLinkDAO(session).get_by_code(message.text)
    if not invite_link:
        await message.answer(
            'Такого промокода не существует\n'
            'Зайдите в mini app чтобы начать торговать 🚀',
            reply_markup=kb.get_enter_invite_code_again_kb()
                             )
        await state.clear()
        return
    await message.answer('Промокод принят\n'
                         'Зайдите в mini app чтобы начать торговать 🚀')
    user.count_of_profit_trades = invite_link.count_of_profit_trades
    user.fortune_wheel_active_until = (
        datetime.now()
          + timedelta(days=invite_link.fortune_wheel_duration)).date()
    invite_link.is_activated = True
    session.add_all([user, invite_link])
    await state.clear()
    await session.commit()
    
@router.callback_query(F.data.startswith('confirm_deposit_'))
async def confirm_deposit(cb: CallbackQuery, session: AsyncSession, user: User):
    deposit_id = int(cb.data.split('_')[2])
    deposit = await session.get(Deposit, deposit_id)
    if deposit:
        deposit.status = DepositStatusEnum.pending
    await cb.answer()
    await cb.message.edit_text(
        'Ваша заявка принята, ожидайте подтверждения администратором')
    await session.commit()

@router.callback_query(F.data.startswith('cancel_deposit_'))
async def cancel_deposit(cb: CallbackQuery, session: AsyncSession, user: User):
    deposit_id = int(cb.data.split('_')[2])
    deposit = await session.get(Deposit, deposit_id)
    if deposit:
        deposit.status = DepositStatusEnum.cancelled
    await cb.answer()
    await cb.message.edit_text(
        'Ваша заявка отменена')
    await session.commit()

CHANNEL_ID = None


async def update_channel_id(bot: Bot):
    global CHANNEL_ID
    if not CHANNEL_ID and SUBSCRIPTION_CHANNEL_ID:
        channel_username = SUBSCRIPTION_CHANNEL_ID.split('/')[-1]
        try:
            channel = await bot.get_chat('@' + channel_username)
            CHANNEL_ID = channel.id
        except:
            logging.error('Channel not found')

@router.chat_member(ChatMemberUpdatedFilter(IS_NOT_MEMBER >> IS_MEMBER))
async def handle_my_chat_member_subscribed(my_chat_member: ChatMemberUpdated,
                                           session: AsyncSession, user: User, bot: Bot):
    global CHANNEL_ID
    await update_channel_id(bot)
    if my_chat_member.chat.id == CHANNEL_ID:
        user.is_subscribed = True
        session.add(user)

@router.chat_member(ChatMemberUpdatedFilter(IS_MEMBER >> IS_NOT_MEMBER))
async def handle_my_chat_member_left(my_chat_member: ChatMemberUpdated,
                                           session: AsyncSession, user: User, bot: Bot):
    global CHANNEL_ID
    await update_channel_id(bot)
    if my_chat_member.chat.id == CHANNEL_ID:
        user.is_subscribed = False
        session.add(user)