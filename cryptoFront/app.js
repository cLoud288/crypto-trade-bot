import { apiService } from './services/api.js';

let tg;

// Конфигурация валют
const CURRENCIES = {
    BTC: { name: 'Bitcoin', image: 'bitcoin-btc-logo.png' },
    ETH: { name: 'Ethereum', image: 'ethereum-eth-logo.png' },
    USDT: { name: 'Tether', image: 'tether-usdt-logo.png' },
    USDC: { name: 'USD Coin', image: 'usd-coin-usdc-logo.png' },
    BNB: { name: 'BNB', image: 'bnb-bnb-logo.png' },
    SOL: { name: 'Solana', image: 'solana-sol-logo.png' },
    TON: { name: 'Toncoin', image: 'toncoin-ton-logo.png' },
    DOGE: { name: 'Dogecoin', image: 'dogecoin-doge-logo.png' },
    ADA: { name: 'Cardano', image: 'cardano-ada-logo.png' },
    TRX: { name: 'Tron', image: 'tron-trx-logo.png' },
    DOT: { name: 'Polkadot', image: 'polkadot-new-dot-logo.png' },
    LINK: { name: 'Chainlink', image: 'chainlink-link-logo.png' },
    LTC: { name: 'Litecoin', image: 'litecoin-ltc-logo.png' },
    UNI: { name: 'Uniswap', image: 'uniswap-uni-logo.png' },
    ETC: { name: 'Ethereum Classic', image: 'ethereum-classic-etc-logo.png' },
    APT: { name: 'Aptos', image: 'aptos-apt-logo.png' },
    FIL: { name: 'Filecoin', image: 'filecoin-fil-logo.png' },
    ATOM: { name: 'Cosmos', image: 'cosmos-atom-logo.png' },
    SUI: { name: 'Sui', image: 'sui-sui-logo.png' },
    OP: { name: 'Optimism', image: 'optimism-op-logo.png' },
    GRT: { name: 'The Graph', image: 'the-graph-grt-logo.png' },
    AAVE: { name: 'Aave', image: 'aave-aave-logo.png' },
};

// По умолчанию видимые валюты
const DEFAULT_VISIBLE = ['BTC', 'ETH', 'TON'];

try {
    tg = window.Telegram.WebApp;
} catch (error) {
    console.error('Ошибка инициализации Telegram WebApp:', error);
}

if (tg) {
    tg.expand();
    tg.enableClosingConfirmation();
}

