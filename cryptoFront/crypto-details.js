import { apiService } from './services/api.js';

let tg = window.Telegram.WebApp;

// Добавим отладочную информацию
console.log('Initializing crypto-details.js');

// Добавим глобальную переменную для хранения кода криптовалюты
let currentCryptoCode;

// Получаем код криптовалюты из URL
const urlParams = new URLSearchParams(window.location.search);
const cryptoCode = urlParams.get('crypto') || 'BTC';
console.log('Crypto code:', cryptoCode);

const cryptoConfig = {
    'BTC': { name: 'Bitcoin', icon: 'bitcoin-btc-logo.png' },
    'ETH': { name: 'Ethereum', icon: 'ethereum-eth-logo.png' },
    'USDT': { name: 'Tether', icon: 'tether-usdt-logo.png' },
    'TON': { name: 'Toncoin', icon: 'toncoin-ton-logo.png' },
    'RUB': { name: 'Рубль', icon: 'ruble-rub-logo.png' },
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

// Функция для обновления транзакций
async function updateTransactions() {
    console.log('Starting updateTransactions for:', currentCryptoCode);
    try {
        // Проверяем, что код валюты корректный
        if (!currentCryptoCode) {
            console.error('No crypto code available');
            return;
        }

        if (currentCryptoCode === 'USDT') {
            console.log('Processing USDT transactions');
            console.log('API Service:', apiService);
            console.log('Making request to getCurrencyTransactions...');
        }

        const transactions = await apiService.getCurrencyTransactions(currentCryptoCode);
        
        if (currentCryptoCode === 'USDT') {
            console.log('USDT Response received:', {
                success: !!transactions,
                transactionsCount: transactions?.length || 0,
                firstTransaction: transactions?.[0],
                rawResponse: transactions
            });
        }

        const transactionsSection = document.querySelector('.transactions-section');
        const noTransactions = document.querySelector('.no-transactions');

        if (!transactions || transactions.length === 0) {
            console.log(`No transactions found for ${currentCryptoCode}`);
            if (noTransactions) {
                noTransactions.style.display = 'flex';
            }
            return;
        }

        if (noTransactions) {
            noTransactions.style.display = 'none';
        }

        // Сортируем транзакции по дате (новые сверху)
        const sortedTransactions = transactions.sort((a, b) => {
            const dateA = new Date(a.created_at || a.date);
            const dateB = new Date(b.created_at || b.date);
            return dateB - dateA;
        });

        // Создаем список транзакций
        const transactionsList = document.createElement('div');
        transactionsList.className = 'transactions-list';

        sortedTransactions.forEach(transaction => {
            const element = createTransactionElement(transaction);
            transactionsList.appendChild(element);
        });

        // Очищаем предыдущие транзакции и добавляем новые
        const oldList = transactionsSection.querySelector('.transactions-list');
        if (oldList) {
            oldList.remove();
        }
        transactionsSection.appendChild(transactionsList);
    } catch (error) {
        console.error('Error loading transactions:', error);
        tg.showAlert('Ошибка загрузки транзакций');
    }
}

function createTransactionElement(transaction) {
    const element = document.createElement('div');
    element.className = 'transaction-item';

    // Переводим тип транзакции на русский
    const type = getTransactionTypeText(transaction.type);
    
    let amount;
    let isPositive = false;
    
    // Специальная обработка для swap транзакций
    if (transaction.type === 'swap') {
        amount = `${transaction.from_currency_quantity} ${transaction.from_currency} → ${transaction.to_currency_quantity} ${transaction.to_currency}`;
    } else {
        isPositive = transaction.type === 'deposit' || transaction.type === 'receive';
        const formattedAmount = new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 8
        }).format(Math.abs(transaction.amount));
        amount = `${isPositive ? '+' : '-'}${formattedAmount} ${transaction.currency}`;
    }
    
    // Обработка даты
    let formattedDate = '';
    if (transaction.timestamp) {
        formattedDate = formatDate(transaction.timestamp);
    } else if (transaction.created_at) {
        formattedDate = formatDate(transaction.created_at);
    } else if (transaction.date) {
        formattedDate = formatDate(transaction.date);
    }

    // Определяем статус
    const status = getStatusText(transaction.status);

    element.innerHTML = `
        <div class="transaction-content">
            <div class="transaction-left">
                <div class="transaction-type">
                    ${type}
                </div>
                <div class="transaction-info">
                    <div class="transaction-status">${status}</div>
                    <div class="transaction-date">${formattedDate || 'Нет даты'}</div>
                </div>
            </div>
            <div class="transaction-right">
                <div class="transaction-amount ${transaction.type === 'swap' ? '' : (isPositive ? 'positive' : 'negative')}">
                    ${amount}
                </div>
                ${getActionButtons(transaction)}
            </div>
        </div>
    `;

    // Обновляем обработчики кнопок
    const confirmBtn = element.querySelector('.confirm-payment');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                confirmBtn.disabled = true;
                await handleConfirmPayment(transaction.id);
                // Не показываем ошибку пользователю, так как статус всё равно обновился
            } finally {
                confirmBtn.disabled = false;
            }
        });
    }

    const cancelBtn = element.querySelector('.cancel-payment');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                cancelBtn.disabled = true;
                await handleCancelPayment(transaction.id);
                // Не показываем ошибку пользователю, так как статус всё равно обновился
            } finally {
                cancelBtn.disabled = false;
            }
        });
    }

    return element;
}

