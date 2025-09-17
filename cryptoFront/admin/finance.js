// Глобальные переменные для пагинации
let currentPage = {
    deposits: 0,
    withdrawals: 0,
    exchanges: 0,
    'balance-log': 0
};

let totalPages = {
    deposits: 1,
    withdrawals: 1,
    exchanges: 1,
    'balance-log': 1
};
let statusFilter = 'all';

const PAGE_SIZE = 10;

// Проверка доступа администратора
function checkAdminAccess() {
    const token = localStorage.getItem('adminToken');
    return !!token;
}

// Загрузка финансовой статистики
async function loadFinanceStats() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/admin/statistic', {
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки статистики');
        }

        const stats = await response.json();
        updateFinanceStats(stats);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Обновление статистики
function updateFinanceStats(stats) {
    document.getElementById('totalBalance').textContent = formatMoney(stats.deposits_total_amount - stats.withdrawals_total_amount || 0);
    document.getElementById('todayDeposits').textContent = formatMoney(stats.deposits_total_amount || 0);
    document.getElementById('todayWithdrawals').textContent = formatMoney(stats.withdrawals_total_amount || 0);
    
    // Считаем прибыль как сумму комиссий
    const totalFee = stats.payment_gateways_stats ? stats.payment_gateways_stats.reduce((sum, gateway) => sum + gateway.fee, 0) : 0;
    document.getElementById('platformProfit').textContent = formatMoney(totalFee);

    // Обновление статистики по платежным системам
    updatePaymentSystemsStats(stats);
}

// Обновление статистики по платежным системам
function updatePaymentSystemsStats(stats) {
    if (!stats || !stats.payment_systems) {
        console.warn('Статистика по платежным системам отсутствует');
        return;
    }
    
    const container = document.getElementById('paymentSystemsStats');
    if (!container) {
        console.error('Контейнер для статистики платежных систем не найден');
        return;
    }
    
    let html = `
        <h2>Статистика по платежным системам</h2>
        <table class="stats-table">
            <thead>
                <tr>
                    <th>Платежная система</th>
                    <th>Количество</th>
                    <th>Сумма</th>
                    <th>Комиссия</th>
                    <th>Итого</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    stats.payment_systems.forEach(system => {
        // Форматируем суммы
        const amount = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
        }).format(system.amount || 0);
        
        const fee = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
        }).format(system.fee || 0);
        
        const total = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
        }).format(system.total || system.amount || 0);
        
        html += `
            <tr>
                <td>${system.name || 'Неизвестно'}</td>
                <td>${system.count || 0}</td>
                <td>${amount}</td>
                <td>${fee}</td>
                <td>${total}</td>
            </tr>
        `;
    });
    
    html += `
            </tbody>
        </table>
    `;
    
    container.innerHTML = html;
}

// Загрузка транзакций
async function loadTransactions(type = 'all', search = '') {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Определяем активный таб
        const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
        
        // Загружаем данные в зависимости от активного таба
        switch (activeTab) {
            case 'deposits':
                loadDeposits(0, 10, search, document.getElementById('depositStatusFilter')?.value || 'all');
                break;
            case 'withdrawals':
                loadWithdrawals(0, 10, search);
                break;
            case 'exchanges':
                loadExchanges(0, 10, search);
                break;
            case 'balance-log':
                loadBalanceLog(0, 10, search);
                break;
        }
    } catch (error) {
        console.error('Ошибка при загрузке транзакций:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Загрузка депозитов
async function loadDeposits(page = 0, pageSize = 10, searchQuery = '') {
    try {
        console.log('Загрузка депозитов, страница:', page);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Сохраняем текущую страницу
        currentPage.deposits = page;

        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (searchQuery) {
            params.append('q', searchQuery);
        }
        
        // Добавляем параметр фильтрации в соответствии с API схемой
        if (statusFilter !== 'all') {
            params.append('filter', statusFilter); // используем значения 'opened' или 'closed'
        }

        console.log('URL запроса:', `/api/all_deposits?${params}`);

        const response = await fetch(`/api/all_deposits?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка загрузки депозитов');
        }

        const data = await response.json();
        console.log('Полученные данные депозитов:', data);
        
        // Проверяем структуру данных
        if (!data || !Array.isArray(data.deposits)) {
            console.error('Неверная структура данных:', data);
            throw new Error('Неверная структура данных депозитов');
        }
        
        // Логируем структуру первого депозита, если он есть
        if (data.deposits.length > 0) {
            console.log('Структура первого депозита:', JSON.stringify(data.deposits[0], null, 2));
        }
        
        // Обновляем информацию о пагинации
        totalPages.deposits = data.total_pages || Math.ceil(data.total_count / pageSize) || 1;
        
        // Обновляем UI пагинации
        updatePagination('deposits', page, totalPages.deposits, data.deposits.length, data.total_count);
        
        // Обновляем UI с полученными данными - передаем массив депозитов, а не весь объект
        updateDepositsUI(data.deposits, totalPages.deposits);
        
        // Обновляем статистику
        if (data.stats) {
            console.log('Статистика депозитов:', data.stats);
            updateDepositStats(data.stats);
        } else {
            console.warn('Статистика депозитов отсутствует в ответе API');
        }
    } catch (error) {
        console.error('Ошибка загрузки депозитов:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        
        // Отображаем пустую таблицу в случае ошибки
        updateDepositsUI([], 1);
    }
}

