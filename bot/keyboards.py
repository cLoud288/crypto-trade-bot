from aiogram.utils.keyboard import InlineKeyboardBuilder, InlineKeyboardMarkup
from aiogram.types import InlineKeyboardButton
import config


def get_deposit_kb(deposit_id: str) -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    builder.add(
        InlineKeyboardButton(
            text='Я оплатил',
            callback_data=f'confirm_deposit_{deposit_id}'))
    builder.add(
        InlineKeyboardButton(
            text='Отменить',
            callback_data=f'cancel_deposit_{deposit_id}'))
    return builder.as_markup()


def get_have_promocode_kb():
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='Да', callback_data='have_promocode')],
        [InlineKeyboardButton(text='Нет', callback_data='no_promocode')]
    ])

def get_pay_kb(pay_url: str):
    builder = InlineKeyboardBuilder()
    builder.add(
        InlineKeyboardButton(
            text='Оплатить',
            url=pay_url))
    return builder.as_markup()

def get_enter_invite_code_again_kb():
    builder = InlineKeyboardBuilder()
    builder.add(
        InlineKeyboardButton(
            text='Повторить',
            callback_data='enter_invite_code_again'))
    return builder.as_markup()

def get_subscribe_kb():
    builder = InlineKeyboardBuilder()
    builder.add(
        InlineKeyboardButton(
            text='Подписаться',
            url=f'tg://resolve?domain={config.SUBSCRIPTION_CHANNEL_ID.split('/')[-1]}'))
    builder.add(
        InlineKeyboardButton(
            text='Я подписался',
            callback_data='subscribed'
        )
    )
    return builder.as_markup()