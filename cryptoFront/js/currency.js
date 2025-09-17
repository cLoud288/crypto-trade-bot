function createTransactionElement(transaction) {
    const element = document.createElement('div');
    element.className = 'transaction-item';

    // Определяем тип транзакции и статус
    const type = getTransactionTypeText(transaction.type);
    let statusText, statusClass;
    
    if (transaction.type === 'withdrawal') {
        // Проверяем статус вывода
        if (transaction.status === 'success' || transaction.is_accepted) {
            statusText = 'Успешно';
            statusClass = 'completed';
        } else {
            statusText = 'В обработке';
            statusClass = 'pending';
        }
    } else {
        statusText = getStatusText(transaction.status);
        statusClass = transaction.status;
    }

    // Форматируем сумму
    let amount;
    let isPositive = false;
    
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

    // Добавляем информацию о карте/адресе для вывода
    let withdrawalInfo = '';
    if (transaction.type === 'withdrawal') {
        const address = transaction.wallet_address || transaction.address || 'Не указан';
        withdrawalInfo = `
            <div class="transaction-wallet-info">
                <span class="wallet-label">Адрес/Карта:</span>
                <span class="wallet-address">${address}</span>
            </div>
        `;
    }

    element.innerHTML = `
        <div class="transaction-content">
            <div class="transaction-left">
                <div class="transaction-type">
                    ${type}
                </div>
                <div class="transaction-info">
                    <div class="transaction-status ${statusClass}">${statusText}</div>
                    <div class="transaction-date">${formatDate(transaction.created_at) || 'Нет даты'}</div>
                </div>
                ${withdrawalInfo}
            </div>
            <div class="transaction-right">
                <div class="transaction-amount ${isPositive ? 'positive' : 'negative'}">
                    ${amount}
                </div>
            </div>
        </div>
    `;

    return element;
}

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
    } catch (error) {
        console.error('Error loading currency details:', error);
        tg.showAlert('Ошибка загрузки данных');
    }

    // Обработчики кнопок действий
    document.querySelectorAll('.action-btn').forEach(button => {
        button.addEventListener('click', () => {
            const action = button.querySelector('div:last-child').textContent;
            
            switch(action) {
                case 'Пополнить':
                    window.location.href = `deposit.html?currency=${currentCurrencyCode}`;
                    break;
                case 'Вывести':
                    window.location.href = `withdraw.html?currency=${currentCurrencyCode}`;
                    break;
                case 'Обменять':
                    window.location.href = 'exchange.html';
                    break;
            }
        });
    });
}); 