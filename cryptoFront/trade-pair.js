// Глобальные переменные
import { apiService } from './services/api.js';
import { OrderModal } from './components/order-modal.js';

let chart = null;
let candleSeries = null;
let tg = window.Telegram.WebApp;
let orderModal = null;
let currentTimeframe = null;
let all_price_lines = {}; // order id: link to price line

// Глобальные переменные для обработки ордеров
let activeOrdersPollingInterval = null;
let hasActiveOrders = false;

// Получаем параметры из URL
const urlParams = new URLSearchParams(window.location.search);
const symbol = urlParams.get('symbol') || 'BTCUSDT';
const baseAsset = symbol.replace('USDT', '');

// Функция для обновления информации о паре
async function updatePairInfo() {
    try {
        // Загружаем текущую цену
        const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`);
        const data = await response.json();

        // Очищаем предыдущие значения
        document.getElementById('coinSymbol').textContent = '';
        document.getElementById('coinName').textContent = '';
        document.getElementById('currentPrice').textContent = '';
        document.getElementById('priceChange').textContent = '';

        // Обновляем иконку
        const coinIcon = document.getElementById('coinIcon');
        let iconPath;
        
        switch(baseAsset.toLowerCase()) {
            case 'btc':
                iconPath = 'images/bitcoin-btc-logo.png';
                break;
            case 'eth':
                iconPath = 'images/ethereum-eth-logo.png';
                break;
            case 'bnb':
                iconPath = 'images/bnb-bnb-logo.png';
                break;
            case 'sol':
                iconPath = 'images/solana-sol-logo.png';
                break;
            case 'xrp':
                iconPath = 'images/ripple-xrp-logo.png';
                break;
            case 'ada':
                iconPath = 'images/cardano-ada-logo.png';
                break;
            case 'doge':
                iconPath = 'images/dogecoin-doge-logo.png';
                break;
            case 'trx':
                iconPath = 'images/tron-trx-logo.png';
                break;
            case 'ton':
                iconPath = 'images/toncoin-ton-logo.png';
                break;
            case 'link':
                iconPath = 'images/chainlink-link-logo.png';
                break;
            case 'dot':
                iconPath = 'images/polkadot-new-dot-logo.png';
                break;
            case 'matic':
                iconPath = 'images/polygon-matic-logo.png';
                break;
            case 'uni':
                iconPath = 'images/uniswap-uni-logo.png';
                break;
            case 'atom':
                iconPath = 'images/cosmos-atom-logo.png';
                break;
            case 'ltc':
                iconPath = 'images/litecoin-ltc-logo.png';
                break;
            case 'etc':
                iconPath = 'images/ethereum-classic-etc-logo.png';
                break;
            case 'fil':
                iconPath = 'images/filecoin-fil-logo.png';
                break;
            case 'op':
                iconPath = 'images/optimism-op-logo.png';
                break;
            case 'apt':
                iconPath = 'images/aptos-apt-logo.png';
                break;
            case 'sui':
                iconPath = 'images/sui-sui-logo.png';
                break;
            case 'grt':
                iconPath = 'images/the-graph-grt-logo.png';
                break;
            case 'aave':
                iconPath = 'images/aave-aave-logo.png';
                break;
            case 'usdc':
                iconPath = 'images/usd-coin-usdc-logo.png';
                break;
            default:
                iconPath = 'images/tether-usdt-logo.png';
        }
        
        coinIcon.src = iconPath;
        coinIcon.alt = baseAsset;

        // Обновляем символ и название
        document.getElementById('coinSymbol').textContent = `${baseAsset}/USDT`;
        document.getElementById('coinName').textContent = getCoinName(baseAsset);

        // Обновляем цену
        const price = parseFloat(data.lastPrice);
        const priceChange = parseFloat(data.priceChangePercent);
        
        document.getElementById('currentPrice').textContent = formatPrice(price);
        
        const priceChangeElement = document.getElementById('priceChange');
        priceChangeElement.textContent = `${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}%`;
        priceChangeElement.className = priceChange >= 0 ? 'price-up' : 'price-down';

    } catch (error) {
        console.error('Error updating pair info:', error);
    }
}

// Функция для форматирования цены
function formatPrice(price) {
    if (typeof price !== 'number') {
        return price;
    }
    return price.toFixed(3); // Всегда показываем 8 знаков после запятой
}

// Функция для получения названия монеты
function getCoinName(symbol) {
    const names = {
        'BTC': 'Bitcoin',
        'ETH': 'Ethereum',
        'BNB': 'BNB',
        'SOL': 'Solana',
        'XRP': 'Ripple',
        'ADA': 'Cardano',
        'DOGE': 'Dogecoin',
        'TRX': 'TRON',
        'TON': 'Toncoin',
        'LINK': 'Chainlink',
        'DOT': 'Polkadot',
        'MATIC': 'Polygon',
        'UNI': 'Uniswap',
        'ATOM': 'Cosmos',
        'LTC': 'Litecoin',
        'ETC': 'Ethereum Classic',
        'FIL': 'Filecoin',
        'OP': 'Optimism',
        'APT': 'Aptos',
        'SUI': 'Sui',
        'GRT': 'The Graph',
        'AAVE': 'Aave',
    };
    return names[symbol] || symbol;
}

// Проверка загрузки библиотеки
function waitForLightweightCharts() {
    return new Promise((resolve, reject) => {
        if (window.LightweightCharts) {
            resolve();
        } else {
            let attempts = 0;
            const interval = setInterval(() => {
                if (window.LightweightCharts) {
                    clearInterval(interval);
                    resolve();
                } else if (attempts >= 20) {
                    clearInterval(interval);
                    reject(new Error('LightweightCharts library not loaded'));
                }
                attempts++;
            }, 100);
        }
    });
}

// Загрузка данных свечей
async function loadKlines(timeframe = '1m') {
    try {
        // Получаем лимит свечей в зависимости от таймфрейма
        let limit;
        switch(timeframe) {
            case '1m': limit = 500; break;  // каждые 2 минуты
            case '3m': limit = 200; break;  // каждые 6 минут
            case '5m': limit = 120; break;  // каждые 10 минут
            case '15m': limit = 60; break;  // каждые 30 минут
            case '30m': limit = 30; break;  // каждый час
            case '1h': limit = 30; break;   // каждые 2 часа
            case '4h': limit = 30; break;   // каждые 8 часов
            case '1d': limit = 30; break;   // каждые 2 дня
            default: limit = 500;
        }

        // Сохраняем текущий таймфрейм
        currentTimeframe = timeframe;

        // Получаем свечи
        const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`);
        if (!response.ok) {
            throw new Error(`Binance API error: ${response.status}`);
        }
        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error('No data received from Binance');
        }

        // Преобразуем данные в формат для графика
        const candleData = data.map(d => ({
            time: d[0] / 1000, // UTC timestamp в секундах
            open: parseFloat(d[1]),
            high: parseFloat(d[2]),
            low: parseFloat(d[3]),
            close: parseFloat(d[4])
        }));

        try {
            // Получаем коррекции для этого периода
            const startTime = new Date(data[0][0]);
            const endTime = new Date(data[data.length - 1][0]);
            
            console.log('Requesting corrections for period:', {
                currency: baseAsset.toUpperCase(),
                start_date: startTime,
                end_date: endTime
            });
            
            const corrections = await apiService.getChartCorrections({
                currency: baseAsset.toUpperCase(),
                start_date: startTime,
                end_date: endTime
            });

            console.log('Received corrections:', corrections);
            if (Array.isArray(corrections) && corrections.length > 0) {
                console.log('First correction:', {
                    time: new Date(corrections[0].time).toISOString(),
                    price: corrections[0].price
                });
                console.log('First candle:', {
                    time: new Date(candleData[0].time * 1000).toISOString(),
                    open: candleData[0].open,
                    high: candleData[0].high,
                    low: candleData[0].low,
                    close: candleData[0].close
                });
            }
            console.log('Initial candleData:', candleData.slice(0, 5), '... and', candleData.length - 5, 'more');

            if (Array.isArray(corrections) && corrections.length > 0) {
                let hasChanges = false;
                
                // Применяем коррекции к свечам
                corrections.forEach(correction => {
                    const correctionTime = new Date(correction.time).getTime();
                    console.log('\nProcessing correction:', {
                        time: new Date(correctionTime).toISOString(),
                        price: correction.price
                    });
                    
                    // Ищем свечу для этой коррекции
                    let foundCandle = null;
                    let candleStartTime = null;
                    let candleEndTime = null;

                    for (let candle of candleData) {
                        candleStartTime = candle.time * 1000;  // Переводим время свечи из секунд в миллисекунды
                        candleEndTime = candleStartTime + getTimeframeMilliseconds(timeframe);

                        console.log('Checking candle:', {
                            startTime: new Date(candleStartTime).toISOString(),
                            endTime: new Date(candleEndTime).toISOString(),
                            match: correctionTime >= candleStartTime && correctionTime < candleEndTime
                        });

                        if (correctionTime >= candleStartTime && correctionTime < candleEndTime) {
                            foundCandle = candle;
                            break;
                        }
                    }

                    if (foundCandle) {
                        console.log('Found matching candle:', {
                            startTime: new Date(candleStartTime).toISOString(),
                            endTime: new Date(candleEndTime).toISOString(),
                            currentPrice: {
                                open: foundCandle.open,
                                high: foundCandle.high,
                                low: foundCandle.low,
                                close: foundCandle.close
                            }
                        });

                        // Обновляем high/low если коррекция выходит за их пределы
                        if (correction.price > foundCandle.high) {
                            console.log(`Updating high: ${foundCandle.high} -> ${correction.price}`);
                            foundCandle.high = correction.price;
                            hasChanges = true;
                        }
                        if (correction.price < foundCandle.low) {
                            console.log(`Updating low: ${foundCandle.low} -> ${correction.price}`);
                            foundCandle.low = correction.price;
                            hasChanges = true;
                        }
                        
                        // Всегда обновляем цену закрытия на цену коррекции
                        console.log(`Updating close: ${foundCandle.close} -> ${correction.price}`);
                        foundCandle.close = correction.price;
                        hasChanges = true;
                        
                        // Если это первая цена в свече, обновляем и цену открытия
                        if (correctionTime === candleStartTime) {
                            console.log(`Updating open: ${foundCandle.open} -> ${correction.price}`);
                            foundCandle.open = correction.price;
                            hasChanges = true;
                        }

                        console.log('Candle after update:', {
                            time: new Date(foundCandle.time * 1000).toISOString(),
                            open: foundCandle.open,
                            high: foundCandle.high,
                            low: foundCandle.low,
                            close: foundCandle.close
                        });
                    } else {
                        console.log('No matching candle found in timeframe', timeframe);
                        console.log('Available candle times:', candleData.slice(0, 3).map(c => 
                            new Date(c.time * 1000).toISOString()
                        ));
                    }
                });

                if (hasChanges) {
                    console.log('\nUpdating chart with modified data');
                    console.log('Sample of updated candleData:', candleData.slice(0, 5));
                    
                    // Обновляем данные на графике и подгоняем масштаб
                    if (candleSeries) {
                        candleSeries.setData(candleData);
                        chart.timeScale().fitContent();
                        console.log('Chart data updated and fitted');
                    } else {
                        console.warn('candleSeries not initialized');
                    }
                }
            } else {
                console.log('No corrections to apply');
            }
        } catch (correctionError) {
            console.warn('Failed to load corrections:', correctionError);
            // Продолжаем работу даже если не удалось загрузить коррекции
        }

        // Обновляем график с учетом коррекций
        if (candleSeries) {
            candleSeries.setData(candleData);
        }

        // Подгоняем масштаб
        chart.timeScale().fitContent();

        // Приближаем график, показывая только последние N свечей
        const visibleBars = 50; // Количество видимых свечей
        chart.timeScale().setVisibleLogicalRange({
            from: candleData.length - visibleBars,
            to: candleData.length - 1
        });

        // Подписываемся на WebSocket для реального времени
        setupWebSocket(timeframe);

        return true;
    } catch (error) {
        console.error('Failed to load klines:', error);
        tg.showAlert(`Ошибка загрузки данных: ${error.message}`);
        return false;
    }
}

