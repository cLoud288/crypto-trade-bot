from aiogram.fsm.state import StatesGroup, State


class WaitPromocode(StatesGroup):
    wait_btn_click = State()
    wait_promocode = State()