// Обновление UI депозитов
function updateDepositsUI(deposits, totalPages) {
    console.log('Обновление UI депозитов, количество:', deposits ? deposits.length : 0);
    
    // Проверяем все возможные селекторы таблицы
    console.log('Проверка селекторов таблицы:');
    console.log('#deposits table tbody:', document.querySelector('#deposits table tbody'));
    console.log('.deposits-table tbody:', document.querySelector('.deposits-table tbody'));
    console.log('#deposits-container table tbody:', document.querySelector('#deposits-container table tbody'));
    
    const tbody = document.querySelector('#deposits table tbody') || 
                 document.querySelector('.deposits-table tbody') || 
                 document.querySelector('#deposits-container table tbody');
    
    if (!tbody) {
        console.error('Элемент tbody для таблицы депозитов не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!deposits || !Array.isArray(deposits) || deposits.length === 0) {
        console.warn('Нет депозитов для отображения');
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="7" class="empty-state">Нет депозитов</td>`;
        tbody.appendChild(tr);
        return;
    }

    // Сортируем депозиты по дате (новые сверху)
    const sortedDeposits = [...deposits].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
    });

    console.log('Отсортированные депозиты:', sortedDeposits);

    sortedDeposits.forEach(deposit => {
        console.log('Обработка депозита:', deposit);
        
        const tr = document.createElement('tr');
        
        // Форматируем дату
        let formattedDate = '';
        try {
            const date = new Date(deposit.created_at);
            formattedDate = date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
        } catch (e) {
            console.error('Ошибка форматирования даты:', e);
            formattedDate = deposit.created_at || 'Неизвестно';
        }
        console.log(deposit.accepted_at, !!deposit.accepted_at);
        const formattedAcceptedAt = deposit.accepted_at 
    ? new Date(deposit.accepted_at).toLocaleDateString('ru-RU') + ' ' + 
      new Date(deposit.accepted_at).toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'})
    : '—';
        // Форматируем сумму
        let formattedAmount = '';
        try {
            formattedAmount = new Intl.NumberFormat('ru-RU', {
                style: 'currency',
                currency: deposit.currency || 'RUB',
                minimumFractionDigits: 2
            }).format(deposit.amount);
        } catch (e) {
            //console.error('Ошибка форматирования суммы:', e);
            formattedAmount = deposit.amount + ' ' + (deposit.currency || 'RUB');
        }
        
        // Определяем статус
        let statusClass = '';
        let statusText = '';
        
        switch(deposit.status) {
            case 'created':
                statusClass = 'created';
                statusText = 'Создан';
                break;
            case 'pending':
                statusClass = 'pending';
                statusText = 'Ожидает';
                break;
            case 'accepted':
                statusClass = 'success';
                statusText = 'Принят';
                break;
            case 'cancelled':
                statusClass = 'danger';
                statusText = 'Отменен';
                break;
            default:
                statusClass = 'pending';
                statusText = deposit.status || 'Неизвестно';
        }
        
        tr.innerHTML = `
            <td>${deposit.id}</td>
            <td>${deposit.username || deposit.user_id || 'Неизвестно'}</td>
            <td>${formattedDate}</td>
            <td>${formattedAcceptedAt}</td>
            <td>${formattedAmount}</td>
            <td>${deposit.to_wallet || '—'}</td>
            <td>${deposit.method || 'Неизвестно'}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons">
                    ${(deposit.status === 'created' || deposit.status === 'pending') ? `
                        <button class="action-btn accept-btn" data-id="${deposit.id}" title="Принять">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="action-btn cancel-btn" data-id="${deposit.id}" title="Отклонить">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Добавляем обработчики событий для кнопок действий
    document.querySelectorAll('.action-btn.accept-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation(); // Предотвращаем всплытие события
            const depositId = btn.dataset.id;
            console.log('Нажата кнопка принятия для депозита ID:', depositId);
            acceptDeposit(depositId);
        });
    });
    
    document.querySelectorAll('.action-btn.cancel-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation(); // Предотвращаем всплытие события
            const depositId = btn.dataset.id;
            console.log('Нажата кнопка отмены для депозита ID:', depositId);
            cancelDeposit(depositId);
        });
    });
    
    // Обновляем пагинацию
    updatePagination('deposits', currentPage.deposits, totalPages, deposits.length);
}

// Загрузка выводов
async function loadWithdrawals(page = 0, pageSize = 10, search = '') {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }
        
        // Показываем индикатор загрузки
        const withdrawalsTableBody = document.getElementById('withdrawalsTableBody');
        withdrawalsTableBody.innerHTML = '<tr><td colspan="7" class="loading">Загрузка выводов...</td></tr>';
        
        // Формируем параметры запроса
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        
        if (search) {
            params.append('q', search);
        }
        
        // Выполняем запрос к API
        const response = await fetch(`/api/all_withdrawals?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки выводов');
        }
        
        const data = await response.json();
        console.log('Данные выводов:', data);
        
        // Проверяем структуру данных
        if (!data.withdrawals || !Array.isArray(data.withdrawals)) {
            throw new Error('Неверный формат данных');
        }
        
        // Обновляем UI с полученными данными
        updateWithdrawalsUI(data.withdrawals, data.total_pages);
        
        // Обновляем пагинацию
        updateWithdrawalsPagination(page, data.total_pages);
        
    } catch (error) {
        console.error('Ошибка загрузки выводов:', error);
        const withdrawalsTableBody = document.getElementById('withdrawalsTableBody');
        withdrawalsTableBody.innerHTML = `
            <tr><td colspan="7" class="error">Ошибка: ${error.message}</td></tr>
        `;
    }
}

// Функция для обновления пагинации выводов
function updateWithdrawalsPagination(currentPage, totalPages) {
    const paginationContainer = document.getElementById('withdrawals-pagination');
    if (!paginationContainer) return;
    
    // Очищаем контейнер
    paginationContainer.innerHTML = '';
    
    // Если страниц меньше 2, не показываем пагинацию
    if (totalPages <= 1) return;
    
    // Создаем кнопку "Назад"
    const prevButton = document.createElement('button');
    prevButton.className = 'pagination-btn';
    prevButton.textContent = 'Назад';
    prevButton.disabled = currentPage <= 0;
    prevButton.addEventListener('click', () => {
        if (currentPage > 0) {
            loadWithdrawals(currentPage - 1);
        }
    });
    
    // Создаем информацию о текущей странице
    const pageInfo = document.createElement('div');
    pageInfo.className = 'pagination-info';
    pageInfo.textContent = `Страница ${currentPage + 1} из ${totalPages}`;
    
    // Создаем кнопку "Вперед"
    const nextButton = document.createElement('button');
    nextButton.className = 'pagination-btn';
    nextButton.textContent = 'Вперед';
    nextButton.disabled = currentPage >= totalPages - 1;
    nextButton.addEventListener('click', () => {
        if (currentPage < totalPages - 1) {
            loadWithdrawals(currentPage + 1);
        }
    });
    
    // Добавляем элементы в контейнер
    paginationContainer.appendChild(prevButton);
    paginationContainer.appendChild(pageInfo);
    paginationContainer.appendChild(nextButton);
}

// Обновление UI выводов
function updateWithdrawalsUI(withdrawals, totalPages) {
    const withdrawalsTableBody = document.getElementById('withdrawalsTableBody');
    
    if (!withdrawals || withdrawals.length === 0) {
        withdrawalsTableBody.innerHTML = '<tr><td colspan="7" class="empty">Нет выводов</td></tr>';
        return;
    }
    
    let html = '';
    
    withdrawals.forEach(withdrawal => {
        // Форматируем дату
        const date = new Date(withdrawal.created_at);
        const formattedDate = date.toLocaleDateString('ru-RU') + ' ' + 
                             date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
        
        // Форматируем сумму
        const formattedAmount = new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(withdrawal.amount);
        
        // Определяем статус
        let statusText = 'Ожидает';
        let statusClass = 'status-pending';
        
        if (withdrawal.is_accepted === true) {
            statusText = 'Выполнен';
            statusClass = 'status-completed';
        } else if (withdrawal.is_accepted === false) {
            statusText = 'Ожидает';
            statusClass = 'status-pending';
        }
        
        // Создаем кнопки действий
        const actionButtons = withdrawal.is_accepted ? '' : `
            <button class="action-btn approve-btn" data-id="${withdrawal.id}">
                <i class="fas fa-check"></i>
            </button>
        `;
        
        html += `
            <tr>
                <td>${withdrawal.id}</td>
                <td>
                    <a href="user-profile.html?id=${withdrawal.user_id}" class="user-link">
                        ${withdrawal.username || `ID: ${withdrawal.user_id}`}
                    </a>
                </td>
                <td>${formattedAmount} ${withdrawal.currency}</td>
                <td>${withdrawal.to_wallet}</td>
                <td>${formattedDate}</td>
                <td class="${statusClass}">${statusText}</td>
                <td>${actionButtons}</td>
            </tr>
        `;
    });
    
    withdrawalsTableBody.innerHTML = html;
    
    // Добавляем обработчики для кнопок действий
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', () => approveWithdrawal(btn.dataset.id));
    });
}