// Вспомогательная функция для получения длительности таймфрейма в миллисекундах
function getTimeframeMilliseconds(timeframe) {
    const number = parseInt(timeframe);
    const unit = timeframe.slice(-1);
    
    switch(unit) {
        case 'm': return number * 60 * 1000;
        case 'h': return number * 60 * 60 * 1000;
        case 'd': return number * 24 * 60 * 60 * 1000;
        default: return 60 * 1000; // default to 1m
    }
}

// Настройка WebSocket
function setupWebSocket(timeframe) {
    // Закрываем предыдущее соединение, если оно есть
    if (window.priceWebSocket) {
        window.priceWebSocket.close();
    }

    // Создаем новое соединение
    window.priceWebSocket = new WebSocket(
        `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${timeframe}`
    );

    window.priceWebSocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const candle = data.k;

        if (candleSeries) {
            candleSeries.update({
                time: candle.t / 1000, // UTC timestamp в секундах
                open: parseFloat(candle.o),
                high: parseFloat(candle.h),
                low: parseFloat(candle.l),
                close: parseFloat(candle.c)
            });
        }

        // Обновляем информацию о паре
        updatePairInfo();
    };

    window.priceWebSocket.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

// Инициализация кнопок таймфрейма
function initTimeframeButtons() {
    const buttons = document.querySelectorAll('.tf-button');
    
    buttons.forEach(button => {
        button.addEventListener('click', async () => {
            // Убираем активный класс со всех кнопок
            buttons.forEach(b => b.classList.remove('active'));
            
            // Добавляем активный класс на нажатую кнопку
            button.classList.add('active');
            
            // Загружаем данные для выбранного таймфрейма
            await loadKlines(button.dataset.tf);
        });
    });
}

