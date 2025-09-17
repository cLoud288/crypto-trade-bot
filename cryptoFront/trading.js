import { apiService } from './services/api.js';

const TRADING_PAIRS = [
    { symbol: 'BTC', name: 'Bitcoin', icon: 'images/bitcoin-btc-logo.png' },
    { symbol: 'ETH', name: 'Ethereum', icon: 'images/ethereum-eth-logo.png' },
    { symbol: 'BNB', name: 'BNB', icon: 'images/bnb-bnb-logo.png' },
    { symbol: 'SOL', name: 'Solana', icon: 'images/solana-sol-logo.png' },
    { symbol: 'TON', name: 'Toncoin', icon: 'images/toncoin-ton-logo.png' },
    { symbol: 'DOGE', name: 'Dogecoin', icon: 'images/dogecoin-doge-logo.png' },
    { symbol: 'ADA', name: 'Cardano', icon: 'images/cardano-ada-logo.png' },
    { symbol: 'TRX', name: 'Tron', icon: 'images/tron-trx-logo.png' },
    { symbol: 'DOT', name: 'Polkadot', icon: 'images/polkadot-new-dot-logo.png' },
    { symbol: 'LINK', name: 'Chainlink', icon: 'images/chainlink-link-logo.png' },
    { symbol: 'LTC', name: 'Litecoin', icon: 'images/litecoin-ltc-logo.png' },
    { symbol: 'UNI', name: 'Uniswap', icon: 'images/uniswap-uni-logo.png' },
    { symbol: 'ETC', name: 'Ethereum Classic', icon: 'images/ethereum-classic-etc-logo.png' },
    { symbol: 'APT', name: 'Aptos', icon: 'images/aptos-apt-logo.png' },
    { symbol: 'FIL', name: 'Filecoin', icon: 'images/filecoin-fil-logo.png' },
    { symbol: 'ATOM', name: 'Cosmos', icon: 'images/cosmos-atom-logo.png' },
    { symbol: 'SUI', name: 'Sui', icon: 'images/sui-sui-logo.png' },
    { symbol: 'OP', name: 'Optimism', icon: 'images/optimism-op-logo.png' },
    { symbol: 'GRT', name: 'The Graph', icon: 'images/the-graph-grt-logo.png' },
    { symbol: 'AAVE', name: 'Aave', icon: 'images/aave-aave-logo.png' },
];

let priceWebSocket = null;

// Загрузка кэшированных цен из localStorage
function loadCachedPrices() {
    const cachedPrices = localStorage.getItem('tradingPrices');
    if (cachedPrices) {
        const prices = JSON.parse(cachedPrices);
        const timestamp = prices._timestamp;
        
        // Используем кэш только если он не старше 5 минут
        if (timestamp && Date.now() - timestamp < 5 * 60 * 1000) {
            delete prices._timestamp;
            Object.entries(prices).forEach(([symbol, data]) => {
                updatePriceElement(symbol, data.price, data.priceChange);
            });
            return true;
        }
    }
    return false;
}

// Сохранение цен в localStorage
function cachePrices(prices) {
    const cacheData = {
        _timestamp: Date.now(),
        ...prices
    };
    localStorage.setItem('tradingPrices', JSON.stringify(cacheData));
}

document.addEventListener('DOMContentLoaded', async () => {
    const tg = window.Telegram.WebApp;
    tg.expand();

    try {
        const tradingList = document.querySelector('.trading-list');
        tradingList.innerHTML = '';
        
        // Создаем элементы для каждой торговой пары
        const trades = await apiService.getOrders('opened');
        console.log(trades);
        const list_of_active_chart_currencies = (trades
                .filter(trade => trade.profit > 0)
                .map(trade => trade.currency.toLowerCase()));
        TRADING_PAIRS.forEach(pair => {
            console.log(pair.symbol.toLowerCase(), list_of_active_chart_currencies);
            const pairElement = createTradingPairElement(
                pair,
                list_of_active_chart_currencies.includes(pair.symbol.toLowerCase()));
            tradingList.appendChild(pairElement);
        });

        // Пытаемся загрузить кэшированные цены
        const hasCachedPrices = loadCachedPrices();

        // Сразу подключаемся к WebSocket для получения актуальных цен
        setupWebSocket();

        // Если нет кэшированных цен, делаем начальную загрузку
        if (!hasCachedPrices) {
            await updateAllPrices();
        }

    } catch (error) {
        console.error('Error initializing trading page:', error);
        tg.showAlert('Ошибка загрузки данных');
    }
});