// Подтверждение вывода
async function approveWithdrawal(id) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch(`/api/withdrawal/${id}?status=success`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка подтверждения вывода');
        }
        
        showStatus('Вывод успешно подтвержден');
        
        // Перезагружаем список выводов
        loadWithdrawals(currentPage.withdrawals, PAGE_SIZE);
        
    } catch (error) {
        console.error('Ошибка подтверждения вывода:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Отклонение вывода
async function rejectWithdrawal(id) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch(`/api/admin/withdrawal/${id}?status=cancelled`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка отклонения вывода');
        }
        
        showStatus('Вывод успешно отклонен');
        
        // Перезагружаем список выводов
        loadWithdrawals(currentPage);
        
    } catch (error) {
        console.error('Ошибка отклонения вывода:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Загрузка обменов
async function loadExchanges(page = 0, pageSize = 10, searchQuery = '') {
    try {
        console.log('Загрузка обменов, страница:', page, 'размер страницы:', pageSize);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Сохраняем текущую страницу
        currentPage.exchanges = page;

        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        params.append('sort', 'id');
        params.append('order', 'desc');
        if (searchQuery) {
            params.append('q', searchQuery);
        }

        // Используем правильный эндпоинт для обменов
        console.log('URL запроса:', `/api/all_swaps?${params}`);

        const response = await fetch(`/api/all_swaps?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка загрузки обменов');
        }

        const data = await response.json();
        console.log('Полученные данные обменов:', data);
        
        // Проверяем структуру данных
        let exchanges = [];
        if (Array.isArray(data)) {
            exchanges = data;
        } else if (data.swaps && Array.isArray(data.swaps)) {
            exchanges = data.swaps;
        } else if (data.exchanges && Array.isArray(data.exchanges)) {
            exchanges = data.exchanges;
        } else {
            console.warn('Неожиданная структура данных обменов:', data);
            // Пытаемся использовать данные как есть, если это возможно
            exchanges = Array.isArray(data) ? data : [];
        }
        
        // Обновляем информацию о пагинации
        if (exchanges.length === pageSize) {
            totalPages.exchanges = Math.max(totalPages.exchanges, page + 2);
        } else if (data.total_pages) {
            totalPages.exchanges = data.total_pages;
        }
        
        // Обновляем UI пагинации
        updatePagination('exchanges', page, totalPages.exchanges, exchanges.length);
        
        // Обновляем UI с полученными данными
        updateExchangesUI(exchanges, totalPages.exchanges);
        
    } catch (error) {
        console.error('Ошибка загрузки обменов:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        
        // Отображаем пустую таблицу в случае ошибки
        updateExchangesUI([], 1);
    }
}

// Обновление UI обменов
function updateExchangesUI(exchanges, totalPages) {
    console.log('Обновление UI обменов, количество:', exchanges ? exchanges.length : 0);
    
    const tbody = document.querySelector('#exchanges table tbody');
    if (!tbody) {
        console.error('Элемент tbody для таблицы обменов не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!exchanges || !Array.isArray(exchanges) || exchanges.length === 0) {
        console.warn('Нет обменов для отображения');
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="5" class="empty-state">Нет обменов</td>`;
        tbody.appendChild(tr);
        return;
    }

    // Сортируем обмены по дате (новые сверху)
    const sortedExchanges = [...exchanges].sort((a, b) => {
        const dateA = new Date(a.created_at || a.date || 0);
        const dateB = new Date(b.created_at || b.date || 0);
        return dateB - dateA;
    });

    console.log('Отсортированные обмены:', sortedExchanges);

    sortedExchanges.forEach(exchange => {
        console.log('Обработка обмена:', exchange);
        
        const tr = document.createElement('tr');
        
        // Форматируем дату
        let formattedDate = 'Неизвестно';
        try {
            const dateField = exchange.created_at || exchange.date;
            if (dateField) {
                const date = new Date(dateField);
                formattedDate = date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
            }
        } catch (e) {
            console.error('Ошибка форматирования даты:', e);
        }
        
        // Форматируем суммы
        let fromAmount = 'Неизвестно';
        let toAmount = 'Неизвестно';
        
        try {
            // Проверяем различные возможные форматы данных
            const fromAmountValue = exchange.from_amount || exchange.from_currency_quantity;
            const fromCurrency = exchange.from_currency || 'RUB';
            
            const toAmountValue = exchange.to_amount || exchange.to_currency_quantity;
            const toCurrency = exchange.to_currency || 'RUB';
            
            if (fromAmountValue) {
                fromAmount = new Intl.NumberFormat('ru-RU', {
                    style: 'currency',
                    currency: fromCurrency,
                    minimumFractionDigits: 2
                }).format(fromAmountValue);
            }
            
            if (toAmountValue) {
                try {
                toAmount = new Intl.NumberFormat('ru-RU', {
                    style: 'currency',
                    currency: toCurrency,
                    minimumFractionDigits: 2
                }).format(toAmountValue);
            } catch(e) {
                toAmount = toCurrency;
            }
            }
        } catch (e) {
            console.error('Ошибка форматирования суммы:', e);
        }
        
        tr.innerHTML = `
            <td>${exchange.id || 'Неизвестно'}</td>
            <td>${exchange.username || exchange.user_id || 'Неизвестно'}</td>
            <td>${formattedDate}</td>
            <td>${fromAmount} → ${toAmount}</td>
            <td>${exchange.rate || 'Неизвестно'}</td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Обновляем пагинацию
    updatePagination('exchanges', currentPage.exchanges, totalPages, exchanges.length);
}

// Просмотр деталей обмена
async function showExchangeDetails(exchangeId) {
    try {
        console.log('Просмотр деталей обмена с ID:', exchangeId);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Загружаем детали обмена
        const response = await fetch(`/api/swaps/${exchangeId}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка загрузки деталей обмена');
        }

        const exchange = await response.json();
        console.log('Детали обмена:', exchange);
        
        // Создаем модальное окно для отображения деталей
        let modalHtml = `
            <div class="modal" id="exchangeDetailsModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Детали обмена #${exchange.id}</h3>
                        <span class="close" onclick="document.getElementById('exchangeDetailsModal').remove()">&times;</span>
                    </div>
                    <div class="modal-body">
                        <div class="details-row">
                            <div class="details-label">ID:</div>
                            <div class="details-value">${exchange.id}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">Пользователь:</div>
                            <div class="details-value">${exchange.username || exchange.user_id || 'Неизвестно'}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">Дата:</div>
                            <div class="details-value">${formatDateTime(exchange.created_at || exchange.date)}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">Из:</div>
                            <div class="details-value">${formatMoney(exchange.from_amount || exchange.from_currency_quantity)} ${exchange.from_currency}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">В:</div>
                            <div class="details-value">${formatMoney(exchange.to_amount || exchange.to_currency_quantity)} ${exchange.to_currency}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">Курс:</div>
                            <div class="details-value">${exchange.rate || 'Неизвестно'}</div>
                        </div>
                        <div class="details-row">
                            <div class="details-label">Статус:</div>
                            <div class="details-value status-badge ${getStatusClass(exchange.status)}">${getStatusText(exchange.status)}</div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn" onclick="document.getElementById('exchangeDetailsModal').remove()">Закрыть</button>
                    </div>
                </div>
            </div>
        `;
        
        // Добавляем модальное окно на страницу
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHtml;
        document.body.appendChild(modalContainer.firstElementChild);
        
    } catch (error) {
        console.error('Ошибка загрузки деталей обмена:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Получение класса статуса
function getStatusClass(status) {
    switch(status) {
        case 'created':
        case 'pending':
            return 'pending';
        case 'completed':
            return 'success';
        case 'cancelled':
            return 'danger';
        default:
            return 'pending';
    }
}

// Получение текста статуса
function getStatusText(status) {
    switch(status) {
        case 'created':
        case 'pending':
            return 'В процессе';
        case 'completed':
            return 'Завершен';
        case 'cancelled':
            return 'Отменен';
        default:
            return status || 'Неизвестно';
    }
}

// Подтверждение транзакции
async function confirmTransaction(type, id) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        let endpoint;
        
        if (type === 'deposit') {
            endpoint = `/api/admin/deposit/${id}?status=accepted`;
        } else if (type === 'withdrawal') {
            endpoint = `/api/admin/withdrawal/${id}?status=success`;
        } else {
            throw new Error('Неизвестный тип транзакции');
        }

        const response = await fetch(endpoint, {
            method: 'PATCH',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка при подтверждении транзакции');
        }

        showStatus(`Транзакция ${id} успешно подтверждена`);
        
        // Обновляем данные
        if (type === 'deposit') {
            loadDeposits();
        } else {
            loadWithdrawals();
        }
    } catch (error) {
        console.error('Ошибка при подтверждении:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Добавление депозита
async function addDeposit() {
    const userId = document.getElementById('depositUserId').value;
    const amount = document.getElementById('depositAmount').value;
    const method = document.getElementById('depositMethod').value;
    const comment = document.getElementById('depositComment').value;

    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/admin/deposit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                user_id: userId, 
                amount: parseFloat(amount), 
                method, 
                comment 
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка добавления депозита');
        }

        closeModal('depositModal');
        loadDeposits();
        showStatus('Депозит успешно добавлен');
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Добавление бонуса
async function addBonus() {
    try {
        const userId = document.getElementById('bonusUserId').value.trim();
        const amount = document.getElementById('bonusAmount').value.trim();
        const comment = document.getElementById('bonusComment').value.trim();
        
        if (!userId || !amount) {
            showStatus('Заполните ID пользователя и сумму', true);
            return;
        }
        
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch('/api/change_user_balance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: parseInt(userId),
                amount: parseFloat(amount),
                is_bonus: true,
                comment: comment || 'Бонус от администратора'
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка добавления бонуса');
        }
        
        showStatus(`Бонус успешно добавлен пользователю #${userId}`);
        closeModal('bonusModal');
        document.getElementById('bonusForm').reset();
        
        // Переключаемся на вкладку истории баланса и обновляем данные
        document.querySelector('[data-tab="balance-log"]').click();
        loadBalanceLog();
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Изменение баланса
async function adjustBalance() {
    try {
        const userId = document.getElementById('balanceUserId').value.trim();
        const operation = document.getElementById('balanceOperation').value;
        const amount = document.getElementById('balanceAmount').value.trim();
        const comment = document.getElementById('balanceComment').value.trim();
        
        if (!userId || !amount) {
            showStatus('Заполните ID пользователя и сумму', true);
            return;
        }
        
        // Определяем сумму в зависимости от операции
        let finalAmount = parseFloat(amount);
        if (operation === 'subtract') {
            finalAmount = -finalAmount;
        }
        
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch('/api/change_user_balance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: parseInt(userId),
                amount: finalAmount,
                is_bonus: false,
                comment: comment || `Изменение баланса администратором (${operation})`
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка изменения баланса');
        }
        
        showStatus(`Баланс пользователя #${userId} успешно изменен`);
        closeModal('balanceModal');
        document.getElementById('balanceForm').reset();
        
        // Переключаемся на вкладку истории баланса и обновляем данные
        document.querySelector('[data-tab="balance-log"]').click();
        loadBalanceLog();
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Функция для отображения статуса
function showStatus(message, isError = false) {
    // Создаем элемент для статуса, если его нет
    let statusEl = document.getElementById('statusMessage');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'statusMessage';
        statusEl.style.position = 'fixed';
        statusEl.style.top = '20px';
        statusEl.style.right = '20px';
        statusEl.style.padding = '10px 20px';
        statusEl.style.borderRadius = '5px';
        statusEl.style.color = '#fff';
        statusEl.style.fontWeight = 'bold';
        statusEl.style.zIndex = '9999';
        statusEl.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
        document.body.appendChild(statusEl);
    }

    // Устанавливаем стиль в зависимости от типа сообщения
    statusEl.style.backgroundColor = isError ? '#f44336' : '#4caf50';
    statusEl.textContent = message;

    // Показываем статус
    statusEl.style.display = 'block';
    
    // Скрываем через 3 секунды
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 3000);
}

// Вспомогательные функции
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

function formatDateTime(date) {
    return new Date(date).toLocaleString('ru-RU');
}

function formatCurrency(amount, currency) {
    const symbols = {
        RUB: '₽',
        USD: '$',
        EUR: '€',
        BTC: '₿',
        ETH: 'Ξ'
    };
    return `${symbols[currency] || ''} ${formatMoney(amount)}`;
}

// Управление модальными окнами
function showModal(id) {
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('Инициализация страницы финансов');
    
    const token = localStorage.getItem('adminToken');
    if (!token) {
        console.error('Токен не найден, перенаправление на страницу входа');
        window.location.href = 'login.html';
        return;
    }

    // Загружаем данные для активного таба
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    switch (activeTab) {
        case 'deposits':
            loadDeposits(0, PAGE_SIZE, '');
            break;
        case 'withdrawals':
            loadWithdrawals(0, PAGE_SIZE);
            break;
        case 'exchanges':
            loadExchanges(0, PAGE_SIZE);
            break;
        case 'balance-log':
            loadBalanceLog(0, PAGE_SIZE);
            break;
    }

    // Обработчики для вкладок
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;
            console.log('Переключение на вкладку:', tabId);
            
            // Удаляем активный класс у всех вкладок
            document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
            // Добавляем активный класс выбранной вкладке
            tab.classList.add('active');
            
            // Скрываем все контейнеры с содержимым
            document.querySelectorAll('.tab-content').forEach(content => {
                content.style.display = 'none';
            });
            
            // Показываем выбранный контейнер
            if (tabId === 'withdrawals') {
                // Для вкладки выводов используем ID withdrawals-tab
                document.getElementById('withdrawals-tab').style.display = 'block';
                loadWithdrawals();
            } else {
                // Для остальных вкладок используем ID, совпадающий с dataset.tab
                const selectedContent = document.getElementById(tabId);
                if (selectedContent) {
                    selectedContent.style.display = 'block';
                    
                    // Загружаем данные для выбранной вкладки
                    if (tabId === 'deposits') {
                        loadDeposits();
                    } else if (tabId === 'exchanges') {
                        loadExchanges();
                    } else if (tabId === 'balance-log') {
                        loadBalanceLog();
                    }
                }
            }
        });
    });

    // Обработчики для пагинации
    document.querySelectorAll('.pagination-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            const type = btn.closest('.pagination-container').dataset.type;
            console.log('Нажата кнопка пагинации:', action, 'для типа:', type);
            
            navigatePage(type, action);
        });
    });

    // Добавляем обработчик для фильтра статуса депозитов
    const depositStatusFilter = document.getElementById('depositStatusFilter');
    if (depositStatusFilter) {
        depositStatusFilter.addEventListener('change', () => {
            console.log('Фильтр статуса депозитов изменен:', depositStatusFilter.value);
            statusFilter = depositStatusFilter.value;
            loadDeposits(0, PAGE_SIZE, '');
        });
    }
});

// Загрузка истории баланса
async function loadBalanceLog(page = 0, pageSize = 10, searchQuery = '') {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Сохраняем текущую страницу
        currentPage['balance-log'] = page;

        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        params.append('sort', 'id');
        params.append('order', 'desc');
        if (searchQuery) {
            params.append('q', searchQuery);
        }

        // Изменяем URI с /api/change_user_balance на /api/all_balance_changes
        const response = await fetch(`/api/all_balance_changes/?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки истории баланса');
        }

        const data = await response.json();
        console.log('Данные истории баланса:', data);
        // Обновляем информацию о пагинации с учетом общего количества страниц
        if (data.changes && Array.isArray(data.changes)) {
            // Обновляем UI с полученными данными
            updateBalanceLogTable(data.changes);
            
            // Обновляем информацию о пагинации
            totalPages['balance-log'] = data.total_pages || Math.ceil(data.total_count / pageSize) || 1;
            
            // Обновляем UI пагинации
            updatePagination('balance-log', page, totalPages['balance-log'], data.changes.length, data.total_count);
        } else {
            // Если данные пришли в старом формате (просто массив)
            updateBalanceLogTable(data);
            
            // Обновляем информацию о пагинации
            if (data.length === pageSize) {
                totalPages['balance-log'] = Math.max(totalPages['balance-log'], page + 2);
            }
            
            // Обновляем UI пагинации
            updatePagination('balance-log', page, totalPages['balance-log'], data.length);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Обновление таблицы истории баланса
function updateBalanceLogTable(balanceLog) {
    const tbody = document.querySelector('#balance-log table tbody');
    if (!tbody) {
        console.warn('Элемент #balance-log table tbody не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!Array.isArray(balanceLog) || balanceLog.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Нет записей</td></tr>`;
        return;
    }

    // Сортируем историю баланса по ID в убывающем порядке
    balanceLog.sort((a, b) => b.id - a.id);

    balanceLog.forEach(log => {
        // Проверяем наличие полей и используем значения по умолчанию, если они отсутствуют
        const id = log.id || 0;
        const username = log.username || '-';
        const userId = log.user_id || 0;
        const amount = log.amount || 0;
        const isBonus = log.is_bonuce || log.is_bonus || false;
        const comment = log.comment || '-';
        const createdAt = log.created_at || new Date().toISOString();
        
        // Определяем тип операции
        let type = isBonus ? 'Бонус' : 'Изменение баланса';
        let typeClass = isBonus ? 'bonus' : 'balance-change';
        console.log('log.is_trade_result', log.is_trade_result);
        if (log.is_trade_result) {
            type = 'Результат торговли';
            typeClass = 'bonus';
        }
        // Определяем цвет суммы
        let amountClass = amount >= 0 ? 'positive' : 'negative';
        let amountPrefix = amount >= 0 ? '+' : '';
        
        const row = document.createElement('tr');
        let currency_char = log.is_trade_result ? '$' :'₽';
        row.innerHTML = `
            <td>${id}</td>
            <td>${username} (ID: ${userId})</td>
            <td class="${typeClass}">${type}</td>
            <td class="${amountClass}">${amountPrefix}${formatMoney(amount)} ${currency_char}</td>
            <td>${comment}</td>
            <td>${formatDateTime(createdAt)}</td>
        `;
        tbody.appendChild(row);
    });
}

// Функция для обновления UI пагинации
function updatePagination(tabId, currentPage, totalPages, totalItems = 0) {
    // Сначала ищем по data-type
    let paginationContainer = document.querySelector(`.pagination-container[data-type="${tabId}"]`);
    
    // Если не нашли, ищем по старому селектору
    if (!paginationContainer) {
        paginationContainer = document.querySelector(`#${tabId} .pagination-container`);
    }
    
    if (!paginationContainer) {
        console.error(`Контейнер пагинации для ${tabId} не найден`);
        return;
    }
    
    // Обновляем информацию о текущей странице
    const paginationInfo = paginationContainer.querySelector('.pagination-info span');
    if (paginationInfo) {
        paginationInfo.textContent = `${currentPage + 1} из ${totalPages}`;
    }
    
    // Обновляем состояние кнопок
    const prevBtn = paginationContainer.querySelector('.pagination-btn[data-action="prev"]');
    const nextBtn = paginationContainer.querySelector('.pagination-btn[data-action="next"]');
    
    if (prevBtn) {
        prevBtn.disabled = currentPage <= 0;
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPage >= totalPages - 1;
    }
    
    // Обновляем счетчик всего записей
    const totalCount = paginationContainer.querySelector('.total-count');
    if (totalCount) {
        totalCount.textContent = `Всего: ${totalItems || totalPages * PAGE_SIZE}`;
    }
}

// Функция для навигации по страницам
function navigatePage(tabId, direction) {
    const tab = tabId || document.querySelector('.tab-btn.active').dataset.tab;
    let page = currentPage[tab] || 0;
    
    if (direction === 'prev' && page > 0) {
        page--;
    } else if (direction === 'next' && page < totalPages[tab] - 1) {
        page++;
    } else {
        return; // Нет изменений
    }
    
    // Загружаем данные для новой страницы
    switch (tab) {
        case 'deposits':
            loadDeposits(page, PAGE_SIZE, '');
            break;
        case 'withdrawals':
            loadWithdrawals(page, PAGE_SIZE);
            break;
        case 'exchanges':
            loadExchanges(page, PAGE_SIZE);
            break;
        case 'balance-log':
            loadBalanceLog(page, PAGE_SIZE);
            break;
    }
}

// Принятие депозита
async function acceptDeposit(depositId) {
    try {
        console.log('Принятие депозита с ID:', depositId);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Используем новый API-эндпоинт
        const response = await fetch(`/api/admin/deposit/${depositId}?status=accepted`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка принятия депозита');
        }

        showStatus('Депозит успешно принят');
        // Перезагружаем список депозитов
        loadDeposits(currentPage['deposits'], PAGE_SIZE, '');
        
        return true;
    } catch (error) {
        console.error('Ошибка принятия депозита:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return false;
    }
}

// Отклонение депозита
async function cancelDeposit(depositId) {
    try {
        console.log('Отклонение депозита с ID:', depositId);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Используем новый API-эндпоинт
        const response = await fetch(`/api/admin/deposit/${depositId}?status=cancelled`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка отклонения депозита');
        }

        showStatus('Депозит успешно отклонен');
        
        // Перезагружаем список депозитов
        loadDeposits(currentPage['deposits'], PAGE_SIZE, '');
        
        return true;
    } catch (error) {
        console.error('Ошибка отклонения депозита:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return false;
    }
}