// Инициализация графика
async function initChart() {
    try {
        console.log('Starting chart initialization...');
        
        // Ждем загрузки библиотеки
        await waitForLightweightCharts();
        console.log('LightweightCharts library loaded');

        // Получаем элемент графика
        const chartElement = document.getElementById('chart');
        console.log('Chart element:', chartElement);
        
        if (!chartElement) {
            throw new Error('Chart element not found');
        }

        // Очищаем контейнер
        chartElement.innerHTML = '';

        // Получаем размеры контейнера
        const containerWidth = chartElement.clientWidth || 400;
        const containerHeight = chartElement.clientHeight || 300;

        // Определяем тему Telegram
        const isDarkTheme = window.Telegram?.WebApp?.colorScheme === 'dark';

        // Создаем график с обновленными настройками
        chart = LightweightCharts.createChart(chartElement, {
            width: containerWidth,
            height: containerHeight,
            // layout: {
            //     backgroundColor: '#131722',
            //     textColor: '#d1d4dc',
            // },
            // grid: {
            //     vertLines: {
            //         color: 'rgba(42, 46, 57, 0)',
            //     },
            //     horzLines: {
            //         color: 'rgba(42, 46, 57, 0)',
            //     },
            // },
            crosshair: {
                mode: LightweightCharts.CrosshairMode.Normal,
            },
            rightPriceScale: {
                borderColor: 'rgba(197, 203, 206, 0.8)',
                visible: true,
                borderVisible: false,
                scaleMargins: {
                    top: 0.1,
                    bottom: 0.1,
                },
            },
            timeScale: {
                borderColor: 'rgba(197, 203, 206, 0.8)',
                timeVisible: true,
                secondsVisible: false,
                borderVisible: false,
            },
            priceFormat: {
                type: 'price',
                precision: 2, // Увеличиваем точность до 3 знаков
                minMove: 0.00000001, // Устанавливаем минимальное изменение цены
            },
        });
        if (isDarkTheme) {
            
            chart.applyOptions({
                layout: { background: { type: 'solid', color: '#1E1E1E' }, textColor: '#D9D9D9' },
                grid: { vertLines: { color: '#2B2B43' }, horzLines: { color: '#2B2B43' } },
            });
        } else {
            chart.applyOptions({
                layout: { background: { type: 'solid', color: '#FFFFFF' }, textColor: '#191919' },
                grid: { vertLines: { color: '#F0F3FA' }, horzLines: { color: '#F0F3FA' } },
            });
        }

        // Создаем серию для свечей с обновленными настройками
        candleSeries = chart.addCandlestickSeries({
            upColor: '#26a69a',
            downColor: '#ef5350',
            borderVisible: false,
            wickUpColor: '#26a69a',
            wickDownColor: '#ef5350',
            priceFormat: {
                type: 'price',
                precision: 2,
                minMove: 0.00000001,
            },
        });

        // Настраиваем обработчик подсказки
        chart.subscribeCrosshairMove(param => {
            if (!param.time) return;

            // Получаем время в миллисекундах
            const timestamp = param.time * 1000;
            const date = new Date(timestamp);

            // Форматируем время в московском часовом поясе (UTC+3)
            const hours = (date.getUTCHours() + 3).toString().padStart(2, '0');
            const minutes = date.getUTCMinutes().toString().padStart(2, '0');
            const seconds = date.getUTCSeconds().toString().padStart(2, '0');
            const moscowTime = `${hours}:${minutes}:${seconds}`;

            // Пробуем найти элемент с временем напрямую
            const timeElements = Array.from(document.querySelectorAll('*')).filter(el => 
                el.textContent.match(/^\d{2}:\d{2}(:\d{2})?$/)
            );

            if (timeElements.length > 0) {
                console.log('Found time elements:', timeElements);
                timeElements.forEach(el => {
                    el.textContent = moscowTime;
                });
            }

            // Ищем tooltip (пробуем разные селекторы)
            const tooltipEl = document.querySelector('.tv-lightweight-charts-tooltip') || 
                            document.querySelector('[class*="tooltip"]') ||
                            document.querySelector('.lightweight-charts-tooltip');

            if (tooltipEl) {
                console.log('Tooltip found:', tooltipEl);
                console.log('Tooltip content:', tooltipEl.innerHTML);

                // Ищем все div внутри tooltip
                const allDivs = tooltipEl.getElementsByTagName('div');
                console.log('Found divs:', allDivs.length);

                Array.from(allDivs).forEach(div => {
                    console.log('Checking div:', div.textContent);
                    // Проверяем на формат времени (XX:XX или XX:XX:XX)
                    if (div.textContent.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
                        console.log('Found time div:', div.textContent);
                        div.classList.add('time');
                        div.textContent = moscowTime;
                        console.log('Updated to:', moscowTime);
                    }
                });
            } else {
                // Если не нашли tooltip, пробуем найти его через MutationObserver
                const observer = new MutationObserver((mutations, obs) => {
                    const tooltip = document.querySelector('.tv-lightweight-charts-tooltip') || 
                                  document.querySelector('[class*="tooltip"]') ||
                                  document.querySelector('.lightweight-charts-tooltip');
                    
                    if (tooltip) {
                        obs.disconnect();
                        const timeDiv = Array.from(tooltip.getElementsByTagName('div'))
                            .find(div => div.textContent.match(/^\d{2}:\d{2}(:\d{2})?$/));
                        
                        if (timeDiv) {
                            timeDiv.classList.add('time');
                            timeDiv.textContent = moscowTime;
                        }
                    }
                });

                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            }
        });

        // Настраиваем отображение времени в подсказке
        chart.subscribeCrosshairMove((param) => {
            if (!param.time || !param.seriesData) return;

            const date = new Date(param.time * 1000);
            const formattedTime = new Intl.DateTimeFormat('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
                timeZone: 'Europe/Moscow'
            }).format(date);

            // Обновляем время в подсказке
            const tooltipEl = document.querySelector('.tv-lightweight-charts-tooltip') || 
                            document.querySelector('[class*="tooltip"]') ||
                            document.querySelector('.lightweight-charts-tooltip');
                    
            if (tooltipEl) {
                const timeEl = tooltipEl.querySelector('.time');
                if (timeEl) {
                    timeEl.textContent = formattedTime;
                }
            }
        });

        // Добавляем обработчик изменения размера окна
        window.addEventListener('resize', () => {
            const newWidth = chartElement.clientWidth;
            const newHeight = chartElement.clientHeight;
            chart.resize(newWidth, newHeight);
            chart.timeScale().fitContent();
        });

        // Инициализируем кнопки таймфрейма
        initTimeframeButtons();

        // Добавляем обработчики для кнопок фильтра
        document.querySelectorAll('.filter-btn').forEach(button => {
            button.addEventListener('click', async () => {
                // Убираем активный класс у всех кнопок
                document.querySelectorAll('.filter-btn').forEach(btn => {
                    btn.classList.remove('active');
                });
                // Добавляем активный класс текущей кнопке
                button.classList.add('active');
                // Загружаем сделки с выбранным фильтром
                await loadTrades(button.dataset.status);
            });
        });

        // Добавляем обработчик для кнопки обновления
        document.querySelector('.refresh-btn').addEventListener('click', refreshTrades);

        // Загружаем начальные данные
        await loadKlines('1m');

        // Обновляем информацию о паре
        await updatePairInfo();

        // Запускаем периодическое обновление информации
        setInterval(updatePairInfo, 5000);

        console.log('Chart initialization completed successfully');
        return true;
    } catch (error) {
        console.error('Chart initialization error:', error);
        tg.showAlert('Ошибка инициализации графика: ' + error.message);
        return false;
    }
}

