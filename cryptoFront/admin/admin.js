// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Получение initData
function getInitData() {
    // Проверяем наличие WebApp
    if (!window.Telegram || !window.Telegram.WebApp) {
        return null;
    }

    // Получаем все параметры из WebApp
    const webAppData = {
        query_id: tg.initDataUnsafe?.query_id,
        user: tg.initDataUnsafe?.user,
        auth_date: tg.initDataUnsafe?.auth_date,
        hash: tg.initDataUnsafe?.hash,
        signature: tg.initDataUnsafe?.signature
    };

    // Если есть сырые данные инициализации, используем их
    if (tg.initData) {
        return tg.initData;
    }

    // Иначе создаем строку параметров как в URL
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(webAppData)) {
        if (value) {
            if (typeof value === 'object') {
                params.append(key, JSON.stringify(value));
            } else {
                params.append(key, value.toString());
            }
        }
    }

    return params.toString();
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

// Проверка доступа администратора
function checkAdminAccess() {
    // TODO: Добавить проверку через API
    return true;
}

// Изменим базовый URL для API
const API_BASE_URL = '/api'; // Было '/api/admin'

// Функция для обработки ответов API
async function handleApiResponse(response) {
    console.log('1')
    if (response.status === 401) {
        // Если получаем 403, значит токен истек или недействителен
        localStorage.removeItem('adminToken'); // Удаляем старый токен
        window.location.href = 'login.html'; // Редирект на страницу логина
        return null;
    }
    
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Неизвестная ошибка' }));
        showStatus(errorData.message || 'Ошибка при выполнении запроса', true);
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
}

// Функция для получения статистики
async function getStatistics(startDate, endDate) {
    try {
        const response = await fetch(`${API_BASE_URL}/statistic?start_date=${startDate}&end_date=${endDate}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${getToken()}`
            }
        });
        
        return await handleApiResponse(response);
    } catch (error) {
        console.error('Error fetching statistics:', error);
        throw error;
    }
}

