// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Получение данных инициализации Telegram
function getInitData() {
    const tgData = window.Telegram.WebApp;
    return tgData.initData || '';
}

// Проверка доступа администратора
function checkAdminAccess() {
    return getInitData() ? true : false;
}

// Загрузка активных ордеров
async function loadActiveOrders() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Получаем данные о активных ордерах
        const response = await fetch('/api/order_stat', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log('Активные ордера:', data);
        
        // Проверяем наличие ошибки в ответе
        if (!response.ok) {
            const errorMessage = data.detail || 'Ошибка загрузки активных ордеров';
            console.error('Ошибка API:', errorMessage);
            showStatus(`Ошибка: ${errorMessage}`, true);
            
            // В случае ошибки показываем пустые данные
            updateOrdersStats({
                long_count: 0,
                long_total_amount: 0,
                short_count: 0,
                short_total_amount: 0,
                total_potential_profit: 0,
                active_orders: []
            });
            updateOrdersTable([]);
            return;
        }
        
        // Обновляем статистику с учетом новой структуры ответа
        updateOrdersStats(data);
        
        // Обновляем таблицу ордеров с учетом новой структуры ответа
        updateOrdersTable(data.active_orders || []);
        
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        
        // В случае ошибки показываем пустые данные
        updateOrdersStats({
            long_count: 0,
            long_total_amount: 0,
            short_count: 0,
            short_total_amount: 0,
            total_potential_profit: 0,
            active_orders: []
        });
        updateOrdersTable([]);
    }
}

// Обновление статистики ордеров
function updateOrdersStats(stats) {
    // Общее количество активных ордеров
    const totalOrders = (stats.active_orders || []).length;
    const totalOrdersElement = document.getElementById('totalActiveOrders');
    if (totalOrdersElement) totalOrdersElement.textContent = totalOrders;
    
    // Сумма всех активных ордеров
    const totalAmount = stats.long_total_amount + stats.short_total_amount || 0;
    const totalOrdersAmountElement = document.getElementById('totalOrdersAmount');
    if (totalOrdersAmountElement) totalOrdersAmountElement.textContent = `$ ${formatMoney(totalAmount)}`;
    
    // Количество Long позиций
    const longOrdersCountElement = document.getElementById('longOrdersCount');
    if (longOrdersCountElement) longOrdersCountElement.textContent = stats.long_count || 0;
    
    // Сумма Long позиций
    const longOrdersAmountElement = document.getElementById('longOrdersAmount');
    if (longOrdersAmountElement) longOrdersAmountElement.textContent = `$ ${formatMoney(stats.long_total_amount || 0)}`;
    
    // Количество Short позиций
    const shortOrdersCountElement = document.getElementById('shortOrdersCount');
    if (shortOrdersCountElement) shortOrdersCountElement.textContent = stats.short_count || 0;
    
    // Сумма Short позиций
    const shortOrdersAmountElement = document.getElementById('shortOrdersAmount');
    if (shortOrdersAmountElement) shortOrdersAmountElement.textContent = `$ ${formatMoney(stats.short_total_amount || 0)}`;
    
    // Потенциальный профит
    const profitElement = document.getElementById('potentialProfit');
    if (profitElement) {
        const profit = stats.total_potential_profit || 0;
        profitElement.textContent = `$ ${formatMoney(profit)}`;
        profitElement.className = profit >= 0 ? 'profit-positive' : 'profit-negative';
    }
}

