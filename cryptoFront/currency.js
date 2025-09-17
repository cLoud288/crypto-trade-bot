import { apiService } from './services/api.js';

// Добавим глобальную переменную для хранения кода валюты
let currentCurrencyCode;

document.addEventListener('DOMContentLoaded', async () => {
    const tg = window.Telegram.WebApp;
    tg.expand();
    tg.ready();

    // Получаем код валюты из URL параметров
    const urlParams = new URLSearchParams(window.location.search);
    currentCurrencyCode = urlParams.get('currency') || 'RUB';
    
    // Устанавливаем код валюты в заголовок
    document.getElementById('currencyCode').textContent = currentCurrencyCode;

    try {
        // Загружаем баланс
        await updateBalance();

        // Загружаем историю транзакций
        const transactions = await apiService.getCurrencyTransactions(currentCurrencyCode);
        updateTransactions(transactions);

        // Обновляем каждые 10 секунд
        setInterval(async () => {
            await updateBalance();
            const transactions = await apiService.getCurrencyTransactions(currentCurrencyCode);
            updateTransactions(transactions);
        }, 10000);

        // Обработчики кнопок действий
        document.querySelectorAll('.action-btn').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.querySelector('div:last-child').textContent;
                
                switch(action) {
                    case 'Пополнить':
                        window.location.href = `deposit.html?currency=${currentCurrencyCode}`;
                        break;
                    case 'Вывести':
                        window.location.href = `withdraw-method.html?currency=${currentCurrencyCode}`;
                        break;
                    case 'Обменять':
                        window.location.href = 'exchange.html';
                        break;
                }
            });
        });

    } catch (error) {
        console.error('Error loading currency details:', error);
        tg.showAlert('Ошибка загрузки данных');
    }
});

async function updateBalance() {
    try {
        // Получаем профиль пользователя
        const profile = await apiService.getMyProfile();
        
        // Находим баланс нужной валюты
        if (profile.balances && profile.balances[currentCurrencyCode]) {
            const balance = profile.balances[currentCurrencyCode];
            
            // Обновляем отображение баланса
            const balanceElement = document.querySelector('.crypto-amount');
            if (balanceElement) {
                const formattedBalance = new Intl.NumberFormat('ru-RU', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }).format(balance.amount || 0);
                
                balanceElement.textContent = formattedBalance;
            }
        }
    } catch (error) {
        console.error('Error updating balance:', error);
    }
}

function updateTransactions(transactions) {
    const transactionsContainer = document.querySelector('.transactions-section');
    const noTransactionsElement = document.querySelector('.no-transactions');

    if (!transactions || transactions.length === 0) {
        if (noTransactionsElement) {
            noTransactionsElement.style.display = 'flex';
        }
        return;
    }

    if (noTransactionsElement) {
        noTransactionsElement.style.display = 'none';
    }

    // Сортируем транзакции по дате (новые сверху)
    const sortedTransactions = transactions.sort((a, b) => {
        const dateA = new Date(a.created_at || a.date);
        const dateB = new Date(b.created_at || b.date);
        return dateB - dateA; // Сортировка по убыванию (новые сверху)
    });

    // Создаем и добавляем элементы транзакций
    const transactionsList = document.createElement('div');
    transactionsList.className = 'transactions-list';

    sortedTransactions.forEach(transaction => {
        const transactionElement = createTransactionElement(transaction);
        transactionsList.appendChild(transactionElement);
    });

    // Очищаем предыдущие транзакции и добавляем новые
    const oldList = transactionsContainer.querySelector('.transactions-list');
    if (oldList) {
        oldList.remove();
    }
    transactionsContainer.appendChild(transactionsList);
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
    } else if (transaction.type === 'other' || transaction.is_bonus) {
        isPositive = transaction.amount > 0;
        const formattedAmount = new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 8
        }).format(Math.abs(transaction.amount));
        amount = `${isPositive ? '+' : '-'} ${formattedAmount} ${transaction.currency}`;
    } else {
        isPositive = transaction.type === 'deposit' || transaction.type === 'receive';
        const formattedAmount = new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 8
        }).format(Math.abs(transaction.amount));
        amount = `${isPositive ? '+' : '-'}${formattedAmount} ${transaction.currency}`;
    }
    
    // Обработка даты с дополнительными проверками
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
                <div class="transaction-amount ${isPositive ? 'positive' : 'negative'}">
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

function handleWithdraw(currencyCode) {
    // Здесь будет логика вывода
    const tg = window.Telegram.WebApp;
    tg.showAlert(`Вывод ${currencyCode}`);
}

function handleExchange(currencyCode) {
    // Здесь будет логика обмена
    const tg = window.Telegram.WebApp;
    tg.showAlert(`Обмен ${currencyCode}`);
}

function getCurrencySymbol(currency) {
    const symbols = {
        'RUB': '₽',
        'USD': '$',
        'EUR': '€',
        'KZT': '₸',
        'BYN': 'Br'
    };
    return symbols[currency] || currency;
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
        'bonus': 'Бонус',
        'other': 'Операция'
    };
    return types[type] || type;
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

async function handleConfirmPayment(depositId) {
    try {
        console.log(`Подтверждение оплаты для депозита ${depositId}`);
        await apiService.updateDepositStatus(depositId, 'pending');
        // Обновляем список транзакций
        const transactions = await apiService.getCurrencyTransactions(currentCurrencyCode);
        updateTransactions(transactions);
        
        // Показываем уведомление об успешном подтверждении
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Успешно',
            message: 'Ваш платеж отмечен как оплаченный и ожидает подтверждения',
            buttons: [{type: 'ok'}]
        });
    } catch (error) {
        console.error('Error confirming payment:', error);
        const tg = window.Telegram.WebApp;
        tg.showAlert('Ошибка при подтверждении оплаты. Пожалуйста, попробуйте позже.');
    }
}

async function handleCancelPayment(depositId) {
    try {
        console.log(`Отмена платежа для депозита ${depositId}`);
        await apiService.updateDepositStatus(depositId, 'cancelled');
        
        // Обновляем список транзакций
        const transactions = await apiService.getCurrencyTransactions(currentCurrencyCode);
        updateTransactions(transactions);
        
        // Показываем уведомление об успешной отмене
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Успешно',
            message: 'Платеж успешно отменен',
            buttons: [{type: 'ok'}]
        });
    } catch (error) {
        console.error('Error cancelling payment:', error);
        const tg = window.Telegram.WebApp;
        tg.showAlert('Ошибка при отмене платежа. Пожалуйста, попробуйте позже.');
    }
}