// Функция для форматирования оставшегося времени
function formatTimeLeft(openedAt, duration) {
    const now = new Date().getTime();
    const openTime = new Date(openedAt).getTime();
    const endTime = openTime + (duration * 1000);
    const timeLeft = endTime - now;

    if (timeLeft <= 0) return 'Завершается...';

    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Функция для обновления таймеров
function updateTimers() {
    const timerElements = document.querySelectorAll('.trade-timer');
    timerElements.forEach(timer => {
        const openedAt = timer.dataset.openedAt;
        const duration = parseInt(timer.dataset.duration);
        timer.textContent = formatTimeLeft(openedAt, duration);
    });
}

// Функция для форматирования прибыли/убытка
function formatProfit(profit) {
    const value = parseFloat(profit);
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
}

// Функция для создания элемента сделки
function createTradeElement(trade) {
    const tradeEl = document.createElement('div');
    tradeEl.className = 'trade-item';
    tradeEl.dataset.id = trade.id;
    
    // Добавляем обработчик клика для отображения подробной информации
    tradeEl.addEventListener('click', () => {
        showTradeDetails(trade);
    });
    let priceLine;
    if (!trade.is_closed){
        priceLine = candleSeries.createPriceLine({
            price: trade.opening_price,
            color: trade.trade.toLowerCase() === 'long' ? '#26A69A' : '#EF5350',
            title: trade.trade.toLowerCase() + ' EP',
            lineStyle: 0
        });
        all_price_lines[trade.id] = priceLine;
    }

    // Вычисляем оставшееся время и статус сделки
    const openedAt = new Date(trade.opened_at);
    const duration = trade.duration;
    const expiresAt = new Date(openedAt.getTime() + duration * 1000);
    const now = new Date();
    const isExpired = now >= expiresAt;
    // Форматируем время открытия (только часы и минуты)
    const hours = openedAt.getHours().toString().padStart(2, '0');
    const minutes = openedAt.getMinutes().toString().padStart(2, '0');
    const openTime = `${hours}:${minutes}`;
    
    // Определяем класс для типа сделки (buy/sell)
    const tradeTypeClass = trade.trade.toLowerCase() === 'long' ? 'buy' : 'sell';
    trade.profit = Math.max(trade.profit, 0)
    const profitClass = trade.profit > 0 ? 'positive' : 'negative';
    
    // Формируем HTML для элемента сделки
    tradeEl.innerHTML = `
        <div class="trade-left">
            <div class="trade-amount">${trade.amount} USDT</div>
            <div class="trade-type ${tradeTypeClass}">
                ${tradeTypeClass === 'buy' ? 'Buy' : 'Sell'}
            </div>
        </div>
        <div class="trade-right">
            <div class="profit ${profitClass}">
                ${trade.profit > 0 ? '+' : ''}${trade.profit} USDT
            </div>
            <div class="trade-time">
                ${!trade.is_closed && !isExpired ? '<span class="active-indicator"></span>' : ''}
                ${openTime}
            </div>
        </div>
    `;

    // Если сделка активна, добавляем таймер для удаления синей точки
    if (!trade.is_closed && !isExpired) {
        const timeLeft = expiresAt - now;
        setTimeout(() => {
            const indicator = tradeEl.querySelector('.active-indicator');
            if (indicator) {
                indicator.remove();
            };
            if (trade.id in all_price_lines && priceLine){
                candleSeries.removePriceLine(priceLine);
                delete all_price_lines[trade.id];
            }
        }, timeLeft);
    }

    return tradeEl;
}

// Функция для отображения подробной информации о сделке
function showTradeDetails(trade) {
    console.log('Показываем детали сделки:', trade);
    
    // Создаем модальное окно деталей
    const detailsModal = document.createElement('div');
    detailsModal.className = 'trade-details-modal';
    
    // Определяем тип сделки
    const tradeTypeClass = trade.trade.toLowerCase() === 'long' ? 'buy' : 'sell';
    const tradeTypeText = tradeTypeClass === 'buy' ? 'Buy' : 'Sell';
    
    // Форматируем даты
    const openedAt = new Date(trade.opened_at);
    const openDateStr = openedAt.toLocaleDateString('ru-RU');
    const openTimeStr = openedAt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    
    let closedDateStr = '-';
    let closedTimeStr = '-';
    
    if (trade.is_closed && trade.closed_at) {
        const closedAt = new Date(trade.closed_at);
        closedDateStr = closedAt.toLocaleDateString('ru-RU');
        closedTimeStr = closedAt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Добавляем содержимое
    detailsModal.innerHTML = `
        <div class="trade-details-overlay"></div>
        <div class="trade-details-content">
            <div class="trade-details-header">
                <h2>Детали сделки</h2>
                <button class="close-details-btn">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
        </div>
            <div class="trade-details-body">
                <div class="trade-detail-row">
                    <span class="detail-label">ID:</span>
                    <span class="detail-value">${trade.id}</span>
                </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Монета:</span>
                    <span class="detail-value">${trade.currency}</span>
                </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Тип:</span>
                    <span class="detail-value trade-type ${tradeTypeClass}">${tradeTypeText}</span>
                </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Сумма:</span>
                    <span class="detail-value">${trade.amount} USDT</span>
                </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Цена открытия:</span>
                    <span class="detail-value">${formatPrice(trade.opening_price)}</span>
                </div>
                ${trade.is_closed && trade.closing_price ? `
                <div class="trade-detail-row">
                    <span class="detail-label">Цена закрытия:</span>
                    <span class="detail-value">${formatPrice(trade.closing_price)}</span>
                </div>` : ''}
                <div class="trade-detail-row">
                    <span class="detail-label">Прибыль:</span>
                    <span class="detail-value profit ${trade.profit >= 0 ? 'positive' : 'negative'}">
                        ${trade.profit >= 0 ? '+' : ''}${trade.profit} USDT
                    </span>
                    </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Длительность:</span>
                    <span class="detail-value">${Math.floor(trade.duration / 60)} мин</span>
            </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Открыт:</span>
                    <span class="detail-value">${openDateStr} ${openTimeStr}</span>
        </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Закрыт:</span>
                    <span class="detail-value">${trade.is_closed ? `${closedDateStr} ${closedTimeStr}` : 'Активен'}</span>
                </div>
                <div class="trade-detail-row">
                    <span class="detail-label">Статус:</span>
                    <span class="detail-value ${trade.is_closed ? 'closed' : 'active'}">
                        ${trade.is_closed ? 'Закрыт' : 'Активен'}
                    </span>
                </div>
            </div>
        </div>
    `;

    // Добавляем модальное окно в DOM
    document.body.appendChild(detailsModal);

    // Добавляем класс для анимации появления
        setTimeout(() => {
        detailsModal.classList.add('visible');
    }, 10);
    
    // Добавляем обработчик для закрытия
    const closeBtn = detailsModal.querySelector('.close-details-btn');
    const overlay = detailsModal.querySelector('.trade-details-overlay');
    
    function closeModal() {
        detailsModal.classList.remove('visible');
            setTimeout(() => {
            detailsModal.remove();
        }, 300);
    }
    
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);
}

// Функция для обновления списка сделок
async function refreshTrades() {
    const refreshBtn = document.querySelector('.refresh-btn');
    refreshBtn.classList.add('rotating');
    Object.values(all_price_lines).forEach(priceLine => candleSeries.removePriceLine(priceLine));
    all_price_lines = {};
    try {
        const activeFilter = document.querySelector('.filter-btn.active');
        const status = activeFilter?.dataset.status || 'opened';
        await loadTrades(status);
    } finally {
        // Убираем анимацию через 500мс для плавности
        setTimeout(() => {
            refreshBtn.classList.remove('rotating');
        }, 500);
    }    
}

// Функция для загрузки сделок
async function loadTrades(status = 'opened') {
    try {
        const tradesList = document.querySelector('.active-trades-list');
        const trades = await apiService.getOrders(status);
        
        // Фильтруем сделки только для текущей пары
        const currentTrades = trades.filter(trade => trade.currency === baseAsset);
        
        // Очищаем список
        tradesList.innerHTML = '';
        
        if (currentTrades.length === 0) {
            tradesList.innerHTML = `
                <div class="no-trades">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span>Нет сделок</span>
                </div>
            `;
            
            // Если мы загружали открытые ордера и их нет, останавливаем опрос
            if (status === 'opened') {
                stopActiveOrdersPolling();
            }
            
            return;
        }
        
        // Сортируем сделки: сначала активные, потом по времени создания
        currentTrades.sort((a, b) => {
            if (a.is_closed !== b.is_closed) {
                return a.is_closed ? 1 : -1;
            }
            return new Date(b.opened_at) - new Date(a.opened_at);
        });
        
        // Добавляем сделки в список
        currentTrades.forEach(trade => {
            try {
            tradesList.appendChild(createTradeElement(trade));
            } catch(e) {
                console.error("Ошибка при создании элемента сделки:", e);
            }
        });
        
        // Если мы загружали открытые ордера и они есть, запускаем опрос
        if (status === 'opened' && currentTrades.some(trade => !trade.is_closed)) {
            if (!activeOrdersPollingInterval) {
                startActiveOrdersPolling();
            }
        }
    } catch (error) {
        console.error('Error loading trades:', error);
        const tradesList = document.querySelector('.active-trades-list');
        tradesList.innerHTML = `
            <div class="error-message">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>Ошибка при загрузке сделок</span>
            </div>
        `;
    }
}

// Функция для периодического обновления активных ордеров
function startActiveOrdersPolling() {
    if (activeOrdersPollingInterval) {
        clearInterval(activeOrdersPollingInterval);
    }

    console.log('Запуск периодического обновления активных ордеров');
    hasActiveOrders = true;
    
    // Сразу загружаем открытые ордера
    //loadTrades('opened');
    
    // Устанавливаем интервал в 2 секунды
    activeOrdersPollingInterval = setInterval(async () => {
        try {
            // Получаем только открытые ордера
            const trades = await apiService.getOrders('opened');
            
            // Фильтруем по текущей монете
            const currentTrades = trades.filter(trade => trade.currency === baseAsset);
            
            // Если нет активных ордеров, останавливаем опрос
            if (currentTrades.length === 0) {
                console.log('Нет активных ордеров, останавливаем опрос');
                stopActiveOrdersPolling();
                return;
            }
            
            // Обновляем информацию об ордерах в списке
            updateTradesList(currentTrades);
            
        } catch (error) {
            console.error('Ошибка при обновлении активных ордеров:', error);
        }
    }, 2000);
}

// Функция для остановки опроса активных ордеров
function stopActiveOrdersPolling() {
    console.log('Остановка периодического обновления ордеров');
    hasActiveOrders = false;
    
    if (activeOrdersPollingInterval) {
        clearInterval(activeOrdersPollingInterval);
        activeOrdersPollingInterval = null;
    }
}

// Функция для обновления списка ордеров без полной перезагрузки
function updateTradesList(trades) {
    const tradesList = document.querySelector('.active-trades-list');
    if (!tradesList) return;
    
    // Обновляем только существующие элементы
    trades.forEach(trade => {
        // Ищем элемент с таким же ID
        const existingTradeEl = document.querySelector(`.trade-item[data-id="${trade.id}"]`);
        if (existingTradeEl) {
            const profitEl = existingTradeEl.querySelector('.profit');
             if (profitEl) {
                 const profitClass = trade.profit >= 0 ? 'positive' : 'negative';
                 profitEl.className = `profit ${profitClass}`;
                 profitEl.innerHTML = `${trade.profit > 0 ? '+' : ''}${Math.max(trade.profit, 0)} USDT`;
             }
        } else {
            console.log('add element');
            tradesList.appendChild(createTradeElement(trade));
        }
    });
    
}

// Добавляем стили для модального окна деталей
let modalStyle = document.createElement('style');
modalStyle.textContent = `
    .trade-details-modal {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        height: 80%;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        transform: translateY(100%);
        transition: transform 0.3s ease-out;
    }
    
    .trade-details-modal.visible {
        transform: translateY(0);
    }
    
    .trade-details-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: rgba(0, 0, 0, 0.5);
        z-index: -1;
        opacity: 0;
        transition: opacity 0.3s ease;
    }
    
    .trade-details-modal.visible .trade-details-overlay {
        opacity: 1;
    }
    
    .trade-details-content {
        background-color: var(--tg-theme-bg-color, #1c1c1e);
        border-top-left-radius: 16px;
        border-top-right-radius: 16px;
        padding: 16px;
        height: 100%;
        overflow-y: auto;
        box-shadow: 0 -4px 10px rgba(0, 0, 0, 0.1);
    }
    
    .trade-details-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--tg-theme-hint-color, #8e8e93);
    }
    
    .trade-details-header h2 {
        font-size: 18px;
        font-weight: 600;
        margin: 0;
    }
    
    .close-details-btn {
        background: none;
        border: none;
        color: var(--tg-theme-button-color, #007aff);
        padding: 5px;
        cursor: pointer;
    }
    
    .trade-details-body {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    
    .trade-detail-row {
        display: flex;
        justify-content: space-between;
        padding: 4px 0;
    }
    
    .detail-label {
        color: var(--tg-theme-hint-color, #8e8e93);
        font-size: 14px;
    }
    
    .detail-value {
        font-size: 14px;
        font-weight: 500;
    }
    
    .detail-value.active {
        color: #3498db;
    }
    .profit.positive {
        color:rgb(26, 139, 11);
    }
    .profit.negative {
        color:rgb(233, 8, 8);
    }

    
    .detail-value.closed {
        color: var(--tg-theme-hint-color, #8e8e93);
    }
`;
document.head.appendChild(modalStyle);

// Функция для создания ордера
async function createOrder(orderData) {
    try {
        const { amount, duration, type } = orderData;
        
        // Создаем параметры ордера в соответствии с бэкенд схемой OrderIn
        const orderParams = {
            currency: baseAsset.toUpperCase(),  // Используем текущую криптовалюту
            amount: parseFloat(amount),         // Преобразуем в число
            trade: type === 'buy' ? 'long' : 'short',  // Маппинг buy->long, sell->short
            duration: parseInt(duration) * 60   // Переводим минуты в секунды
        };

        console.log('Creating order with params:', orderParams);
        const response = await apiService.createOrder(orderParams);
        
        if (response.id) {
            // После успешного создания ордера запускаем опрос активных ордеров
            startActiveOrdersPolling();
            return true;
        }
    } catch (error) {
        console.error('Error creating order:', error);
        let errorMessage = 'Не удалось создать ордер. Попробуйте позже.';
        let errorTitle = 'Ошибка';
        
        // Обрабатываем известные ошибки
        if (error.response) {
            switch (error.response.status) {
                case 400:
                    if (error.response.data?.detail === 'not enough rub') {
                        errorTitle = 'Недостаточно средств';
                        errorMessage = `На вашем балансе недостаточно средств для открытия позиции на ${amount} ₽.

Пополните баланс и попробуйте снова.`;
                    } else if (error.response.data?.detail) {
                        errorMessage = error.response.data.detail;
                    }
                    break;
                case 403:
                    errorTitle = 'Нет доступа';
                    errorMessage = 'У вас нет доступа к созданию ордеров. Обратитесь к администратору.';
                    break;
                case 429:
                    errorTitle = 'Превышен лимит';
                    errorMessage = 'Слишком много запросов. Подождите немного и попробуйте снова.';
                    break;
            }
        }
        
        tg.showPopup({
            title: errorTitle,
            message: errorMessage,
            buttons: [{ type: 'ok' }]
        });
        return false;
    }
}

// Инициализация при загрузке страницы
window.addEventListener('load', async () => {
    console.log('Page loaded');
    // Инициализируем модальное окно
    orderModal = new OrderModal();
    
    // Добавляем обработчики для кнопок Buy и Sell
    document.querySelector('.buy-btn').addEventListener('click', async () => {
        try {
            const orderData = await orderModal.show('buy');
            const success = await createOrder(orderData);
            if (success) {
                await refreshTrades();
            }
        } catch (error) {
            console.error('Order cancelled or invalid input');
        }
    });
    
    document.querySelector('.sell-btn').addEventListener('click', async () => {
        try {
            const orderData = await orderModal.show('sell');
            const success = await createOrder(orderData);
            if (success) {
                await refreshTrades();
            }
        } catch (error) {
            console.error('Order cancelled or invalid input');
        }
    });

    // Добавляем обработчики для фильтров
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!btn.classList.contains('active')) {
                document.querySelector('.filter-btn.active').classList.remove('active');
                btn.classList.add('active');
                await loadTrades(btn.dataset.status);
            }
        });
    });

    // Добавляем обработчик для кнопки обновления
    document.querySelector('.refresh-btn').addEventListener('click', refreshTrades);
    try{
    // Загружаем активные сделки
    await loadTrades('opened');
    } catch(e) {alert(e);};

    // Запускаем обновление таймеров каждую секунду
    setInterval(updateTimers, 1000);

    // Сразу обновляем информацию о паре
    await updatePairInfo();
    
    // Инициализируем график с небольшой задержкой
    setTimeout(async () => {
        try {
            await initChart();
        } catch (error) {
            console.error('Main initialization error:', error);
        }
    }, 1000);
});
