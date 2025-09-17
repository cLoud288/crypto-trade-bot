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
    
    stats.payment_systems.forEach(system => {
        const count = system.count || 0;
        const amount = system.amount || 0;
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

// Загрузка финансовой статистики
async function loadFinanceStats() {
    console.log('Загрузка финансовой статистики');
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/admin/statistic', {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        if (response.status === 401) {
            localStorage.removeItem('adminToken');
            showStatus('Необходима авторизация', true);
            // sleep 1 sec for user can read message
            await new Promise(resolve => setTimeout(resolve, 1000));
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка загрузки статистики');
        }
        e

        const stats = await response.json();
        console.log('Полученная статистика:', stats);
        
        // Обновляем UI с полученными данными
        updateFinanceStats(stats);
        updatePaymentSystemsStats(stats);
        
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Форматирование денежной суммы
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

// Обновление финансовой статистики
function updateFinanceStats(stats) {
    // Обновляем основные показатели
    document.getElementById('totalDeposits').textContent = formatMoney(stats.deposits_total_amount || 0);
    document.getElementById('depositsCount').textContent = stats.deposits_count || 0;
    
    document.getElementById('totalWithdrawals').textContent = formatMoney(stats.withdrawals_total_amount || 0);
    document.getElementById('withdrawalsCount').textContent = stats.withdrawals_count || 0;
    
    document.getElementById('newUsers').textContent = stats.users_count || 0;
    document.getElementById('activeUsers').textContent = stats.active_users_count || Math.round((stats.users_count || 0) * 0.5);
    
    document.getElementById('ordersCount').textContent = stats.orders_count || 0;
    document.getElementById('activeOrdersCount').textContent = stats.active_orders_count || 0;
    
    // Обновляем грязный и чистый доход
    const depositsAmount = stats.deposits_total_amount || 0;
    const withdrawalsAmount = stats.withdrawals_total_amount || 0;
    const grossIncome = depositsAmount - withdrawalsAmount;
    
    document.getElementById('grossIncome').textContent = formatMoney(grossIncome);
    document.getElementById('netIncome').textContent = formatMoney(stats.net_income || 0);
    
    // Обновляем время последнего обновления
    const now = new Date();
    document.getElementById('lastUpdated').textContent = `Последнее обновление: ${now.toLocaleTimeString()}`;
} 