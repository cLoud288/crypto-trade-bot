from enum import Enum


class RolesEnum(Enum):
    admin = 1
    manager = 2
    fin_manager = 3
    user = 4

class TradesEnum(Enum):
    long = 'long'
    short = 'short'

class DepositMethodsEnum(Enum):
    manual = 'manual'
    cryptobot = 'cryptobot'
    oneplat = 'oneplat'
    sbp = 'sbp'

class WithdrawalMethodsEnum(Enum):
    manual = 'manual'
    cryptobot = 'cryptobot'
    sbp = 'sbp'

class CurrencyEnum(Enum):
    rub = 'RUB'
    usd = 'USD'

class CryptoCurrencyEnum(Enum):
    bitcoin = 'BTC'
    ethereum = 'ETH'
    tether = 'USDT'
    usd_coin = 'USDC'
    bnb = 'BNB'
    solana = 'SOL'
    toncoin = 'TON'
    dogecoin = 'DOGE'
    cardano = 'ADA'
    tron = 'TRX'
    polkadot = 'DOT'
    chainlink = 'LINK'
    litecoin = 'LTC'
    uniswap = 'UNI'
    ethereum_classic = 'ETC'
    aptos = 'APT'
    filecoin = 'FIL'
    render = 'RNDR'
    cosmos = 'ATOM'
    sui = 'SUI'
    optimism = 'OP'
    the_graph = 'GRT'
    aave = 'AAVE'

    rub = 'RUB' # ? may be, it will be removed later...
              # ? or merged with CurrencyEnum...


class DepositStatusEnum(Enum):
    created = 'created'
    pending = 'pending'
    accepted = 'accepted'
    cancelled = 'cancelled'