// Обновление таблицы ордеров
function updateOrdersTable(orders) {
    const container = document.getElementById('ordersContainer');
    if (!container) return;
    
    if (!orders || orders.length === 0) {
        container.innerHTML = '<div class="empty-state">Нет активных ордеров</div>';
        return;
    }
    
    container.innerHTML = '';
    
    orders.forEach(order => {
        const orderCard = document.createElement('div');
        orderCard.className = 'order-card';
        
        const entryDate = new Date(order.opened_at);
        const timeOpen = getTimeElapsed(entryDate);
        
        // Определяем класс для профита
        const profitClass = (order.profit || 0) >= 0 ? 'positive' : 'negative';
        // Используем значение профита напрямую из API
        const profitValue = formatMoney(Math.abs(order.profit || 0));
        
        orderCard.innerHTML = `
            <div class="order-header">
                <div class="order-id">ID: ${order.id}</div>
                <div class="order-type ${order.trade}">${order.trade.toUpperCase()}</div>
            </div>
            <div class="order-details">
                <div class="order-pair">
                    <span class="label">Пара:</span>
                    <span class="value">${order.currency || 'BTC/USDT'}</span>
                </div>
                <div class="order-amount">
                    <span class="label">Сумма:</span>
                    <span class="value">$ ${formatMoney(order.amount)}</span>
                </div>
                <div class="order-entry-price">
                    <span class="label">Цена входа:</span>
                    <span class="value">$ ${formatMoney(order.opening_price)}</span>
                </div>
                <div class="order-current-price">
                    <span class="label">Текущая цена:</span>
                    <span class="value">$ ${formatMoney(order.closing_price || order.opening_price)}</span>
                </div>
                <div class="order-profit ${profitClass}">
                    <span class="label">Профит:</span>
                    <span class="value">${(order.profit || 0) >= 0 ? '+' : '-'}$ ${profitValue}</span>
                </div>
                <div class="order-time">
                    <span class="label">Время в позиции:</span>
                    <span class="value">${timeOpen}</span>
                </div>
            </div>
            <div class="order-actions">
                <button class="action-btn up-btn" onclick="closeOrderWithProfit(${order.id}, true)">Вверх</button>
                <button class="action-btn down-btn" onclick="closeOrderWithProfit(${order.id}, false)">Вниз</button>
            </div>
        `;
        
        container.appendChild(orderCard);
    });
}

// Функция для закрытия ордера с прибылью или убытком
async function closeOrderWithProfit(orderId, isProfit) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        // Определяем URL в зависимости от того, с прибылью или убытком закрываем ордер
        const url = isProfit ? 
            `/api/trades/top-up?trade_id=${orderId}` : 
            `/api/trades/looses?trade_id=${orderId}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error(`Ошибка закрытия ордера ${isProfit ? 'с прибылью' : 'с убытком'}`);
        }
        
        showStatus(`Ордер #${orderId} успешно закрыт ${isProfit ? 'с прибылью' : 'с убытком'}`);
        loadActiveOrders(); // Перезагружаем список ордеров
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Закрытие всех ордеров
async function closeAllOrders() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch('/api/close_all_orders', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Ошибка закрытия всех ордеров');
        }
        
        showStatus('Все ордера успешно закрыты');
        loadActiveOrders(); // Перезагружаем список ордеров
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Модальные окна
function showCloseOrderModal(orderId) {
    const modal = document.getElementById('closeOrderModal');
    modal.classList.add('active');

    const confirmBtn = modal.querySelector('.confirm');
    const cancelBtn = modal.querySelector('.cancel');
    const priceInput = document.getElementById('closePrice');
    const typeSelect = document.getElementById('closeType');
    const commentInput = document.getElementById('closeComment');

    confirmBtn.onclick = async () => {
        await closeOrder(
            orderId,
            priceInput.value,
            typeSelect.value,
            commentInput.value
        );
        modal.classList.remove('active');
    };

    cancelBtn.onclick = () => {
        modal.classList.remove('active');
    };
}

