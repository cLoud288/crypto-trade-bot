import { apiService } from '../services/api.js';

// Обновляем конфигурацию криптовалют, добавляя все поддерживаемые валюты
const cryptoConfig = {
    'BTC': { name: 'Bitcoin', icon: 'bitcoin-btc-logo.png' },
    'ETH': { name: 'Ethereum', icon: 'ethereum-eth-logo.png' },
    'USDT': { name: 'Tether', icon: 'tether-usdt-logo.png' },
    'TON': { name: 'Toncoin', icon: 'toncoin-ton-logo.png' },
    'RUB': { name: 'Российский рубль', icon: 'ruble-rub-logo.png' },
    'USDC': { name: 'USD Coin', icon: 'usd-coin-usdc-logo.png' },
    'BNB': { name: 'BNB', icon: 'bnb-bnb-logo.png' },
    'SOL': { name: 'Solana', icon: 'solana-sol-logo.png' },
    'DOGE': { name: 'Dogecoin', icon: 'dogecoin-doge-logo.png' },
    'ADA': { name: 'Cardano', icon: 'cardano-ada-logo.png' },
    'TRX': { name: 'Tron', icon: 'tron-trx-logo.png' },
    'DOT': { name: 'Polkadot', icon: 'polkadot-new-dot-logo.png' },
    'LINK': { name: 'Chainlink', icon: 'chainlink-link-logo.png' },
    'LTC': { name: 'Litecoin', icon: 'litecoin-ltc-logo.png' },
    'UNI': { name: 'Uniswap', icon: 'uniswap-uni-logo.png' },
    'ETC': { name: 'Ethereum Classic', icon: 'ethereum-classic-etc-logo.png' },
    'APT': { name: 'Aptos', icon: 'aptos-apt-logo.png' },
    'FIL': { name: 'Filecoin', icon: 'filecoin-fil-logo.png' },
    'ATOM': { name: 'Cosmos', icon: 'cosmos-atom-logo.png' },
    'SUI': { name: 'Sui', icon: 'sui-sui-logo.png' },
    'OP': { name: 'Optimism', icon: 'optimism-op-logo.png' },
    'GRT': { name: 'The Graph', icon: 'the-graph-grt-logo.png' },
    'AAVE': { name: 'Aave', icon: 'aave-aave-logo.png' },
};

document.addEventListener('DOMContentLoaded', () => {
    const tg = window.Telegram.WebApp;
    tg.expand();

    // Получаем параметры из URL
    const urlParams = new URLSearchParams(window.location.search);
    const currency = urlParams.get('currency')?.toUpperCase();
    const is_sbp = urlParams.get('is_sbp') == 'true' ? true: false

    console.log('Current currency from URL:', currency); // Добавим для отладки

    if (!currency || !cryptoConfig[currency]) {
        tg.showPopup({
            title: 'Ошибка',
            message: 'Валюта не указана или не поддерживается',
            buttons: [{
                type: 'ok',
            }]
        });
        return;
    }

    // Устанавливаем информацию о валюте
    const currencyInfo = cryptoConfig[currency];
    document.getElementById('currencyIcon').src = `images/${currencyInfo.icon}`;
    document.getElementById('currencyName').textContent = currencyInfo.name;
    document.getElementById('currencyCode').textContent = currency;

    // Получаем элементы формы
    const form = document.getElementById('withdrawForm');
    const amountInput = document.getElementById('amount');
    const addressInput = document.getElementById('address');
    const submitButton = document.getElementById('submitButton');

    // Валидация формы
    const validateForm = () => {
        const amount = parseFloat(amountInput.value);
        const address = addressInput.value.trim();
        submitButton.disabled = !amount || amount <= 0 || !address;
    };

    // Обработчики событий для валидации
    amountInput.addEventListener('input', validateForm);
    addressInput.addEventListener('input', validateForm);

    // Обработка отправки формы
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            submitButton.disabled = true;
            submitButton.textContent = 'Обработка...';

            const amount = amountInput.value;
            const address = addressInput.value.trim();

            if (!amount || parseFloat(amount) <= 0) {
                throw new Error('Введите корректную сумму');
            }
            if (!address) {
                throw new Error('Введите адрес кошелька');
            }

            const withdrawalData = {
                currency: currency,
                amount: Math.floor(Number(amount)),
                address: address
            };
            if (is_sbp) withdrawalData.method = 'sbp'
            console.log('Withdrawal data:', withdrawalData);

            try {
                await apiService.createWithdrawal(withdrawalData);

                tg.showPopup({
                    title: 'Успешно!',
                    message: `Заявка на вывод ${amount} ${currency} успешно создана`,
                    buttons: [{
                        type: 'ok',
                        text: 'Понятно'
                    }]
                });

                // Делаем редирект на основе исходной валюты
                if (currency === 'RUB') {
                    window.location.href = 'currency.html';
                } else {
                    window.location.href = `crypto-details.html?crypto=${currency.toLowerCase()}`;
                }

            } catch (error) {
                console.error('Error details:', error);
                
                // Проверяем текст ошибки
                if (error.message.includes('not enough balance')) {
                    tg.showPopup({
                        title: 'Недостаточно средств',
                        message: `На вашем балансе недостаточно ${currency} для совершения этой операции`,
                        buttons: [{
                            type: 'ok',
                            text: 'Понятно'
                        }]
                    });
                } else {
                    tg.showPopup({
                        title: 'Ошибка',
                        message: 'Произошла ошибка при создании заявки на вывод',
                        buttons: [{
                            type: 'ok',
                            text: 'Закрыть'
                        }]
                    });
                }
            }

        } catch (error) {
            console.error('Form error:', error);
            tg.showPopup({
                title: 'Ошибка валидации',
                message: error.message || 'Пожалуйста, проверьте введенные данные',
                buttons: [{
                    type: 'ok',
                    text: 'Понятно'
                }]
            });
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Вывести средства';
        }
    });
}); 