function getActionButtons(transaction) {
    return '';
}

async function handleConfirmPayment(depositId) {
    try {
        console.log(`Подтверждение оплаты для депозита ${depositId}`);
        await apiService.updateDepositStatus(depositId, 'pending');
        
        // Обновляем список транзакций
        await updateTransactions();
        
        // Показываем уведомление об успешном подтверждении
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Успешно',
            message: 'Ваш платеж отмечен как оплаченный и ожидает подтверждения',
            buttons: [{type: 'ok'}]
        });
    } catch (error) {
        console.error('Error in handleConfirmPayment:', error);
        const tg = window.Telegram.WebApp;
        tg.showAlert('Ошибка при подтверждении оплаты. Пожалуйста, попробуйте позже.');
        
        // Всё равно пробуем обновить транзакции
        await updateTransactions();
    }
}

async function handleCancelPayment(depositId) {
    try {
        console.log(`Отмена платежа для депозита ${depositId}`);
        await apiService.updateDepositStatus(depositId, 'cancelled');
        
        // Обновляем список транзакций
        await updateTransactions();
        
        // Показываем уведомление об успешной отмене
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Успешно',
            message: 'Платеж успешно отменен',
            buttons: [{type: 'ok'}]
        });
    } catch (error) {
        console.error('Error in handleCancelPayment:', error);
        const tg = window.Telegram.WebApp;
        tg.showAlert('Ошибка при отмене платежа. Пожалуйста, попробуйте позже.');
        
        // Всё равно пробуем обновить транзакции
        await updateTransactions();
    }
}

function getTransactionTypeText(type) {
    const types = {
        'deposit': 'Пополнение',
        'withdraw': 'Вывод',
        'withdrawal': 'Вывод',
        'swap': 'Обмен',
        'exchange_in': 'Обмен (получено)',
        'exchange_out': 'Обмен (отправлено)',
        'receive': 'Получено',
        'send': 'Отправлено',
        'other': 'Операция'
    };
    return types[type] || type;
}

function getStatusText(status) {
    // Если статус не определен, определяем его по типу транзакции
    if (!status || status === 'undefined') {
        return 'Завершен'; // Для выводов и других операций без статуса считаем их завершенными
    }

    const statuses = {
        'created': 'Создан',
        'pending': 'Ожидает подтверждения',
        'completed': 'Завершен',
        'cancelled': 'Отменен',
        'processing': 'В обработке',
        'failed': 'Ошибка'
    };
    return statuses[status] || 'Завершен';
}