function showCloseAllModal() {
    const modal = document.getElementById('closeAllModal');
    modal.classList.add('active');

    const confirmBtn = modal.querySelector('.confirm');
    const cancelBtn = modal.querySelector('.cancel');
    const typeSelect = document.getElementById('closeAllType');
    const percentInput = document.getElementById('closeAllPercent');
    const commentInput = document.getElementById('closeAllComment');

    confirmBtn.onclick = async () => {
        await closeAllOrders(
            typeSelect.value,
            percentInput.value,
            commentInput.value
        );
        modal.classList.remove('active');
    };

    cancelBtn.onclick = () => {
        modal.classList.remove('active');
    };
}

// График
function generateChartData() {
    const data = [];
    let price = 45000;
    for (let i = 0; i < 100; i++) {
        price += (Math.random() - 0.5) * 100;
        data.push(price);
    }
    return data;
}

function initializeChart(canvas, data) {
    return new Chart(canvas, {
        type: 'line',
        data: {
            labels: Array(data.length).fill(''),
            datasets: [{
                data: data,
                borderColor: '#5B7CB5',
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    display: false
                },
                y: {
                    display: false
                }
            }
        }
    });
}

// Фильтрация ордеров
function filterOrders(filter) {
    const pairFilter = document.getElementById('pairFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    
    loadActiveOrders().then(() => {
        const orders = document.querySelectorAll('.order-card');
        
        orders.forEach(order => {
            const pair = order.querySelector('.order-pair').textContent;
            const type = order.querySelector('.order-type').textContent;
            
            const pairMatch = pairFilter === 'all' || pair.includes(pairFilter);
            const typeMatch = typeFilter === 'all' || type.toLowerCase() === typeFilter.toLowerCase();
            
            order.style.display = (pairMatch && typeMatch) ? 'block' : 'none';
        });
    });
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

function formatTime(dateString) {
    return new Date(dateString).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function getElapsedTime(startTime) {
    const start = new Date(startTime);
    const now = new Date();
    const diff = now - start;
    
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function getTimeElapsed(date) {
    const now = new Date();
    const diff = now - date;
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) {
        return `${days}д ${hours}ч ${minutes}м`;
    } else if (hours > 0) {
        return `${hours}ч ${minutes}м`;
    } else {
        return `${minutes}м`;
    }
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('Страница ордеров загружена');
    
    const token = localStorage.getItem('adminToken');
    if (!token) {
        console.error('Токен не найден, перенаправление на страницу входа');
        window.location.href = 'login.html';
        return;
    }
    
    // Загружаем ордера
    loadOrders();
    
    // Добавляем обработчики событий для сортировки
    document.querySelectorAll('th[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
            const field = th.dataset.sort;
            setSorting(field);
        });
    });
    
    // Обновляем индикаторы сортировки
    updateSortIndicators();
});