// Функция для обновления цен всех пар
async function updateAllPrices() {
    try {
        const symbols = TRADING_PAIRS.map(pair => pair.symbol + 'USDT');
        const requests = symbols.map(symbol =>
            fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`)
                .then(res => res.json())
        );

        const data = await Promise.all(requests);
        const prices = {};

        data.forEach(ticker => {
            updatePriceElement(ticker.symbol, ticker.lastPrice, ticker.priceChangePercent);
            prices[ticker.symbol] = {
                price: ticker.lastPrice,
                priceChange: ticker.priceChangePercent
            };
        });

        // Кэшируем полученные цены
        cachePrices(prices);
    } catch (error) {
        console.error('Error updating prices:', error);
    }
}

// Функция для настройки WebSocket
function setupWebSocket() {
    if (priceWebSocket) {
        priceWebSocket.close();
    }

    const symbols = TRADING_PAIRS.map(pair => pair.symbol.toLowerCase() + 'usdt');
    const streams = symbols.map(symbol => `${symbol}@ticker`);
    
    priceWebSocket = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams.join('/')}`);

    priceWebSocket.onmessage = (event) => {
        const { data } = JSON.parse(event.data);
        const symbol = data.s; // Символ пары
        const price = data.c; // Текущая цена
        const priceChange = data.P; // Изменение цены в процентах

        updatePriceElement(symbol, price, priceChange);

        // Обновляем кэш при каждом изменении цены
        const cachedPrices = localStorage.getItem('tradingPrices');
        if (cachedPrices) {
            const prices = JSON.parse(cachedPrices);
            prices[symbol] = {
                price,
                priceChange
            };
            prices._timestamp = Date.now();
            localStorage.setItem('tradingPrices', JSON.stringify(prices));
        }
    };

    priceWebSocket.onerror = (error) => {
        console.error('WebSocket error:', error);
    };

    priceWebSocket.onclose = () => {
        console.log('WebSocket connection closed');
        // Переподключаемся через 5 секунд
        setTimeout(setupWebSocket, 5000);
    };

    // Подписываемся на все пары сразу после подключения
    priceWebSocket.onopen = () => {
        const subscribeMsg = {
            method: 'SUBSCRIBE',
            params: streams,
            id: 1
        };
        priceWebSocket.send(JSON.stringify(subscribeMsg));
    };
}

function createTradingPairElement(pair, add_percent) {
    const { symbol, name, icon } = pair;
    
    const element = document.createElement('a');
    element.href = `trade-pair.html?symbol=${symbol}USDT`;
    element.className = 'trading-item';
    element.setAttribute('data-symbol', symbol + 'USDT');
    
    element.innerHTML = `
        <div class="trading-pair">
            <div class="trading-icon">
                <img src="${icon}" alt="${symbol}">
            </div>
            <div class="trading-info">
                <div class="pair-name">${symbol}/USDT</div>
                <div class="pair-subtitle">${name}</div>
            </div>
        </div>
        <div style="display:flex;max-width: 130px;width:35%;justify-content: space-between;">
            <div style="margin-right: 10px; align-items: center; display: flex;">
                <div>${add_percent ? '+85%' : '0%'}</div>
            </div>
            <div class="trading-price">
                <div class="price-value">0.00</div>
                <div class="price-change">0.00%</div>
            </div>
        </div>
    `;
    
    return element;
}

// Функция для форматирования цены
function formatPrice(price) {
    price = parseFloat(price);
    if (price >= 1000) {
        return price.toFixed(2);
    } else if (price >= 1) {
        return price.toFixed(3);
    } else if (price >= 0.1) {
        return price.toFixed(4);
    } else {
        return price.toFixed(6);
    }
}

// Функция для обновления элемента цены
function updatePriceElement(symbol, price, priceChange) {
    const item = document.querySelector(`[data-symbol="${symbol}"]`);
    if (item) {
        const priceElement = item.querySelector('.price-value');
        const changeElement = item.querySelector('.price-change');

        if (priceElement) {
            priceElement.textContent = formatPrice(price);
        }

        if (changeElement) {
            const changeValue = parseFloat(priceChange);
            changeElement.textContent = `${changeValue >= 0 ? '+' : ''}${changeValue.toFixed(2)}%`;
            changeElement.className = `price-change ${changeValue >= 0 ? 'positive' : 'negative'}`;
        }
    }
}
