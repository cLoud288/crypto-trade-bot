from ..models import (User, ChartCorrection, CardNumber, Promocode, InviteLink,
                      BalanceChangesLog, FortuneWheelSpin)
from api.schemas import CardNumberCreate as CardNumberModel, ChatCorrectionSearchParams
from sqlalchemy import select, func, or_, and_, not_, exists
from enums import CryptoCurrencyEnum, DepositMethodsEnum
from .base import BaseDAO
import datetime as dt
import random


class CardNumberDAO(BaseDAO[CardNumber]):
    model = CardNumber

    async def get_card(self, amount: int, currency: CryptoCurrencyEnum,
                       method: DepositMethodsEnum) -> CardNumber:
        return await self.session.scalar(
            select(CardNumber)
            .where(
                and_(
                    CardNumber.currency == currency,
                    CardNumber.is_active == True,
                    CardNumber.is_sbp == (method == DepositMethodsEnum.sbp),
                    or_(CardNumber.interval_start.is_(None),
                         CardNumber.interval_start <= amount),
                    or_(
                        CardNumber.interval_end.is_(None),
                        CardNumber.interval_end >= amount)
                )
            )
            .order_by(func.rand())
            .limit(1)
        )
    def add_card(self, card: CardNumberModel) -> CardNumber:
        card_number = CardNumber(**card.model_dump())
        self.session.add(card_number)
        return card_number
    
class ChartCorrectionsDAO(BaseDAO[ChartCorrection]):
    model = ChartCorrection
    async def get_corrections(self, user: User, get: ChatCorrectionSearchParams):
        return (await self.session.scalars(
            select(ChartCorrection)
            .where(ChartCorrection.currency == get.currency,
                   ChartCorrection.time >= get.start_date,
                   ChartCorrection.time <= get.end_date,
                   or_(ChartCorrection.user_id == user.id,
                       ChartCorrection.user_id.is_(None)))
        )).all()


class PromocodeDAO(BaseDAO[Promocode]):
    model = Promocode

    async def get_by_code(self, code: str):
        return await self.session.scalar(
            select(Promocode)
            .where(Promocode.code==code, Promocode.activations_remains > 0)
        )

    async def activate_promocode(self, promocode: Promocode, user: User):
        activated_by = await promocode.awaitable_attrs.users
        if user in activated_by or promocode.activations_remains < 1:
            raise ValueError
        activated_by.append(user)
        promocode.activations_remains -= 1
        user.rub_balance += promocode.amount
        log = BalanceChangesLog(
            user_id=user.id,
            amount=promocode.amount,
            is_bonus=True,
            comment=f'Promocode {promocode.code} activated'
        )
        self.session.add_all([promocode, user, log])


    async def get_all(self):
        return (await self.session.scalars(
            select(Promocode)
            .where(Promocode.activations_remains > 0))).all()

    
class InviteLinkDAO(BaseDAO[InviteLink]):
    model = InviteLink
        
    async def get_by_code(self, code: str) -> InviteLink | None:
        return await self.session.scalar(
            select(InviteLink)
            .where(InviteLink.code==code,
                   InviteLink.is_activated==False)
        )

    async def get_with_filter_by_status(self, 
                                        is_activated: bool, page_id: int, page_size: int):
        base_query = select(InviteLink).where(InviteLink.is_activated == is_activated)
        final_query = (base_query
            .order_by(InviteLink.id)
            .offset(page_id*page_size)
            .limit(page_size))
        count = await self.session.scalar(select(func.count()).select_from(base_query))
        return (await self.session.scalars(final_query)).all(), count


class FortuneWheelDAO(BaseDAO[FortuneWheelSpin]):
    model = FortuneWheelSpin

    PRICES = [100, 200, 500, 1000]

    async def spin(self, user: User, total: int) -> float:
        ''':param total: total amount for all <b>remaining</b>(not daily) spins
        returns balance change and save log'''
        count = await self.get_users_count_with_active_wheel()
        available_prices = list(filter(lambda x: x <= total, self.PRICES))
        if count == 1:
            gain = max(available_prices)
        else:
            gain = random.choice(available_prices)
        self.session.add(
            FortuneWheelSpin(user_id=user.id, gain=gain)
        )
        return gain
        

    async def get_users_count_with_active_wheel(self):
        '''return count of user that can spin the fortune wheel today'''
        #today = dt.datetime.combine(dt.date.today(), dt.time())
        return await self.session.scalar(
            select(func.count())
            .select_from(User)
            .where(User.fortune_wheel_active_until <= dt.date.today())
            .where(
                not_(
                    exists().where(
                        FortuneWheelSpin.user_id == User.id,
                        FortuneWheelSpin.created_at >= dt.date.today()
                    )
                )
            )
        )

    async def get_today_total_gain(self) -> float:
        today = dt.datetime.combine(dt.date.today(), dt.time())
        return (await self.session.scalar(
            select(func.sum(FortuneWheelSpin.gain))
            .where(FortuneWheelSpin.created_at >= today)
        )) or 0.0
    
    async def check_wheel_active(self, user: User):
        if user.fortune_wheel_active_until < dt.date.today():
            return False
        return await self.session.scalar(
            select(not_(
                exists()
                .where(FortuneWheelSpin.user_id == user.id,
                 FortuneWheelSpin.created_at >= dt.date.today())
                )
            )
        )