document.addEventListener('DOMContentLoaded', async () => {
    try {
        if (!tg) {
            console.error('Telegram WebApp не инициализирован');
            return;
        }

        tg.ready();
        tg.expand();

        // Проверяем, есть ли сохраненные настройки видимости в localStorage
        const savedVisibility = localStorage.getItem('cryptoVisibility');
        if (savedVisibility) {
            console.log('Найдены сохраненные настройки видимости:', savedVisibility);
            // Если страница была обновлена после изменения настроек, 
            // принудительно обновляем список криптовалют
            const visibilityStates = JSON.parse(savedVisibility);
            
            // Создаем временный объект балансов на основе сохраненных настроек
            const tempBalances = {};
            Object.keys(visibilityStates).forEach(currency => {
                tempBalances[currency] = {
                    amount: 0,
                    is_hidden: !visibilityStates[currency]
                };
            });
            
            // Обновляем список криптовалют на основе сохраненных настроек
            updateCryptoList(tempBalances);
        }

        // Инициализируем обновление цен сразу при загрузке
        updateCryptoPrices();

        // Инициализируем профиль если есть API
        try {
            await loadProfileAndBalances();
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            
            // Проверяем, является ли ошибка блокировкой пользователя
            if (error.response && error.response.status === 403 && 
                error.responseData && error.responseData.detail === "user is blocked") {
                // Показываем уведомление о блокировке
                tg.showPopup({
                    title: 'Аккаунт заблокирован',
                    message: 'Ваш аккаунт был заблокирован администратором. Пожалуйста, обратитесь в поддержку для получения дополнительной информации.',
                    buttons: [{type: 'ok'}]
                });
                
                // Можно также добавить блокирующий оверлей на страницу
                const blockedOverlay = document.createElement('div');
                blockedOverlay.className = 'blocked-overlay';
                blockedOverlay.innerHTML = `
                    <div class="blocked-message">
                        <h2>Аккаунт заблокирован</h2>
                        <p>Ваш аккаунт был заблокирован администратором.</p>
                        <p>Пожалуйста, обратитесь в поддержку для получения дополнительной информации.</p>
                    </div>
                `;
                
                // Добавляем стили для оверлея
                const style = document.createElement('style');
                style.textContent = `
                    .blocked-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        background: rgba(0, 0, 0, 0.8);
                        z-index: 9999;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        backdrop-filter: blur(5px);
                    }
                    .blocked-message {
                        background: var(--tg-theme-bg-color, #fff);
                        padding: 20px;
                        border-radius: 12px;
                        text-align: center;
                        max-width: 80%;
                    }
                    .blocked-message h2 {
                        color: #F44336;
                        margin-bottom: 15px;
                    }
                    .blocked-message p {
                        margin: 10px 0;
                    }
                `;
                
                document.head.appendChild(style);
                document.body.appendChild(blockedOverlay);
                
                // Блокируем все интерактивные элементы
                document.querySelectorAll('button, a, input').forEach(el => {
                    el.disabled = true;
                    el.style.pointerEvents = 'none';
                });
                
                return; // Прерываем дальнейшую инициализацию
            }
        }

        // Активная навигация
        initializeNavigation();

        // Обработчики для кнопок действий
        initializeActionButtons();

        // Инициализируем обработчики для валютных счетов
        initializeCurrencyHandlers();

        // Предотвращаем скролл основного документа
        document.body.addEventListener('touchmove', (e) => {
            e.preventDefault();
        }, { passive: false });

        // Разрешаем скролл только внутри контейнера
        const container = document.querySelector('.container');
        if (container) {
            container.addEventListener('touchmove', (e) => {
                e.stopPropagation();
            }, { passive: true });
        }

        // Предотвращаем масштабирование
        document.addEventListener('gesturestart', (e) => {
            e.preventDefault();
        });

    } catch (error) {
        console.error('Ошибка инициализации приложения:', error);
    }
});

function createCryptoElement(currency, data, balance = 0) {
    const { name, image } = CURRENCIES[currency.toUpperCase()] || {};
    if (!name || !image) return null;

    const element = document.createElement('a');
    element.href = currency.toUpperCase() === 'RUB' ? 
        'currency.html' : 
        `crypto-details.html?crypto=${currency}`;
    element.className = 'crypto-item';
    element.style.textDecoration = 'none';
    
    element.innerHTML = `
        <div class="crypto-icon">
            <img src="images/${image}" alt="${currency}">
        </div>
        <div class="crypto-info">
            <div class="crypto-name">${name}</div>
            <div class="crypto-price">0.00$</div>
        </div>
        <div class="crypto-balance">
            <div class="balance-count" style="color: var(--tg-theme-text-color);">${balance}</div>
            <div class="balance-value">0.00$</div>
        </div>
    `;
    
    return element;
}

// Функция для динамического создания списка криптовалют
function updateCryptoList(balances) {
    const cryptoList = document.getElementById('dynamicCryptoList');
    if (!cryptoList) return;
    
    // Очищаем список
    cryptoList.innerHTML = '';
    
    // Получаем все валюты из конфигурации
    const currencies = Object.keys(CURRENCIES);
    
    // Фильтруем только видимые валюты
    const visibleCurrencies = currencies.filter(currency => {
        // Если валюта есть в балансах и не скрыта
        if (balances[currency]) {
            return !balances[currency].is_hidden;
        }
        // Если валюты нет в балансах, проверяем DEFAULT_VISIBLE
        return DEFAULT_VISIBLE.includes(currency);
    });
    
    // Если нет видимых валют, показываем валюты по умолчанию
    const currenciesToShow = visibleCurrencies.length > 0 ? 
        visibleCurrencies : DEFAULT_VISIBLE;
    
    console.log('Отображаемые криптовалюты:', currenciesToShow);
    
    // Создаем элементы для каждой видимой валюты
    currenciesToShow.forEach(currency => {
        const currencyInfo = CURRENCIES[currency];
        if (!currencyInfo) return;
        
        // Получаем баланс из данных
        const balance = balances[currency] ? balances[currency].amount || 0 : 0;
        
        // Создаем элемент с балансом
        const element = createCryptoElement(currency, currencyInfo, balance);
        if (element) {
            cryptoList.appendChild(element);
        }
    });
    
    // Обновляем цены для всех элементов
    updateCryptoPrices();
}

