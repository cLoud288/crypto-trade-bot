import { apiService } from './services/api.js';

let tg = window.Telegram.WebApp;
let fromCurrency = 'RUB';
let toCurrency = 'USDT';
let exchangeRate = 0;
let availableBalances = {};
let currentModalType = null;

// Список поддерживаемых валют
const CURRENCIES = {
    'BTC': { name: 'Bitcoin', icon: 'bitcoin-btc-logo.png' },
    'ETH': { name: 'Ethereum', icon: 'ethereum-eth-logo.png' },
    'USDT': { name: 'Tether', icon: 'tether-usdt-logo.png' },
    'USDC': { name: 'USD Coin', icon: 'usd-coin-usdc-logo.png' },
    'BNB': { name: 'BNB', icon: 'bnb-bnb-logo.png' },
    'SOL': { name: 'Solana', icon: 'solana-sol-logo.png' },
    'TON': { name: 'Toncoin', icon: 'toncoin-ton-logo.png' },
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
    'RUB': { name: 'Рубль', icon: 'ruble-rub-logo.png' },
};

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', async () => {
    tg.expand();
    setupEventListeners();
    await loadInitialData();
});

async function loadInitialData() {
    await updateBalances();
    await updateExchangeRate();
    updateCurrencyDisplay();
}

async function updateBalances() {
    try {
        const profile = await apiService.getMyProfile();
        availableBalances = profile.balances;
        updateAvailableBalance();
    } catch (error) {
        console.error('Error loading balances:', error);
    }
}

function updateAvailableBalance() {
    const balance = availableBalances[fromCurrency]?.amount || 0;
    document.getElementById('fromAvailableBalance').textContent = 
        `${formatCurrency(balance)} ${fromCurrency}`;
}