// Обновление UI активных ордеров
function updateOrdersUI(orders) {
    console.log('Обновление UI ордеров, количество:', orders ? orders.length : 0);
    
    const tbody = document.querySelector('#ordersTable tbody');
    if (!tbody) {
        console.error('Элемент tbody для таблицы ордеров не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!orders || !Array.isArray(orders) || orders.length === 0) {
        console.warn('Нет ордеров для отображения');
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="8" class="empty-state">Нет активных ордеров</td>`;
        tbody.appendChild(tr);
        return;
    }

    // Сортируем ордера по цене (если выбрана сортировка по цене)
    let sortedOrders = [...orders];
    
    if (currentSortField === 'price') {
        sortedOrders.sort((a, b) => {
            const priceA = parseFloat(a.price) || 0;
            const priceB = parseFloat(b.price) || 0;
            return currentSortOrder === 'asc' ? priceA - priceB : priceB - priceA;
        });
    } else if (currentSortField === 'amount') {
        sortedOrders.sort((a, b) => {
            const amountA = parseFloat(a.amount) || 0;
            const amountB = parseFloat(b.amount) || 0;
            return currentSortOrder === 'asc' ? amountA - amountB : amountB - amountA;
        });
    } else if (currentSortField === 'date') {
        sortedOrders.sort((a, b) => {
            const dateA = new Date(a.created_at || 0);
            const dateB = new Date(b.created_at || 0);
            return currentSortOrder === 'asc' ? dateA - dateB : dateB - dateA;
        });
    }

    console.log('Отсортированные ордера:', sortedOrders);

    sortedOrders.forEach(order => {
        console.log('Обработка ордера:', order);
        
        const tr = document.createElement('tr');
        
        // Форматируем дату
        let formattedDate = 'Неизвестно';
        try {
            if (order.created_at) {
                const date = new Date(order.created_at);
                formattedDate = date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
            }
        } catch (e) {
            console.error('Ошибка форматирования даты:', e);
        }
        
        // Форматируем цену
        let formattedPrice = 'Неизвестно';
        try {
            if (order.price) {
                formattedPrice = new Intl.NumberFormat('ru-RU', {
                    style: 'currency',
                    currency: 'USD',
                    minimumFractionDigits: 2
                }).format(order.price);
            }
        } catch (e) {
            console.error('Ошибка форматирования цены:', e);
            formattedPrice = `${order.price || 0} USD`;
        }
        
        // Определяем тип ордера
        const orderType = order.type === 'buy' ? 'Покупка' : 'Продажа';
        const typeClass = order.type === 'buy' ? 'success' : 'danger';
        
        tr.innerHTML = `
            <td>${order.id || 'Неизвестно'}</td>
            <td>${order.username || order.user_id || 'Неизвестно'}</td>
            <td>${formattedDate}</td>
            <td>${order.symbol || 'Неизвестно'}</td>
            <td><span class="status-badge ${typeClass}">${orderType}</span></td>
            <td>${formattedPrice}</td>
            <td>${order.amount || 0}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn move-up-btn" data-id="${order.id}" title="Поднять в списке">
                        <i class="fas fa-arrow-up"></i>
                    </button>
                    <button class="action-btn move-down-btn" data-id="${order.id}" title="Опустить в списке">
                        <i class="fas fa-arrow-down"></i>
                    </button>
                    <button class="action-btn close-btn" data-id="${order.id}" title="Закрыть ордер">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Добавляем обработчики событий для кнопок действий
    document.querySelectorAll('.action-btn.move-up-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const orderId = btn.dataset.id;
            console.log('Нажата кнопка поднятия для ордера ID:', orderId);
            moveOrderUp(orderId);
        });
    });
    
    document.querySelectorAll('.action-btn.move-down-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const orderId = btn.dataset.id;
            console.log('Нажата кнопка опускания для ордера ID:', orderId);
            moveOrderDown(orderId);
        });
    });
    
    document.querySelectorAll('.action-btn.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const orderId = btn.dataset.id;
            console.log('Нажата кнопка закрытия для ордера ID:', orderId);
            closeOrder(orderId);
        });
    });
}

// Добавляем переменные для сортировки
let currentSortField = 'date';
let currentSortOrder = 'desc';

// Функция для установки сортировки
function setSorting(field) {
    if (field === currentSortField) {
        // Меняем порядок сортировки
        currentSortOrder = currentSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
        // Устанавливаем новое поле сортировки
        currentSortField = field;
        currentSortOrder = 'asc';
    }
    
    // Обновляем UI с новой сортировкой
    loadOrders();
    
    // Обновляем индикаторы сортировки
    updateSortIndicators();
}

// Функция для обновления индикаторов сортировки
function updateSortIndicators() {
    // Удаляем все индикаторы сортировки
    document.querySelectorAll('th .sort-indicator').forEach(el => el.remove());
    
    // Добавляем индикатор к текущему полю сортировки
    const th = document.querySelector(`th[data-sort="${currentSortField}"]`);
    if (th) {
        const indicator = document.createElement('span');
        indicator.className = 'sort-indicator';
        indicator.innerHTML = currentSortOrder === 'asc' ? ' ↑' : ' ↓';
        th.appendChild(indicator);
    }
}