function formatDate(dateString) {
    if (!dateString || dateString === 'undefined') {
        return '';
    }

    // Проверяем, является ли dateString числом (timestamp)
    if (typeof dateString === 'number') {
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
            return date.toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    }

    // Пробуем создать дату из строки
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
        return date.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    return '';
}

// Функция для обновления баланса
async function updateBalance() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const cryptoCode = urlParams.get('crypto')?.toUpperCase();
        
        console.log('Updating balance for:', cryptoCode); // Для отладки
        
        const profile = await apiService.getMyProfile();
        console.log('Profile received:', profile); // Для отладки
        
        if (profile.balances && profile.balances[cryptoCode]) {
            const balance = profile.balances[cryptoCode];
            console.log('Found balance:', balance); // Для отладки
            
            // Обновляем отображение баланса
            const cryptoAmount = document.querySelector('.crypto-amount');
            if (cryptoAmount) {
                cryptoAmount.textContent = balance.amount || '0';
            }
        } else {
            console.log('No balance found for:', cryptoCode);
            // Если баланс не найден, показываем 0
            const cryptoAmount = document.querySelector('.crypto-amount');
            if (cryptoAmount) {
                cryptoAmount.textContent = '0';
            }
        }
    } catch (error) {
        console.error('Error updating balance:', error);
    }
}

// Инициализация с отладочной информацией
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM Content Loaded');
    try {
        // Получаем код криптовалюты из URL и сразу приводим к верхнему регистру
        const urlParams = new URLSearchParams(window.location.search);
        currentCryptoCode = urlParams.get('crypto')?.toUpperCase();

        console.log('Loading details for crypto:', currentCryptoCode); // Для отладки

        // Обновляем заголовок и иконку
        const balanceTitle = document.querySelector('.balance-title');
        if (balanceTitle) {
            // Используем верхний регистр для отображения
            balanceTitle.textContent = `Баланс ${currentCryptoCode}`;
        }

        const cryptoIcon = document.getElementById('cryptoIcon');
        if (cryptoIcon && cryptoConfig[currentCryptoCode]) {
            cryptoIcon.src = `images/${cryptoConfig[currentCryptoCode].icon}`;
            cryptoIcon.alt = currentCryptoCode;
        }

        // Отображаем код криптовалюты в верхнем регистре
        const cryptoCodeElement = document.getElementById('cryptoCode');
        if (cryptoCodeElement) {
            cryptoCodeElement.textContent = currentCryptoCode;
        }

        console.log('Starting initial data load');
        // Загружаем баланс и транзакции
        await updateBalance();
        await updateTransactions();

        // Обновляем каждые 10 секунд
        setInterval(async () => {
            console.log('Running periodic update');
            await updateBalance();
            await updateTransactions();
        }, 10000);

        // Обновляем обработчики для кнопок действий
        document.querySelectorAll('.action-btn').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.querySelector('div:last-child').textContent;
                const urlParams = new URLSearchParams(window.location.search);
                const crypto = urlParams.get('crypto')?.toUpperCase() || 'BTC';
                
                switch(action) {
                    case 'Пополнить':
                        window.location.href = `deposit.html?currency=${crypto}`;
                        break;
                    case 'Вывести':
                        window.location.href = `withdraw-method.html?currency=${crypto}`;
                        break;
                    case 'Обменять':
                        window.location.href = 'exchange.html';
                        break;
                }
            });
        });

    } catch (error) {
        console.error('Initialization error:', error);
    }
});

function handleDeposit(currencyCode) {
    // Редирект на страницу пополнения с передачей кода валюты
    window.location.href = `deposit.html?currency=${currencyCode}`;
}

// Обновляем обработчики для кнопок
document.querySelectorAll('.action-btn').forEach(button => {
    button.addEventListener('click', () => {
        const action = button.querySelector('div:last-child').textContent;
        
        switch(action) {
            case 'Пополнить':
                window.location.href = 'select-deposit-currency.html';
                break;
            case 'Вывести':
                window.location.href = 'select-withdraw-currency.html'; // Изменено
                break;
            case 'Обменять':
                window.location.href = 'exchange.html';
                break;
        }
    });
});