// Добавляем новую функцию для форматирования с ограничением до 2 знаков
function formatCurrency(amount) {
    if (amount === null || amount === undefined) {
        amount = 0;
    }
    const num = parseFloat(amount);
    if (isNaN(num)) {
        return '0.00';
    }
    return num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Функция для получения актуального курса обмена
async function updateExchangeRate() {
    try {
        let rate = 0;
        
        if (fromCurrency === toCurrency) {
            rate = 1;
        } else {
            // Особая обработка для пары RUB/USDT или USDT/RUB
            if ((fromCurrency === 'RUB' && toCurrency === 'USDT') || 
                (fromCurrency === 'USDT' && toCurrency === 'RUB')) {
                const rubRate = await getUSDTRate('RUB');
                if (fromCurrency === 'RUB') {
                    // RUB -> USDT: делим на курс рубля
                    rate = 1 / rubRate;
                } else {
                    // USDT -> RUB: умножаем на курс рубля
                    rate = rubRate;
                }
            } else {
                // Получаем курс через USDT как базовую валюту
                const fromRate = await getUSDTRate(fromCurrency);
                const toRate = await getUSDTRate(toCurrency);
                
                if (fromRate && toRate) {
                    // Если одна из валют RUB, нужно учесть, что курс RUB это RUB/USD
                    if (fromCurrency === 'RUB') {
                        rate = 1 / (fromRate * toRate);
                    } else if (toCurrency === 'RUB') {
                        rate = fromRate * toRate;
                    } else {
                        rate = fromRate / toRate;
                    }
                }
            }
        }

        if (rate > 0) {
            exchangeRate = rate;
            document.getElementById('exchangeRate').textContent = 
                `1 ${fromCurrency} = ${formatBalance(rate)} ${toCurrency}`;
            updateToAmount();
        }
    } catch (error) {
        console.error('Error updating exchange rate:', error);
        tg.showPopup({
            title: 'Ошибка',
            message: 'Не удалось получить актуальный курс обмена',
            buttons: [{ type: 'ok' }]
        });
    }
}

// Получение курса валюты к USDT
async function getUSDTRate(currency) {
    try {
        if (currency === 'USDT') return 1;
        if (currency === 'RUB') {
            // Для рубля используем специальный API
            const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            const data = await response.json();
            // Возвращаем курс RUB/USD (сколько рублей за 1 доллар)
            return data.rates.RUB;
        }

        // Для остальных криптовалют используем Binance API
        const symbol = `${currency}USDT`;
        const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`);
        const data = await response.json();
        
        if (data.price) {
            return parseFloat(data.price);
        }
        throw new Error(`Не удалось получить курс для ${currency}`);
    } catch (error) {
        console.error(`Error getting USDT rate for ${currency}:`, error);
        return null;
    }
}

// Форматирование числа с учетом специфики валюты
function formatBalance(amount, currency = null) {
    if (amount === 0) return '0';
    
    let decimals = 8;
    if (currency === 'RUB') decimals = 2;
    else if (currency === 'USDT' || currency === 'USDC') decimals = 4;
    
    return parseFloat(amount)
        .toFixed(decimals)
        .replace(/\.?0+$/, '');
}

// Обновляем функцию updateToAmount
function updateToAmount() {
    const fromAmount = parseFloat(document.getElementById('fromAmount').value) || 0;
    const toAmount = fromAmount * exchangeRate;
    
    document.getElementById('toAmount').value = formatBalance(toAmount, toCurrency);
    
    // Обновляем состояние кнопки обмена
    const exchangeButton = document.getElementById('exchangeButton');
    const availableBalance = availableBalances[fromCurrency]?.amount || 0;
    const minAmount = getMinAmount(fromCurrency);
    
    const hasEnoughBalance = fromAmount <= availableBalance;
    const isAboveMinAmount = fromAmount >= minAmount;
    const isValidAmount = fromAmount > 0;
    
    exchangeButton.disabled = !isValidAmount || !hasEnoughBalance || !isAboveMinAmount;
    
    // Обновляем текст кнопки в зависимости от условий
    if (!isValidAmount) {
        exchangeButton.textContent = 'Обменять';
    } else if (!hasEnoughBalance) {
        exchangeButton.textContent = 'Недостаточно средств';
    } else if (!isAboveMinAmount) {
        exchangeButton.textContent = 'Минимальная сумма не достигнута';
    } else {
        exchangeButton.textContent = 'Обменять';
    }
}

function setupEventListeners() {
    // Обработчики для выбора валют
    document.getElementById('fromCurrencyBtn').addEventListener('click', () => showCurrencyModal('from'));
    document.getElementById('toCurrencyBtn').addEventListener('click', () => showCurrencyModal('to'));
    
    // Обновляем настройки поля ввода суммы
    const fromAmountInput = document.getElementById('fromAmount');
    fromAmountInput.setAttribute('type', 'text'); // Меняем на text для лучшего контроля
    fromAmountInput.setAttribute('inputmode', 'decimal'); // Используем decimal для точки
    fromAmountInput.setAttribute('autocomplete', 'off'); // Отключаем автозаполнение
    fromAmountInput.setAttribute('placeholder', '0.0');
    
    // Обработчик ввода с поддержкой точки и нуля
    fromAmountInput.addEventListener('input', (e) => {
        let value = e.target.value;
        
        // Заменяем запятую на точку
        value = value.replace(',', '.');
        
        // Разрешаем только цифры и точку
        value = value.replace(/[^\d.]/g, '');
        
        // Разрешаем только одну точку
        const parts = value.split('.');
        if (parts.length > 2) {
            value = parts[0] + '.' + parts.slice(1).join('');
        }
        
        // Разрешаем ввод "0." и "0.0"
        if (value === '0.' || value === '0.0' || value === '.') {
            e.target.value = value;
            return;
        }
        
        // Ограничиваем количество знаков после точки
        if (parts[1] && parts[1].length > 8) {
            value = parts[0] + '.' + parts[1].slice(0, 8);
        }
        
        // Убираем ведущие нули, кроме "0."
        if (value.length > 1 && value[0] === '0' && value[1] !== '.') {
            value = value.replace(/^0+/, '');
        }
        
        e.target.value = value;
        updateToAmount();
    });

    // Обработчик кнопки обмена
    document.getElementById('exchangeButton').addEventListener('click', () => {
        // Убираем фокус с поля ввода для закрытия клавиатуры
        fromAmountInput.blur();
        handleExchange();
    });

    // Обработчик для кнопки свапа валют
    document.getElementById('swapButton').addEventListener('click', () => {
        // Убираем фокус с поля ввода для закрытия клавиатуры
        fromAmountInput.blur();
        handleSwap();
    });

    // Добавляем обработчик для закрытия клавиатуры при нажатии на любое место
    document.addEventListener('touchstart', (e) => {
        // Проверяем, что нажатие не на поле ввода и не на его родителя
        if (e.target !== fromAmountInput && 
            !e.target.closest('.amount-input-container')) {
            fromAmountInput.blur();
        }
    }, { passive: true });
    
    // Обработчик поиска валют
    document.getElementById('currencySearch').addEventListener('input', handleCurrencySearch);
    
    // Закрытие модального окна
    document.querySelector('.close-button').addEventListener('click', () => {
        document.getElementById('currencyModal').style.display = 'none';
    });

    document.querySelector('.modal').addEventListener('click', function(e) {
        if (e.target === this) {
            this.style.display = 'none';
        }
    });
}

// Обработка обмена местами валют
async function handleSwap() {
    const fromAmount = document.getElementById('fromAmount').value;
    const toAmount = document.getElementById('toAmount').value;
    
    [fromCurrency, toCurrency] = [toCurrency, fromCurrency];
    updateCurrencyDisplay();
    
    // Сначала обновляем курс
    await updateExchangeRate();
    
    // Затем обновляем значения с учетом нового курса
    if (fromAmount && toAmount) {
        document.getElementById('fromAmount').value = toAmount;
        updateToAmount();
    }
    
    updateAvailableBalance();
}

function showCurrencyModal(type) {
    currentModalType = type;
    const modal = document.getElementById('currencyModal');
    const currencyList = document.getElementById('currencyList');
    const searchInput = document.getElementById('currencySearch');
    
    searchInput.value = '';
    currencyList.innerHTML = '';
    
    Object.entries(CURRENCIES).forEach(([code, details]) => {
        if (code !== (type === 'from' ? toCurrency : fromCurrency)) {
            const item = createCurrencyItem(code, details);
            currencyList.appendChild(item);
        }
    });
    
    modal.style.display = 'flex';
    searchInput.focus();
}

function createCurrencyItem(code, details) {
    const item = document.createElement('div');
    item.className = 'currency-item';
    item.innerHTML = `
        <img src="images/${details.icon}" alt="${code}">
        <div class="currency-item-info">
            <div class="currency-item-name">${details.name}</div>
            <div class="currency-item-balance">${formatCurrency(availableBalances[code]?.amount || 0)} ${code}</div>
        </div>
    `;
    
    item.addEventListener('click', async () => {
        if (currentModalType === 'from') {
            fromCurrency = code;
        } else {
            toCurrency = code;
        }
        
        document.getElementById('currencyModal').style.display = 'none';
        updateCurrencyDisplay();
        await updateExchangeRate();
        updateAvailableBalance();
    });
    
    return item;
}

function updateCurrencyDisplay() {
    // Обновляем отображение выбранных валют
    document.getElementById('fromCurrencyIcon').src = `images/${CURRENCIES[fromCurrency].icon}`;
    document.getElementById('fromCurrencyCode').textContent = fromCurrency;
    
    document.getElementById('toCurrencyIcon').src = `images/${CURRENCIES[toCurrency].icon}`;
    document.getElementById('toCurrencyCode').textContent = toCurrency;
}

// Обработка обмена
async function handleExchange() {
    try {
        const fromAmount = parseFloat(document.getElementById('fromAmount').value);
        const toAmount = parseFloat(document.getElementById('toAmount').value);

        // Убираем фокус с поля ввода, чтобы скрыть клавиатуру
        document.getElementById('fromAmount').blur();
        document.getElementById('toAmount').blur();

        if (!fromAmount || fromAmount <= 0) {
            tg.showPopup({
                title: 'Ошибка',
                message: 'Введите сумму для обмена',
                buttons: [{ type: 'ok' }]
            });
            return;
        }

        // Проверяем достаточность баланса
        const availableBalance = availableBalances[fromCurrency]?.amount || 0;
        if (fromAmount > availableBalance) {
            tg.showPopup({
                title: 'Недостаточно средств',
                message: `Доступно: ${formatBalance(availableBalance, fromCurrency)} ${fromCurrency}`,
                buttons: [{ type: 'ok' }]
            });
            return;
        }

        // Показываем подтверждение обмена после небольшой задержки
        await new Promise(resolve => setTimeout(resolve, 100)); // Даем время клавиатуре закрыться
        
        const confirmResult = await new Promise((resolve) => {
            tg.showConfirm(`Вы хотите обменять ${formatBalance(fromAmount, fromCurrency)} ${fromCurrency} на ${formatBalance(toAmount, toCurrency)} ${toCurrency}?`, (confirmed) => {
                resolve(confirmed);
            });
        });

        if (!confirmResult) {
            return;
        }

        const exchangeButton = document.getElementById('exchangeButton');
        exchangeButton.disabled = true;
        exchangeButton.textContent = 'Обмен...';

        try {
            // Проверяем, что обе валюты поддерживаются
            if (!CURRENCIES[fromCurrency] || !CURRENCIES[toCurrency]) {
                throw new Error(`Валюта ${!CURRENCIES[fromCurrency] ? fromCurrency : toCurrency} не поддерживается`);
            }
            
            // Отправляем запрос на обмен с правильными именами полей
            const response = await apiService.swap({
                from_currency: fromCurrency,
                to_currency: toCurrency,
                from_currency_quantity: fromAmount,
                to_currency_quantity: toAmount,
                rate: exchangeRate
            });

            if (response.success) {
                tg.showPopup({
                    title: 'Успешно',
                    message: 'Обмен выполнен успешно!',
                    buttons: [{ type: 'ok' }]
                });
                
                await updateBalances();
                document.getElementById('fromAmount').value = '';
                document.getElementById('toAmount').value = '';
                updateToAmount();
            }
        } catch (error) {
            console.error('Exchange error:', error);
            let errorMessage = 'Произошла ошибка при обмене';
            
            try {
                const errorData = JSON.parse(error.message);
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                errorMessage = error.message || errorMessage;
            }
            
            tg.showPopup({
                title: 'Ошибка',
                message: errorMessage,
                buttons: [{ type: 'ok' }]
            });
        } finally {
            exchangeButton.disabled = false;
            exchangeButton.textContent = 'Обменять';
        }
    } catch (error) {
        console.error('General error:', error);
        tg.showPopup({
            title: 'Ошибка',
            message: 'Произошла ошибка',
            buttons: [{ type: 'ok' }]
        });
    }
}

// Добавляем функцию для определения минимальной суммы обмена
function getMinAmount(currency) {
    const minAmounts = {
        'BTC': 0.0001,
        'ETH': 0.01,
        'USDT': 1,
        'USDC': 1,
        'RUB': 100,
        'BNB': 0.01,
        'SOL': 0.1,
        'TON': 1,
        // Добавьте минимальные суммы для других валют
    };
    return minAmounts[currency] || 0;
}

function handleCurrencySearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const currencyList = document.getElementById('currencyList');
    currencyList.innerHTML = '';
    
    Object.entries(CURRENCIES).forEach(([code, details]) => {
        if (code !== (currentModalType === 'from' ? toCurrency : fromCurrency)) {
            if (
                code.toLowerCase().includes(searchTerm) ||
                details.name.toLowerCase().includes(searchTerm)
            ) {
                const item = createCurrencyItem(code, details);
                currencyList.appendChild(item);
            }
        }
    });
}