// Функция для логирования входа пользователя
async function logUserLogin() {
    try {
        // Получаем информацию об устройстве пользователя
        const userAgent = navigator.userAgent;
        
        // Обрезаем строку User-Agent до 95 символов и добавляем "..." если она длиннее
        const truncatedUserAgent = userAgent.substring(0, 95) + (userAgent.length > 95 ? '...' : '');
        
        console.log('Отправка данных для логирования входа:', {
            device_info: truncatedUserAgent
        });
        
        // Отправляем запрос на API
        const response = await fetch('/api/users/login-history', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-init-data': window.Telegram.WebApp.initData
            },
            body: JSON.stringify({
                device_info: truncatedUserAgent
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Ошибка при логировании входа: ${JSON.stringify(errorData)}`);
        }
        
        const result = await response.json();
        console.log('Вход пользователя успешно залогирован:', result);
        return result;
    } catch (error) {
        console.error('Ошибка при логировании входа:', error);
        // Не прерываем выполнение приложения из-за ошибки логирования
        return null;
    }
}

// Обновляем функцию loadProfileAndBalances, чтобы она вызывала logUserLogin
async function loadProfileAndBalances() {
    try {
        console.log('Загружаем профиль...');
        const profile = await apiService.getMyProfile();
        console.log('Получен профиль:', profile);
        
        // Логируем вход пользователя сразу после успешной загрузки профиля
        try {
            console.log('Логирование входа пользователя...');
            const logResult = await logUserLogin();
            if (logResult) {
                console.log('Вход успешно залогирован');
            }
        } catch (logError) {
            console.error('Ошибка при логировании входа:', logError);
            // Продолжаем выполнение даже при ошибке логирования
        }
        
        // Логируем Telegram ID для отладки
        if (profile && profile.tg_id) {
            console.log('Telegram ID пользователя:', profile.tg_id);
        }
        
        // Убедимся, что вызываем updateProfileInfo с данными профиля
        updateProfileInfo(profile);
        
        // Обновляем общий баланс
        updateTotalBalance(profile.balance);
        
        // Обновляем балансы для каждой валюты
        if (profile.balances) {
            updateCurrencyBalances(profile.balances);
            // Добавляем вызов функции для обновления списка криптовалют
            updateCryptoList(profile.balances);
        }
        
        return profile;
    } catch (error) {
        console.error('Ошибка при загрузке профиля:', error);
        return null;
    }
}

function updateProfileInfo(profile) {
    
    if (!profile) return;
    
    // Обновляем ID аккаунта (используем правильное поле для Telegram ID)
    const accountId = document.querySelector('.account-id');
    if (accountId) {
        // Проверяем разные возможные поля для Telegram ID
        const telegramId = profile.tg_id || profile.telegram_id || profile.id || '-';
        console.log('Используем ID для отображения:', telegramId);
        accountId.textContent = telegramId;
        
        // Если ID пустое, попробуем получить его из Telegram WebApp напрямую
        if (telegramId === '-') {
            try {
                const tg = window.Telegram.WebApp;
                if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
                    const tgUserId = tg.initDataUnsafe.user.id;
                    console.log('Получен ID из Telegram WebApp:', tgUserId);
                    accountId.textContent = tgUserId;
                }
            } catch (error) {
                console.error('Ошибка при получении ID из Telegram WebApp:', error);
            }
        }
    }
    
    // Обновляем статистику
    const statsElement = document.getElementById('orderStatElement');
    const total = profile.trades;
    const win = profile.profit_trades || 0;
    const loss = profile.loose_trades || 0;
    statsElement.innerHTML = `
        <span>${total}</span> / <span class="positive">${win}</span> / <span class="negative">${loss}</span>
    `;
    
    
    // Обновляем объем торгов
    const volumeElement = document.querySelector('.volume');
    if (volumeElement) {
        volumeElement.textContent = `${formatMoney(profile.volume || 0)} USDT`;
    }
}

function formatMoney(amount, symbol = '') {
    if (amount === null || amount === undefined) {
        amount = 0;
    }
    const num = parseFloat(amount);
    if (isNaN(num)) {
        return '0.00';
    }
    return `${symbol}${num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 8
    })}`;
}

function formatCurrency(amount, symbol = '') {
    if (amount === null || amount === undefined) {
        amount = 0;
    }
    const num = parseFloat(amount);
    if (isNaN(num)) {
        return '0.00';
    }
    return `${symbol}${num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

async function updateRubleRate() {
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        if (!data || !data.rates || !data.rates.RUB) {
            throw new Error('Invalid exchange rate data');
        }

        const rubRate = 1 / data.rates.RUB; // Конвертируем в USD/RUB
        
        // Находим элементы на странице
        const rubBalanceElement = document.querySelector('.currency-balance');
        const rubCodeElement = document.querySelector('.currency-code');
        
        if (rubBalanceElement && rubCodeElement) {
            // Получаем сумму в рублях
            const rubAmountStr = rubBalanceElement.textContent;
            const rubAmount = parseFloat(rubAmountStr.replace(/[^\d.]/g, ''));
            
            if (!isNaN(rubAmount)) {
                // Рассчитываем сумму в долларах
                const usdAmount = rubAmount * rubRate;
                // Обновляем отображение кода валюты и суммы в долларах
                rubCodeElement.textContent = `RUB • ${usdAmount.toFixed(2)}$`;
            }
        }
    } catch (error) {
        console.error('Ошибка получения курса рубля:', error);
        // В случае ошибки, пробуем снова через 5 секунд
        setTimeout(updateRubleRate, 5000);
    }
}

async function updateCryptoPrices() {
    try {
        // Обновляем курс рубля
        await updateRubleRate();

        // Получаем список всех валют из конфигурации
        const currencies = Object.keys(CURRENCIES);
        
        // Маппинг для специальных символов валют на Binance
        const symbolMapping = {
            'TONCOIN': 'TON',
            'USD_COIN': 'USDC',
            'THE_GRAPH': 'GRT',
            'ETHEREUM_CLASSIC': 'ETC',
            'CARDANO': 'ADA',
            'POLKADOT': 'DOT',
            'CHAINLINK': 'LINK',
            'LITECOIN': 'LTC',
            'UNISWAP': 'UNI',
            'APTOS': 'APT',
            'FILECOIN': 'FIL',
            'COSMOS': 'ATOM',
            'OPTIMISM': 'OP',
            'AAVE': 'AAVE',
            'DOGECOIN': 'DOGE',
            'TRON': 'TRX',
            'SOLANA': 'SOL',
        };
        
        // Обратный маппинг для поиска оригинального символа
        const reverseMapping = Object.fromEntries(
            Object.entries(symbolMapping).map(([key, value]) => [value, key])
        );
        
        // Создаем массив промисов для всех валют (кроме стейблкоинов)
        const promises = currencies
            .filter(symbol => !['USDT', 'USDC'].includes(symbol)) // Исключаем стейблкоины
            .map(symbol => {
                // Преобразуем символ если нужно
                const binanceSymbol = symbolMapping[symbol] || symbol;
                console.log(`Fetching price for ${symbol} using symbol ${binanceSymbol}`);
                return fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${binanceSymbol}USDT`)
                    .then(r => r.json())
                    .then(data => ({
                        originalSymbol: symbol,
                        binanceSymbol: binanceSymbol,
                        price: data.price
                    }))
                    .catch(error => {
                        console.error(`Ошибка получения курса для ${symbol}:`, error);
                        return {
                            originalSymbol: symbol,
                            binanceSymbol: binanceSymbol,
                            price: 0
                        };
                    });
            });

        // Получаем все курсы параллельно
        const results = await Promise.all(promises);

        // Обновляем цены на странице
        results.forEach(data => {
            if (data.price) {
                console.log(`Updating price for ${data.originalSymbol}: ${data.price}`);
                updateCryptoPrice(data.originalSymbol, data.price);
            }
        });

        // Стейблкоины всегда примерно 1$
        updateCryptoPrice('USDT', 1);
        updateCryptoPrice('USDC', 1);

        // Запускаем периодическое обновление
        setTimeout(updateCryptoPrices, 10000); // Обновляем каждые 10 секунд
    } catch (error) {
        console.error('Ошибка получения курсов криптовалют:', error);
        setTimeout(updateCryptoPrices, 30000); // В случае ошибки пробуем через 30 секунд
    }
}

function updateCryptoPrice(symbol, price) {
    const cryptoItem = document.querySelector(`[href*="crypto=${symbol}"]`);
    if (!cryptoItem) return;

    // Обновляем цену
    const priceElement = cryptoItem.querySelector('.crypto-price');
    if (priceElement) {
        const formattedPrice = Number(price).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        priceElement.textContent = `${formattedPrice}$`;
    }

    // Обновляем значение баланса в USD если есть количество
    const balanceCount = cryptoItem.querySelector('.balance-count');
    const balanceValue = cryptoItem.querySelector('.balance-value');
    
    if (balanceCount && balanceValue) {
        // Получаем количество из текста (убираем все кроме цифр и точки)
        const amount = parseFloat(balanceCount.textContent.replace(/[^\d.]/g, ''));
        if (!isNaN(amount) && !isNaN(price)) {
            const usdValue = amount * price;
            const formattedUsdValue = Number(usdValue).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            balanceValue.textContent = `${formattedUsdValue}$`;
        }
    }
}

function updateTotalBalance(balance) {
    const balanceElement = document.querySelector('.balance-amount');
    if (balanceElement) {
        balanceElement.textContent = formatCurrency(balance, '$');
    }
}

function initializeNavigation() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navItems = document.querySelectorAll('.menu-item');

    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPage) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function initializeActionButtons() {
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.currentTarget.querySelector('span, div:last-child').textContent;
            
            switch(action) {
                case 'Пополнить':
                    window.location.href = 'deposit.html?currency=USDT';
                    break;
                case 'Вывести':
                    window.location.href = 'withdraw-method.html?currency=USDT';
                    break;
                case 'Обменять':
                    window.location.href = 'exchange.html';
                    break;
            }
        });
    });
}

function initializeCurrencyHandlers() {
    // Добавляем обработчик клика для валютных счетов
    document.querySelectorAll('.currency-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const currency = item.dataset.currency;
            if (currency) {
                window.location.href = `currency.html?currency=${currency}`;
            }
        });
    });

    // Обновляем курс рубля каждые 30 секунд
    updateRubleRate();
    setInterval(updateRubleRate, 30000);
}

// Обработка изменения темы
tg.onEvent('themeChanged', function() {
    // Removed code here
});

// Функция для обновления балансов валют
function updateCurrencyBalances(balances) {
    console.log('Обновляем балансы валют:', balances);
    
    // Обновляем баланс рубля
    if (balances.RUB) {
        const rubBalance = document.querySelector('.currency-item[data-currency="RUB"] .currency-balance');
        if (rubBalance) {
            rubBalance.textContent = `${formatCurrency(balances.RUB.amount || 0)}₽`;
        }
    }
    
    // Обновляем балансы криптовалют
    Object.keys(balances).forEach(currency => {
        if (currency === 'RUB') return; // Рубль уже обработан выше
        
        const amount = balances[currency].amount || 0;
        const cryptoItem = document.querySelector(`[href*="crypto=${currency}"]`);
        if (!cryptoItem) return;
        
        const balanceCount = cryptoItem.querySelector('.balance-count');
        if (balanceCount) {
            balanceCount.textContent = amount;
        }
        
        // Обновляем значение в USD если есть цена
        const priceElement = cryptoItem.querySelector('.crypto-price');
        const balanceValue = cryptoItem.querySelector('.balance-value');
        
        if (priceElement && balanceValue) {
            const priceText = priceElement.textContent;
            const price = parseFloat(priceText.replace(/[^\d.]/g, ''));
            
            if (!isNaN(price) && !isNaN(amount)) {
                const usdValue = amount * price;
                balanceValue.textContent = `${formatCurrency(usdValue)}$`;
            }
        }
    });
}