// Загрузка статистики
async function loadStatistics(startDate, endDate) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Формируем параметры запроса
        let url = `${API_BASE_URL}/statistic`;
        if (startDate && endDate) {
            url += `?start_date=${startDate}&end_date=${endDate}`;
        }

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const responseData = await handleApiResponse(response);
        if (!responseData) return;

        console.log('API Response:', responseData);
        console.log('Payment stats:', responseData.payment_gateways_stats);

        updateStatistics(responseData);
        
        // Обновляем время последнего обновления
        const lastUpdated = document.getElementById('lastUpdated');
        if (lastUpdated) {
            const now = new Date();
            lastUpdated.textContent = `Последнее обновление: ${now.toLocaleTimeString()}`;
        }

        // Явно вызываем функции обновления с данными из ответа
        updatePaymentStats(responseData.payment_gateways_stats || []);
        updateOrderStats(responseData.order_stats || []);
    } catch (error) {
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Обновление статистики
function updateStatistics(stats) {
    try {
        console.log('Обновление статистики:', stats);
        
        // Депозиты
        const depositsValue = document.querySelector('#totalDeposits');
        if (depositsValue) depositsValue.textContent = formatMoney(stats.deposits_total_amount || 0);
        
        const depositsCount = document.querySelector('#depositsCount');
        if (depositsCount) depositsCount.textContent = stats.deposits_count || 0;
        
        // Выводы
        const withdrawalsValue = document.querySelector('#totalWithdrawals');
        if (withdrawalsValue) withdrawalsValue.textContent = formatMoney(stats.withdrawals_total_amount || 0);
        
        const withdrawalsCount = document.querySelector('#withdrawalsCount');
        if (withdrawalsCount) withdrawalsCount.textContent = stats.withdrawals_count || 0;
        
        // Пользователи
        const newUsers = document.querySelector('#newUsers');
        if (newUsers) newUsers.textContent = stats.users_count || 0;
        
        // Активные пользователи (предположим, что это 50% от новых)
        const activeUsers = document.querySelector('#activeUsers');
        if (activeUsers) activeUsers.textContent = Math.round((stats.users_count || 0) * 0.5);
        
        // Ордера
        const ordersCount = document.querySelector('#ordersCount');
        if (ordersCount) ordersCount.textContent = stats.orders_count || 0;
        
        // Активные ордера (получаем из статистики по ордерам)
        let activeOrdersCount = 0;
        if (stats.order_stats && Array.isArray(stats.order_stats)) {
            stats.order_stats.forEach(stat => {
                activeOrdersCount += stat.count || 0;
            });
        }
        
        const activeOrdersCountElement = document.querySelector('#activeOrdersCount');
        if (activeOrdersCountElement) activeOrdersCountElement.textContent = activeOrdersCount;
        
        // Грязный доход (депозиты - выводы)
        const depositsAmount = stats.deposits_total_amount || 0;
        const withdrawalsAmount = stats.withdrawals_total_amount || 0;
        const grossIncome = depositsAmount - withdrawalsAmount;
        
        const grossIncomeElement = document.querySelector('#grossIncome');
        if (grossIncomeElement) grossIncomeElement.textContent = formatMoney(grossIncome);
        
        // Чистый доход (получаем с бэкенда)
        const netIncomeElement = document.querySelector('#netIncome');
        if (netIncomeElement) netIncomeElement.textContent = formatMoney(stats.net_income || 0);
        
        // Обновляем таблицу статистики по платежным системам
        updatePaymentStats(stats.payment_gateways_stats || []);
        
        // Обновляем таблицу статистики по ордерам
        updateOrderStats(stats.order_stats || []);
    } catch (error) {
        console.error('Ошибка при обновлении статистики:', error);
    }
}

// Обновление статистики по платежным системам
function updatePaymentStats(paymentStats) {
    console.log('Обновление статистики платежных систем:', paymentStats);
    
    const container = document.getElementById('paymentSystemsStats');
    if (!container) {
        console.error('Контейнер для статистики платежных систем не найден');
        return;
    }
    
    let html = `
        <table class="data-table">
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
    
    let totalCount = 0;
    let totalAmount = 0;
    let totalFee = 0;
    let totalTotal = 0;
    
    paymentStats.forEach(system => {
        const count = system.count || 0;
        // Используем total_amount вместо amount, так как это поле приходит с сервера
        const amount = system.total_amount || 0;
        const fee = system.fee || 0;
        const total = amount + fee;
        
        totalCount += count;
        totalAmount += amount;
        totalFee += fee;
        totalTotal += total;
        
        html += `
            <tr>
                <td>${system.name || 'Неизвестно'}</td>
                <td>${count}</td>
                <td>${formatMoney(amount)} $</td>
                <td>${formatMoney(fee)} $</td>
                <td>${formatMoney(total)} $</td>
            </tr>
        `;
    });
    
    // Добавляем строку с итогами
    html += `
            <tr class="total-row">
                <td><strong>Итого</strong></td>
                <td><strong>${totalCount}</strong></td>
                <td><strong>${formatMoney(totalAmount)} $</strong></td>
                <td><strong>${formatMoney(totalFee)} $</strong></td>
                <td><strong>${formatMoney(totalTotal)} $</strong></td>
            </tr>
        </tbody>
    </table>
    `;
    
    container.innerHTML = html;
}

// Обновление статистики по ордерам
function updateOrderStats(orderStats) {
    try {
        const tbody = document.getElementById('ordersStats');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (!Array.isArray(orderStats) || orderStats.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Нет данных</td></tr>';
            return;
        }
        
        orderStats.forEach(stat => {
            const row = document.createElement('tr');
            
            // Проверяем, что name не пустой, иначе используем дефолтное значение
            const orderType = stat.name || 'Неизвестно';
            
            // Профит для платформы - это сколько пользователи ушли в минус
            // Если amount_in > amount_out, то пользователи потеряли деньги, и это наш профит
            const profit = stat.amount_in - stat.amount_out || 0;
            const profitClass = profit > 0 ? 'profit-positive' : (profit < 0 ? 'profit-negative' : '');
            
            row.innerHTML = `
                <td>${orderType}</td>
                <td>${stat.count || 0}</td>
                <td>$ ${formatMoney(stat.amount_in || 0)}</td>
                <td>$ ${formatMoney(stat.amount_out || 0)}</td>
                <td class="${profitClass}">$ ${formatMoney(profit)}</td>
            `;
            
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Ошибка при обновлении статистики ордеров:', error);
    }
}

// Форматирование денежных сумм
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

// Инициализация дат
function initializeDates() {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - 30); // За последние 30 дней

    document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
    document.getElementById('endDate').value = today.toISOString().split('T')[0];
}

// Обработчики событий
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    initializeDates();

    const applyRange = document.querySelector('.apply-range');
    applyRange.addEventListener('click', () => {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        if (startDate && endDate) {
            const startDateTime = new Date(startDate);
            startDateTime.setUTCHours(0, 0, 0, 0);
            
            const endDateTime = new Date(endDate);
            endDateTime.setUTCHours(23, 59, 59, 999);
            
            loadStatistics(startDateTime.toISOString(), endDateTime.toISOString());
        }
    });

    // Обработчик для кнопки обновления статистики
    const refreshBtn = document.getElementById('refreshStats');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            const startDate = document.getElementById('startDate').value;
            const endDate = document.getElementById('endDate').value;
            if (startDate && endDate) {
                const startDateTime = new Date(startDate);
                startDateTime.setUTCHours(0, 0, 0, 0);
                
                const endDateTime = new Date(endDate);
                endDateTime.setUTCHours(23, 59, 59, 999);
                
                loadStatistics(startDateTime.toISOString(), endDateTime.toISOString());
            } else {
                loadStatistics();
            }
        });
    }
    
    // Автоматическое обновление статистики каждые 5 минут
    setInterval(() => {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        if (startDate && endDate) {
            const startDateTime = new Date(startDate);
            startDateTime.setUTCHours(0, 0, 0, 0);
            
            const endDateTime = new Date(endDate);
            endDateTime.setUTCHours(23, 59, 59, 999);
            
            loadStatistics(startDateTime.toISOString(), endDateTime.toISOString());
        } else {
            loadStatistics();
        }
    }, 300000); // 5 минут = 300000 миллисекунд

    // Загрузка начальной статистики
    loadStatistics();

    // Добавляем обработчик для кнопки отладки JWT
    const jwtDebugBtn = document.getElementById('jwtDebugBtn');
    if (jwtDebugBtn) {
        jwtDebugBtn.addEventListener('click', showJwtDebugInfo);
    }
});

// Добавляем функцию для отображения JWT токена
function showJwtDebugInfo() {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        showStatus('Токен не найден', true);
        return;
    }
    
    try {
        // Разделяем JWT на части
        const parts = token.split('.');
        if (parts.length !== 3) {
            showStatus('Неверный формат токена', true);
            return;
        }
        
        // Декодируем заголовок и полезную нагрузку
        const header = JSON.parse(atob(parts[0]));
        const payload = JSON.parse(atob(parts[1]));
        
        // Создаем модальное окно для отображения информации о токене
        const modal = document.createElement('div');
        modal.className = 'jwt-debug-modal';
        modal.innerHTML = `
            <div class="jwt-debug-content">
                <div class="jwt-debug-header">
                    <h2>Отладка JWT токена</h2>
                    <button class="jwt-debug-close">&times;</button>
                </div>
                <div class="jwt-debug-body">
                    <div class="jwt-section">
                        <h3>Токен</h3>
                        <div class="jwt-token-display">
                            <div class="jwt-part header">${parts[0]}</div>
                            <div class="jwt-part payload">${parts[1]}</div>
                            <div class="jwt-part signature">${parts[2]}</div>
                        </div>
                        <button class="copy-token">Копировать токен</button>
                    </div>
                    <div class="jwt-section">
                        <h3>Заголовок</h3>
                        <pre>${JSON.stringify(header, null, 2)}</pre>
                    </div>
                    <div class="jwt-section">
                        <h3>Полезная нагрузка</h3>
                        <pre>${JSON.stringify(payload, null, 2)}</pre>
                    </div>
                    <div class="jwt-section">
                        <h3>Срок действия</h3>
                        <div class="jwt-expiry">
                            ${payload.exp ? new Date(payload.exp * 1000).toLocaleString() : 'Не указан'}
                        </div>
                        <div class="jwt-expiry-status ${payload.exp && payload.exp * 1000 > Date.now() ? 'valid' : 'expired'}">
                            ${payload.exp && payload.exp * 1000 > Date.now() ? 'Действителен' : 'Истек'}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Добавляем стили для модального окна
        const style = document.createElement('style');
        style.textContent = `
            .jwt-debug-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.7);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 9999;
            }
            
            .jwt-debug-content {
                background-color: #1e2430;
                border-radius: 8px;
                width: 90%;
                max-width: 800px;
                max-height: 90vh;
                overflow-y: auto;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            }
            
            .jwt-debug-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 15px 20px;
                border-bottom: 1px solid #2c3e50;
            }
            
            .jwt-debug-header h2 {
                margin: 0;
                color: #ffffff;
                font-size: 20px;
            }
            
            .jwt-debug-close {
                background: none;
                border: none;
                color: #ffffff;
                font-size: 24px;
                cursor: pointer;
            }
            
            .jwt-debug-body {
                padding: 20px;
            }
            
            .jwt-section {
                margin-bottom: 20px;
                padding: 15px;
                background-color: #2c3e50;
                border-radius: 6px;
            }
            
            .jwt-section h3 {
                margin-top: 0;
                margin-bottom: 10px;
                color: #ffffff;
                font-size: 16px;
            }
            
            .jwt-section pre {
                margin: 0;
                padding: 10px;
                background-color: #1e2430;
                border-radius: 4px;
                color: #e74c3c;
                overflow-x: auto;
                font-family: monospace;
            }
            
            .jwt-token-display {
                display: flex;
                margin-bottom: 10px;
                overflow-x: auto;
                background-color: #1e2430;
                border-radius: 4px;
                padding: 10px;
            }
            
            .jwt-part {
                font-family: monospace;
                padding: 5px;
                word-break: break-all;
            }
            
            .jwt-part.header {
                color: #3498db;
            }
            
            .jwt-part.payload {
                color: #2ecc71;
            }
            
            .jwt-part.signature {
                color: #e74c3c;
            }
            
            .copy-token {
                background-color: #3498db;
                color: white;
                border: none;
                padding: 8px 15px;
                border-radius: 4px;
                cursor: pointer;
                margin-top: 10px;
            }
            
            .jwt-expiry {
                font-size: 16px;
                margin-bottom: 5px;
                color: #ffffff;
            }
            
            .jwt-expiry-status {
                display: inline-block;
                padding: 5px 10px;
                border-radius: 4px;
                font-weight: bold;
            }
            
            .jwt-expiry-status.valid {
                background-color: #2ecc71;
                color: #ffffff;
            }
            
            .jwt-expiry-status.expired {
                background-color: #e74c3c;
                color: #ffffff;
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(modal);
        
        // Добавляем обработчики событий
        const closeButton = modal.querySelector('.jwt-debug-close');
        closeButton.addEventListener('click', () => {
            modal.remove();
            style.remove();
        });
        
        // Закрытие по клику вне модального окна
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                style.remove();
            }
        });
        
        // Копирование токена
        const copyButton = modal.querySelector('.copy-token');
        copyButton.addEventListener('click', () => {
            navigator.clipboard.writeText(token)
                .then(() => {
                    copyButton.textContent = 'Скопировано!';
                    setTimeout(() => {
                        copyButton.textContent = 'Копировать токен';
                    }, 2000);
                })
                .catch(err => {
                    console.error('Ошибка при копировании токена:', err);
                    showStatus('Ошибка при копировании токена', true);
                });
        });
        
    } catch (error) {
        console.error('Ошибка при декодировании токена:', error);
        showStatus(`Ошибка при декодировании токена: ${error.message}`, true);
    }
}
