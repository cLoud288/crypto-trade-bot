// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Получение ID пользователя из URL
function getUserIdFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
}

// Загрузка данных профиля пользователя
async function loadUserProfile() {
    try {
        const userId = getUserIdFromUrl();
        if (!userId) {
            showStatus('ID пользователя не указан', true);
            return;
        }

        const token = localStorage.getItem('adminToken');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }

        console.log(`Загрузка профиля пользователя с ID: ${userId}`);

        // Используем другой эндпоинт API
        const response = await fetch(`/api/all_users?page_id=0&page_size=100`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки пользователей');
        }

        const data = await response.json();
        
        // Находим пользователя по ID
        const userData = data.users.find(user => user.id == userId);
        
        if (!userData) {
            throw new Error('Пользователь не найден');
        }
        
        console.log('Данные пользователя получены:', userData);
        
        // Обновляем данные дохода пользователя
        const userIncomeElement = document.getElementById('userIncome');
        if (userIncomeElement) {
            console.log(userData)
            userIncomeElement.textContent = `${formatMoney(userData.income || 0)} $`;
        }
        
        updateProfileUI(userData);
        
        // Загружаем историю входов
        loadLoginHistory(userId);
        
        // Загружаем депозиты пользователя
        loadUserDeposits(userId);
        
        // Загружаем выводы пользователя
        loadUserWithdrawals(userId);
        
        // Загружаем ордера пользователя
        loadUserOrders(userId);
        
        // Обновляем кнопку блокировки в зависимости от статуса пользователя
        updateBlockButton(userData.is_blocked);
        
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Обновление UI профиля пользователя
function updateProfileUI(userData) {
    console.log('Обновление UI профиля с данными:', userData);
    
    // Обновляем основную информацию
    document.getElementById('profileName').textContent = `${userData.fname || ''} ${userData.lname || ''}`.trim() || 'Без имени';
    document.getElementById('profileUsername').textContent = userData.username ? `@${userData.username}` : 'Нет никнейма';
    
    // Обновляем ID и TG ID
    const profileIdElement = document.getElementById('profileId');
    if (profileIdElement) {
        profileIdElement.textContent = `ID: ${userData.id || '-'}`;
    }
    
    const profileTgIdElement = document.getElementById('profileTgId');
    if (profileTgIdElement) {
        profileTgIdElement.textContent = `TG ID: ${userData.tg_id || '-'}`;
    }
    
    // Устанавливаем аватар (первую букву имени или никнейма)
    const avatarElement = document.getElementById('profileAvatar');
    const firstLetter = (userData.fname || userData.username || 'U').charAt(0).toUpperCase();
    avatarElement.textContent = firstLetter;
    
    // Обновляем статистику
    document.getElementById('balanceRub').textContent = `${formatMoney(userData.rub_balance || 0)} ₽`;
    
    // Если есть total_balance, отображаем его
    if (document.getElementById('balanceTotal')) {
        document.getElementById('balanceTotal').textContent = `${formatMoney(userData.total_balance || 0)} $`;
    }
    
    document.getElementById('registrationDate').textContent = formatDate(userData.created_on || userData.created_at);
    document.getElementById('lastActivity').textContent = formatDateTime(userData.last_login);
    
    // Обновляем статус верификации
    updateVerificationStatus(userData);
    
    // Обновляем кнопки действий
    updateActionButtons(userData);
}

// Обновление статуса верификации
function updateVerificationStatus(userData) {
    // Телефон
    const phoneVerification = document.getElementById('phoneVerification');
    const phoneValue = document.getElementById('phoneValue');
    
    if (userData.phone) {
        phoneVerification.classList.add('verified');
        phoneVerification.classList.remove('not-verified');
        phoneVerification.querySelector('.verification-title').classList.add('verified');
        phoneVerification.querySelector('.verification-title').classList.remove('not-verified');
        phoneValue.textContent = userData.phone;
    } else {
        phoneVerification.classList.add('not-verified');
        phoneVerification.classList.remove('verified');
        phoneVerification.querySelector('.verification-title').classList.add('not-verified');
        phoneVerification.querySelector('.verification-title').classList.remove('verified');
        phoneValue.textContent = 'Не верифицирован';
    }
    
    // ВКонтакте
    const vkVerification = document.getElementById('vkVerification');
    const vkValue = document.getElementById('vkValue');
    
    if (userData.vk_linked) {
        vkVerification.classList.add('verified');
        vkVerification.classList.remove('not-verified');
        vkVerification.querySelector('.verification-title').classList.add('verified');
        vkVerification.querySelector('.verification-title').classList.remove('not-verified');
        vkValue.textContent = 'Подключен';
    } else {
        vkVerification.classList.add('not-verified');
        vkVerification.classList.remove('verified');
        vkVerification.querySelector('.verification-title').classList.add('not-verified');
        vkVerification.querySelector('.verification-title').classList.remove('verified');
        vkValue.textContent = 'Не подключен';
    }
    
    // Паспорт
    const passportVerification = document.getElementById('passportVerification');
    const passportValue = document.getElementById('passportValue');
    
    if (userData.is_verificated) {
        passportVerification.classList.add('verified');
        passportVerification.classList.remove('not-verified');
        passportVerification.querySelector('.verification-title').classList.add('verified');
        passportVerification.querySelector('.verification-title').classList.remove('not-verified');
        passportValue.textContent = userData.passport === 'VERIFIED' ? 'Верифицирован' : userData.passport;
    } else {
        passportVerification.classList.add('not-verified');
        passportVerification.classList.remove('verified');
        passportVerification.querySelector('.verification-title').classList.add('not-verified');
        passportVerification.querySelector('.verification-title').classList.remove('verified');
        passportValue.textContent = 'Не верифицирован';
    }
}

// Обновление кнопок действий
function updateActionButtons(userData) {
    const blockBtn = document.getElementById('blockUserBtn');
    const verifyBtn = document.getElementById('verifyUserBtn');
    const changeBalanceBtn = document.getElementById('changeBalanceBtn');
    
    // Удаляем существующие обработчики событий
    if (blockBtn) {
        const newBlockBtn = blockBtn.cloneNode(true);
        blockBtn.parentNode.replaceChild(newBlockBtn, blockBtn);
        
        if (userData.is_blocked) {
            newBlockBtn.textContent = 'Разблокировать';
            newBlockBtn.classList.remove('block-btn');
            newBlockBtn.classList.add('unblock-btn');
            newBlockBtn.innerHTML = '<i class="fas fa-unlock"></i> Разблокировать';
        } else {
            newBlockBtn.textContent = 'Заблокировать';
            newBlockBtn.classList.remove('unblock-btn');
            newBlockBtn.classList.add('block-btn');
            newBlockBtn.innerHTML = '<i class="fas fa-ban"></i> Заблокировать';
        }
        
        newBlockBtn.addEventListener('click', () => toggleBlockUser(userData.id, !userData.is_blocked));
    }
    
    if (verifyBtn) {
        const newVerifyBtn = verifyBtn.cloneNode(true);
        verifyBtn.parentNode.replaceChild(newVerifyBtn, verifyBtn);
        
        if (userData.is_verificated) {
            newVerifyBtn.disabled = true;
            newVerifyBtn.innerHTML = '<i class="fas fa-check-circle"></i> Верифицирован';
            newVerifyBtn.style.opacity = '0.7';
            newVerifyBtn.style.cursor = 'not-allowed';
        } else {
            newVerifyBtn.innerHTML = '<i class="fas fa-user-check"></i> Верифицировать';
            newVerifyBtn.addEventListener('click', () => verifyUser(userData.id));
        }
    }
    
    // Кнопка изменения баланса
    if (changeBalanceBtn) {
        const newChangeBalanceBtn = changeBalanceBtn.cloneNode(true);
        changeBalanceBtn.parentNode.replaceChild(newChangeBalanceBtn, changeBalanceBtn);
        newChangeBalanceBtn.innerHTML = '<i class="fas fa-wallet"></i> Изменить баланс';
        newChangeBalanceBtn.addEventListener('click', () => showBalanceModal(userData.id));
    }
}

// Загрузка транзакций пользователя
async function loadUserTransactions(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch(`/api/users/${userId}/trades/?page_id=0&page_size=10`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки транзакций');
        }
        
        const transactionsData = await response.json();
        updateTransactionsUI(transactionsData.orders);
    } catch (error) {
        console.error('Ошибка загрузки транзакций:', error);
        document.getElementById('transactionList').innerHTML = `
            <div class="error-message">Ошибка загрузки транзакций: ${error.message}</div>
        `;
    }
}

// Обновление UI транзакций
function updateTransactionsUI(transactions) {
    const transactionList = document.getElementById('transactionList');
    
    if (!transactions || transactions.length === 0) {
        transactionList.innerHTML = '<div class="empty-state">Нет транзакций</div>';
        return;
    }
    
    let html = '';
    
    transactions.forEach(transaction => {
        const isPositive = transaction.profit > 0;
        const profitClass = isPositive ? 'positive' : 'negative';
        
        html += `
            <div class="transaction-item">
                <div class="transaction-icon ${profitClass}">
                    <i class="icon-${isPositive ? 'profit' : 'loss'}"></i>
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">
                        ${transaction.trade} ${transaction.currency}
                    </div>
                    <div class="transaction-date">
                        ${formatDateTime(transaction.opened_at)}
                    </div>
                </div>
                <div class="transaction-amount ${profitClass}">
                    ${formatMoney(transaction.profit)} $
                </div>
            </div>
        `;
    });
    
    transactionList.innerHTML = html;
}

// Загрузка истории входов
async function loadLoginHistory(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        console.log(`Загрузка истории входов для пользователя с ID: ${userId}`);
        
        // Показываем индикатор загрузки
        const loginHistoryList = document.getElementById('loginHistoryList');
        loginHistoryList.innerHTML = '<div class="loading">Загрузка истории входов...</div>';
        
        const response = await fetch(`/api/users/${userId}/login-history?page_id=0&page_size=20`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки истории входов');
        }
        
        const data = await response.json();
        console.log('История входов получена:', data);
        
        // Проверяем структуру данных
        let loginHistory = [];
        if (Array.isArray(data)) {
            loginHistory = data;
        } else if (data.login_history && Array.isArray(data.login_history)) {
            loginHistory = data.login_history;
        } else {
            console.warn('Неожиданная структура данных истории входов:', data);
        }
        
        updateLoginHistoryUI(loginHistory);
    } catch (error) {
        console.error('Ошибка загрузки истории входов:', error);
        document.getElementById('loginHistoryList').innerHTML = `
            <div class="error-message">Ошибка загрузки истории входов: ${error.message}</div>
        `;
    }
}

// Функция для сокращения информации об устройстве
function getDeviceInfo(userAgent) {
    if (!userAgent) return 'Неизвестное устройство';
    
    // Определяем операционную систему
    let os = 'Неизвестная ОС';
    if (userAgent.includes('Windows')) {
        os = 'Windows';
    } else if (userAgent.includes('Mac OS')) {
        os = 'macOS';
    } else if (userAgent.includes('iPhone')) {
        os = 'iOS';
    } else if (userAgent.includes('iPad')) {
        os = 'iPadOS';
    } else if (userAgent.includes('Android')) {
        os = 'Android';
    } else if (userAgent.includes('Linux')) {
        os = 'Linux';
    }
    
    // Определяем браузер
    let browser = 'Неизвестный браузер';
    if (userAgent.includes('Chrome')) {
        browser = 'Chrome';
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
        browser = 'Safari';
    } else if (userAgent.includes('Firefox')) {
        browser = 'Firefox';
    } else if (userAgent.includes('Edge')) {
        browser = 'Edge';
    }
    
    return `${os} / ${browser}`;
}

// Функция для определения типа устройства и возврата соответствующей иконки
function getDeviceIcon(userAgent) {
    if (!userAgent) return 'icon-device';
    
    if (userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('iOS')) {
        return 'icon-apple';
    } else if (userAgent.includes('Android')) {
        return 'icon-android';
    } else if (userAgent.includes('Windows')) {
        return 'icon-windows';
    } else if (userAgent.includes('Mac OS')) {
        return 'icon-apple';
    } else if (userAgent.includes('Linux')) {
        return 'icon-linux';
    }
    
    return 'icon-device';
}

// Функция для форматирования IP-адреса
function formatIP(ip) {
    if (!ip || ip === 'Неизвестный IP') return 'Неизвестный IP';
    
    // Проверяем, является ли IP локальным
    if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.16.') || ip === '127.0.0.1') {
        return `<span class="local-ip">${ip}</span>`;
    }
    
    return ip;
}

// Обновление UI истории входов
function updateLoginHistoryUI(loginHistory) {
    const loginHistoryList = document.getElementById('loginHistoryList');
    
    if (!loginHistory || loginHistory.length === 0) {
        loginHistoryList.innerHTML = '<div class="empty-state">Нет истории входов</div>';
        return;
    }
    
    // Добавляем элементы управления для сортировки и фильтрации
    let controlsHtml = `
        <div class="login-history-controls">
            <div class="login-history-filter">
                <input type="text" id="loginHistoryFilter" placeholder="Поиск по IP или устройству" class="filter-input">
            </div>
            <div class="login-history-sort">
                <select id="loginHistorySort" class="sort-select">
                    <option value="date-desc">Сначала новые</option>
                    <option value="date-asc">Сначала старые</option>
                </select>
            </div>
        </div>
    `;
    
    // Сортируем историю по дате (новые сверху)
    loginHistory.sort((a, b) => {
        const dateA = new Date(a.created_at || a.login_time);
        const dateB = new Date(b.created_at || b.login_time);
        return dateB - dateA;
    });
    
    let itemsHtml = '';
    
    loginHistory.forEach(login => {
        const date = formatDateTime(login.created_at || login.login_time);
        const deviceInfo = getDeviceInfo(login.device_info || login.user_agent);
        const ip = login.ip || 'Неизвестный IP';
        const deviceIcon = getDeviceIcon(login.device_info || login.user_agent);
        const formattedIP = formatIP(ip);
        
        itemsHtml += `
            <div class="login-item" data-ip="${ip}" data-device="${deviceInfo}">
                <div class="login-icon">
                    <i class="${deviceIcon}"></i>
                </div>
                <div class="login-info">
                    <div class="login-date">${date}</div>
                    <div class="login-device">${deviceInfo}</div>
                </div>
                <div class="login-ip">${formattedIP}</div>
            </div>
        `;
    });
    
    loginHistoryList.innerHTML = controlsHtml + itemsHtml;
    
    // Добавляем обработчики событий для фильтрации и сортировки
    const filterInput = document.getElementById('loginHistoryFilter');
    if (filterInput) {
        filterInput.addEventListener('input', filterLoginHistory);
    }
    
    const sortSelect = document.getElementById('loginHistorySort');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortLoginHistory);
    }
}

// Функция для фильтрации истории входов
function filterLoginHistory() {
    const filterValue = document.getElementById('loginHistoryFilter').value.toLowerCase();
    const loginItems = document.querySelectorAll('.login-item');
    
    loginItems.forEach(item => {
        const ip = item.dataset.ip.toLowerCase();
        const device = item.dataset.device.toLowerCase();
        
        if (ip.includes(filterValue) || device.includes(filterValue)) {
            item.style.display = '';
        } else {
            item.style.display = 'none';
        }
    });
}

// Функция для сортировки истории входов
function sortLoginHistory() {
    const sortValue = document.getElementById('loginHistorySort').value;
    const loginHistoryList = document.getElementById('loginHistoryList');
    const loginItems = Array.from(document.querySelectorAll('.login-item'));
    
    loginItems.sort((a, b) => {
        const dateA = new Date(a.querySelector('.login-date').textContent);
        const dateB = new Date(b.querySelector('.login-date').textContent);
        
        if (sortValue === 'date-asc') {
            return dateA - dateB;
        } else {
            return dateB - dateA;
        }
    });
    
    // Удаляем текущие элементы
    loginItems.forEach(item => item.remove());
    
    // Добавляем отсортированные элементы
    const controlsElement = document.querySelector('.login-history-controls');
    loginItems.forEach(item => {
        loginHistoryList.appendChild(item);
    });
    
    // Перемещаем элементы управления в начало
    if (controlsElement) {
        loginHistoryList.insertBefore(controlsElement, loginHistoryList.firstChild);
    }
}

// Загрузка балансов криптовалют
async function loadCryptoBalances(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        // Здесь должен быть запрос к API для получения балансов криптовалют
        // Пока используем заглушку
        const balances = {
            'BTC': 0.0012,
            'ETH': 0.05,
            'USDT': 100
        };
        
        updateCryptoBalancesUI(balances);
    } catch (error) {
        console.error('Ошибка загрузки балансов:', error);
        document.getElementById('cryptoBalancesList').innerHTML = `
            <div class="error-message">Ошибка загрузки балансов: ${error.message}</div>
        `;
    }
}

// Обновление UI балансов криптовалют
function updateCryptoBalancesUI(balances) {
    const cryptoBalancesList = document.getElementById('cryptoBalancesList');
    
    if (!balances || Object.keys(balances).length === 0) {
        cryptoBalancesList.innerHTML = '<div class="empty-state">Нет балансов криптовалют</div>';
        return;
    }
    
    let html = '<div class="crypto-balances-grid">';
    
    for (const [currency, amount] of Object.entries(balances)) {
        html += `
            <div class="crypto-balance-item">
                <div class="crypto-balance-icon">
                    <img src="../images/${currency.toLowerCase()}-logo.png" alt="${currency}" onerror="this.src='../images/crypto-default.png'">
                </div>
                <div class="crypto-balance-info">
                    <div class="crypto-balance-currency">${currency}</div>
                    <div class="crypto-balance-amount">${amount}</div>
                </div>
            </div>
        `;
    }
    
    html += '</div>';
    cryptoBalancesList.innerHTML = html;
}

// Функция для блокировки/разблокировки пользователя
async function toggleBlockUser(userId, block) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        const response = await fetch('/api/blocked_users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: parseInt(userId),
                user_tg_id: false,
                block: block
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка изменения статуса блокировки');
        }
        
        showStatus(`Пользователь #${userId} успешно ${block ? 'заблокирован' : 'разблокирован'}`);
        
        // Перезагружаем профиль
        loadUserProfile();
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Верификация пользователя
async function verifyUser(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        console.log(`Верификация пользователя с ID: ${userId}`);

        const response = await fetch('/api/verificated_users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: parseInt(userId),
                user_tg_id: false,
                passport: "VERIFIED"
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка верификации пользователя');
        }

        showStatus(`Пользователь #${userId} успешно верифицирован`);
        
        // Перезагружаем профиль
        loadUserProfile();
    } catch (error) {
        console.error('Ошибка верификации:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Показать модальное окно изменения баланса
function showBalanceModal(userId) {
    document.getElementById('balanceUserId').value = userId;
    document.getElementById('balanceAmount').value = '';
    document.getElementById('balanceComment').value = '';
    document.getElementById('balanceOperation').value = 'add';
    
    // Показываем модальное окно
    const modal = document.getElementById('balanceModal');
    modal.classList.add('active');
}

// Изменение баланса пользователя
async function adjustBalance() {
    try {
        const userId = document.getElementById('balanceUserId').value.trim();
        const operation = document.getElementById('balanceOperation').value;
        const balanceType = document.getElementById('balanceType').value;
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
        
        // Создаем объект запроса в соответствии с API
        const requestData = {
            user_id: parseInt(userId),
            user_tg_id: false,
            amount: finalAmount,
            is_bonus: balanceType === 'bonus',
            comment: comment || `${balanceType === 'bonus' ? 'Бонус' : 'Изменение баланса'} (${operation})`
        };
        
        console.log('Отправляем запрос:', requestData);
        
        const response = await fetch('/api/change_user_balance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка изменения баланса');
        }
        
        showStatus(`Баланс пользователя #${userId} успешно изменен`);
        closeModal('balanceModal');
        
        // Перезагружаем профиль
        loadUserProfile();
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Закрыть модальное окно
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Функция для отображения статуса операции
function showStatus(message, isError = false) {
    const statusContainer = document.createElement('div');
    statusContainer.className = `status-message ${isError ? 'error' : 'success'}`;
    statusContainer.textContent = message;
    
    document.body.appendChild(statusContainer);
    
    // Анимация появления
    setTimeout(() => {
        statusContainer.classList.add('show');
    }, 10);
    
    // Автоматическое скрытие через 3 секунды
    setTimeout(() => {
        statusContainer.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(statusContainer);
        }, 300);
    }, 3000);
}

// Вспомогательные функции
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

function formatDate(dateString) {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('ru-RU');
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) { // менее минуты
        return 'Только что';
    } else if (diff < 3600000) { // менее часа
        const minutes = Math.floor(diff / 60000);
        return `${minutes} мин. назад`;
    } else if (diff < 86400000) { // менее суток
        const hours = Math.floor(diff / 3600000);
        return `${hours} ч. назад`;
    } else {
        return date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
    }
}

// Настройка вкладок
function setupTabs() {
    const tabs = document.querySelectorAll('.profile-tabs .tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;
            console.log(`Переключение на вкладку: ${tabId}`);
            
            // Удаляем активный класс у всех вкладок
            tabs.forEach(t => t.classList.remove('active'));
            // Добавляем активный класс выбранной вкладке
            tab.classList.add('active');
            
            // Скрываем все контейнеры с содержимым
            tabContents.forEach(content => {
                content.classList.remove('active');
            });
            
            // Показываем выбранный контейнер
            const selectedContent = document.getElementById(tabId);
            if (selectedContent) {
                selectedContent.classList.add('active');
                
                // Загружаем данные для выбранной вкладки
                const userId = getUserIdFromUrl();
                if (userId) {
                    switch(tabId) {
                        case 'login-history':
                            loadLoginHistory(userId);
                            break;
                        case 'deposits':
                            loadUserDeposits(userId);
                            break;
                        case 'withdrawals':
                            loadUserWithdrawals(userId);
                            break;
                        case 'orders':
                            loadUserOrders(userId);
                            break;
                    }
                }
            }
        });
    });
}

// Загрузка депозитов пользователя
async function loadUserDeposits(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        console.log(`Загрузка депозитов для пользователя с ID: ${userId}`);
        
        // Показываем индикатор загрузки
        const depositsTableBody = document.getElementById('depositsTableBody');
        depositsTableBody.innerHTML = '<tr><td colspan="5" class="loading">Загрузка депозитов...</td></tr>';
        
        const response = await fetch(`/api/users/${userId}/deposits/?page_id=0&page_size=50`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки депозитов');
        }
        
        const data = await response.json();
        console.log('Депозиты пользователя получены:', data);
        
        // Проверяем структуру данных
        let deposits = [];
        if (Array.isArray(data)) {
            deposits = data;
        } else if (data.deposits && Array.isArray(data.deposits)) {
            deposits = data.deposits;
        } else {
            console.warn('Неожиданная структура данных депозитов:', data);
        }
        
        updateDepositsUI(deposits);
    } catch (error) {
        console.error('Ошибка загрузки депозитов:', error);
        document.getElementById('depositsTableBody').innerHTML = `
            <tr><td colspan="5" class="error-message">Ошибка загрузки депозитов: ${error.message}</td></tr>
        `;
    }
}

// Обновление UI депозитов
function updateDepositsUI(deposits) {
    const depositsTableBody = document.getElementById('depositsTableBody');
    
    if (!deposits || !Array.isArray(deposits) || deposits.length === 0) {
        depositsTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Нет депозитов</td></tr>';
        return;
    }
    
    // Сортируем депозиты по дате (новые сверху)
    const sortedDeposits = [...deposits].sort((a, b) => {
        const dateA = new Date(a.created_at || 0);
        const dateB = new Date(b.created_at || 0);
        return dateB - dateA;
    });
    
    let html = '';
    
    sortedDeposits.forEach(deposit => {
        // Форматируем дату
        let formattedDate = 'Неизвестно';
        try {
            if (deposit.created_at) {
                const date = new Date(deposit.created_at);
                formattedDate = date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
            }
        } catch (e) {
            console.error('Ошибка форматирования даты:', e);
        }
        
        // Форматируем сумму
        let formattedAmount = 'Неизвестно';
        try {
            if (deposit.amount) {
                formattedAmount = new Intl.NumberFormat('ru-RU', {
                    style: 'currency',
                    currency: deposit.currency || 'RUB',
                    minimumFractionDigits: 2
                }).format(deposit.amount);
            }
        } catch (e) {
            console.error('Ошибка форматирования суммы:', e);
            formattedAmount = `${deposit.amount || 0} ${deposit.currency || 'RUB'}`;
        }
        
        // Определяем статус
        let statusClass = '';
        let statusText = '';
        
        switch(deposit.status) {
            case 'created':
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
        
        html += `
            <tr>
                <td>${deposit.id || 'Неизвестно'}</td>
                <td>${formattedDate}</td>
                <td>${formattedAmount}</td>
                <td>${deposit.method || 'Неизвестно'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    });
    
    depositsTableBody.innerHTML = html;
}

// Загрузка выводов пользователя
async function loadUserWithdrawals(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        console.log(`Загрузка выводов для пользователя с ID: ${userId}`);
        
        // Показываем индикатор загрузки
        const withdrawalsTableBody = document.getElementById('withdrawalsTableBody');
        withdrawalsTableBody.innerHTML = '<tr><td colspan="5" class="loading">Загрузка выводов...</td></tr>';
        
        const response = await fetch(`/api/users/${userId}/withdrawals/?page_id=0&page_size=50`, {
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
        console.log('Выводы пользователя получены:', data);
        
        // Проверяем структуру данных
        let withdrawals = [];
        if (Array.isArray(data)) {
            withdrawals = data;
        } else if (data.withdrawals && Array.isArray(data.withdrawals)) {
            withdrawals = data.withdrawals;
        } else {
            console.warn('Неожиданная структура данных выводов:', data);
        }
        
        updateWithdrawalsUI(withdrawals);
    } catch (error) {
        console.error('Ошибка загрузки выводов:', error);
        document.getElementById('withdrawalsTableBody').innerHTML = `
            <tr><td colspan="5" class="error-message">Ошибка загрузки выводов: ${error.message}</td></tr>
        `;
    }
}

// Обновление UI выводов
function updateWithdrawalsUI(withdrawals) {
    const withdrawalsTableBody = document.getElementById('withdrawalsTableBody');
    
    if (withdrawals.length === 0) {
        withdrawalsTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Нет выводов</td></tr>';
        return;
    }
    
    // Сортируем выводы по дате (сначала новые)
    withdrawals.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
    });
    
    let html = '';
    
    withdrawals.forEach(withdrawal => {
        // Определяем статус вывода
        let status = 'Ожидает';
        let statusClass = 'status-pending';
        
        if (withdrawal.is_accepted === true) {
            status = 'Выполнен';
            statusClass = 'status-completed';
        } else if (withdrawal.is_accepted === false) {
            status = 'Ожидает';
            statusClass = 'status-pending';
        }
        
        // Форматируем дату
        const date = formatDateTime(withdrawal.created_at);
        
        // Форматируем сумму
        const amount = formatMoney(withdrawal.amount);
        
        // Получаем реквизиты
        const wallet = withdrawal.to_wallet || 'Не указаны';
        
        html += `
            <tr>
                <td>${withdrawal.id}</td>
                <td>${date}</td>
                <td>${amount} ${withdrawal.currency}</td>
                <td>${wallet}</td>
                <td class="${statusClass}">${status}</td>
            </tr>
        `;
    });
    
    withdrawalsTableBody.innerHTML = html;
}

// Загрузка ордеров пользователя
async function loadUserOrders(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        
        console.log(`Загрузка ордеров для пользователя с ID: ${userId}`);
        
        // Показываем индикатор загрузки
        const ordersTableBody = document.getElementById('ordersTableBody');
        ordersTableBody.innerHTML = '<tr><td colspan="9" class="loading">Загрузка ордеров...</td></tr>';
        
        const response = await fetch(`/api/users/${userId}/trades/?page_id=0&page_size=50`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки ордеров');
        }
        
        const data = await response.json();
        console.log('Ордера пользователя получены:', data);
        
        // Обновляем UI с полученными данными
        updateOrdersUI(data);
        
    } catch (error) {
        console.error('Ошибка загрузки ордеров:', error);
        document.getElementById('ordersTableBody').innerHTML = `
            <tr><td colspan="9" class="error-message">Ошибка загрузки ордеров: ${error.message}</td></tr>
        `;
    }
}

// Обновление UI ордеров
function updateOrdersUI(data) {
    const ordersTableBody = document.getElementById('ordersTableBody');
    
    // Проверяем структуру данных
    let orders = [];
    if (Array.isArray(data)) {
        orders = data;
    } else if (data.orders && Array.isArray(data.orders)) {
        orders = data.orders;
    } else {
        console.warn('Неожиданная структура данных ордеров:', data);
        ordersTableBody.innerHTML = '<tr><td colspan="9" class="empty-state">Нет данных</td></tr>';
        return;
    }
    
    if (orders.length === 0) {
        ordersTableBody.innerHTML = '<tr><td colspan="9" class="empty-state">Нет ордеров</td></tr>';
        return;
    }
    
    // Сортируем ордера по дате открытия (сначала новые)
    orders.sort((a, b) => {
        const dateA = new Date(a.opened_at);
        const dateB = new Date(b.opened_at);
        return dateB - dateA; // Сортировка по убыванию (сначала новые)
    });
    
    let html = '';
    
    orders.forEach(order => {
        // Определяем статус ордера
        let status = order.is_closed ? 'Закрыт' : 'Открыт';
        let statusClass = order.is_closed ? 'status-closed' : 'status-open';
        
        // Определяем тип ордера (long/short)
        let tradeType = order.trade === 'long' ? 'Long' : 'Short';
        let tradeClass = order.trade === 'long' ? 'trade-long' : 'trade-short';
        
        // Форматируем даты
        const openedAt = formatDateTime(order.opened_at);
        
        // Форматируем цены
        const openingPrice = formatMoney(order.opening_price);
        const closingPrice = order.is_closed ? formatMoney(order.closing_price) : '-';
        
        // Форматируем профит
        let profit = '-';
        let profitClass = '';
        
        if (order.is_closed) {
            profit = formatMoney(order.profit);
            profitClass = order.profit > 0 ? 'profit-positive' : (order.profit < 0 ? 'profit-negative' : '');
        }
        
        // Создаем строку таблицы
        html += `
            <tr>
                <td>${order.id}</td>
                <td>${openedAt}</td>
                <td>${order.currency}/USD</td>
                <td class="${tradeClass}">${tradeType}</td>
                <td>${openingPrice}</td>
                <td>${closingPrice}</td>
                <td>${order.amount}</td>
                <td class="${statusClass}">${status}</td>
                <td class="${profitClass}">${profit}</td>
            </tr>
        `;
    });
    
    ordersTableBody.innerHTML = html;
}

// Функция для обновления кнопки блокировки
function updateBlockButton(isBlocked) {
    const blockButton = document.getElementById('blockUserBtn');
    if (!blockButton) return;
    
    if (isBlocked) {
        blockButton.textContent = 'Разблокировать';
        blockButton.classList.remove('btn-danger');
        blockButton.classList.add('btn-success');
    } else {
        blockButton.textContent = 'Заблокировать';
        blockButton.classList.remove('btn-success');
        blockButton.classList.add('btn-danger');
    }
    
    // Обновляем обработчик события
    blockButton.onclick = () => toggleUserBlock(isBlocked);
}

// Функция для блокировки/разблокировки пользователя
async function toggleUserBlock(currentlyBlocked) {
    try {
        const userId = getUserIdFromUrl();
        if (!userId) {
            showError('ID пользователя не найден в URL');
            return;
        }
        
        const action = currentlyBlocked ? 'unblock' : 'block';
        const confirmMessage = currentlyBlocked 
            ? 'Вы уверены, что хотите разблокировать этого пользователя?' 
            : 'Вы уверены, что хотите заблокировать этого пользователя?';
            
        if (!confirm(confirmMessage)) {
            return;
        }
        
        const response = await fetch(`/api/admin/users/${userId}/${action}`, {
            method: 'POST',
            headers: {
                'X-Init-data': window.Telegram.WebApp.initData,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Ошибка при ${currentlyBlocked ? 'разблокировке' : 'блокировке'} пользователя: ${response.status}`);
        }
        
        // Обновляем кнопку с новым статусом
        updateBlockButton(!currentlyBlocked);
        
        // Показываем уведомление об успешной операции
        showNotification(
            currentlyBlocked ? 'Пользователь разблокирован' : 'Пользователь заблокирован', 
            'success'
        );
        
        // Обновляем данные профиля
        loadUserProfile();
        
    } catch (error) {
        console.error('Ошибка при изменении статуса блокировки:', error);
        showError(`Не удалось ${currentlyBlocked ? 'разблокировать' : 'заблокировать'} пользователя`);
    }
}

// Функция для отображения профиля пользователя
function displayUserProfile(userData) {
    // Заполняем основную информацию
    document.getElementById('userId').textContent = userData.id || 'Не указан';
    document.getElementById('telegramId').textContent = userData.tg_id || 'Не указан';
    document.getElementById('username').textContent = userData.username || 'Не указан';
    document.getElementById('firstName').textContent = userData.fname || 'Не указан';
    document.getElementById('lastName').textContent = userData.lname || 'Не указан';
    document.getElementById('registrationDate').textContent = formatDate(userData.created_on) || 'Не указана';
    document.getElementById('lastLogin').textContent = formatDate(userData.last_login) || 'Не указана';
    
    // Заполняем информацию о балансе
    if (userData.rub_balance) {
        document.getElementById('rubBalance').textContent = formatMoney(userData.rub_balance) + ' ₽';
    }
    
    // Заполняем информацию о верификации
    const verificationStatus = document.getElementById('verificationStatus');
    if (verificationStatus) {
        if (userData.is_verificated) {
            verificationStatus.textContent = 'Верифицирован';
            verificationStatus.className = 'text-success';
        } else {
            verificationStatus.textContent = 'Не верифицирован';
            verificationStatus.className = 'text-warning';
        }
    }
    
    // Заполняем информацию о подписке
    const subscriptionStatus = document.getElementById('subscriptionStatus');
    if (subscriptionStatus) {
        if (userData.is_subscribed) {
            subscriptionStatus.textContent = 'Активна';
            subscriptionStatus.className = 'text-success';
        } else {
            subscriptionStatus.textContent = 'Не активна';
            subscriptionStatus.className = 'text-secondary';
        }
    }
    
    // Заполняем информацию о привязке VK
    const vkStatus = document.getElementById('vkStatus');
    if (vkStatus) {
        if (userData.vk_linked) {
            vkStatus.textContent = 'Привязан';
            vkStatus.className = 'text-success';
        } else {
            vkStatus.textContent = 'Не привязан';
            vkStatus.className = 'text-secondary';
        }
    }
    
    // Заполняем информацию о паспорте
    const passportStatus = document.getElementById('passportStatus');
    if (passportStatus && userData.passport) {
        passportStatus.textContent = userData.passport;
        if (userData.passport === 'VERIFIED') {
            passportStatus.className = 'text-success';
        } else if (userData.passport === 'PENDING') {
            passportStatus.className = 'text-warning';
        } else {
            passportStatus.className = 'text-secondary';
        }
    }
    
    // Загружаем историю транзакций
    loadTransactionHistory(userData.id);
    
    // Загружаем историю выводов
    loadWithdrawals(userData.id);
}

// Загрузка изменений баланса пользователя
async function loadUserBalanceChanges(userId, page = 0, pageSize = 10) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }
        
        // Показываем индикатор загрузки
        const balanceChangesTableBody = document.getElementById('balanceChangesTableBody');
        balanceChangesTableBody.innerHTML = '<tr><td colspan="5" class="loading">Загрузка данных...</td></tr>';
        
        // Формируем параметры запроса
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        
        // Выполняем запрос к API
        const response = await fetch(`/api/users/${userId}/balance_changes/?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки изменений баланса');
        }
        
        const data = await response.json();
        console.log('Данные изменений баланса:', data);
        
        // Проверяем структуру данных
        let balanceChanges = [];
        let totalPages = 1;
        
        if (Array.isArray(data)) {
            balanceChanges = data;
        } else if (data.changes && Array.isArray(data.changes)) {
            balanceChanges = data.changes;
            totalPages = data.total_pages || Math.ceil(data.total_count / pageSize) || 1;
        }
        console.log('balanceChanges:', balanceChanges);
        // Обновляем UI с полученными данными
        updateBalanceChangesUI(balanceChanges);
        
        // Обновляем пагинацию
        updateBalanceChangesPagination(page, totalPages, userId);
        
    } catch (error) {
        console.error('Ошибка загрузки изменений баланса:', error);
        const balanceChangesTableBody = document.getElementById('balanceChangesTableBody');
        balanceChangesTableBody.innerHTML = `
            <tr><td colspan="5" class="error">Ошибка: ${error.message}</td></tr>
        `;
    }
}

// Функция для обновления UI изменений баланса
function updateBalanceChangesUI(balanceChanges) {
    const balanceChangesTableBody = document.getElementById('balanceChangesTableBody');
    balanceChangesTableBody.innerHTML = ''; // Очищаем безопасно

    if (!balanceChanges || balanceChanges.length === 0) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 5;
        cell.className = 'empty';
        cell.textContent = 'Нет данных';
        row.appendChild(cell);
        balanceChangesTableBody.appendChild(row);
        return;
    }

    balanceChanges.forEach(change => {
        const row = document.createElement('tr');
        
        // ID
        const idCell = document.createElement('td');
        idCell.textContent = change.id;
        row.appendChild(idCell);

        // Тип операции
        const typeCell = document.createElement('td');
        typeCell.textContent = change.is_bonus ? 'Бонус' : 'Изменение баланса';
        typeCell.className = change.is_bonus ? 'bonus' : 'balance-change';
        row.appendChild(typeCell);
        if (change.is_trade_result) {
            typeCell.textContent = 'Результат торговли';
            typeCell.className = 'bonus';
        }
        let currency_char = change.is_trade_result ? '$' :'₽';
        // Сумма
        const amountCell = document.createElement('td');
        const formattedAmount = new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(change.amount);
        amountCell.textContent = (
            (change.amount >= 0 ? '+' : '') + formattedAmount + ' ' + currency_char);
        amountCell.className = change.amount >= 0 ? 'positive' : 'negative';
        row.appendChild(amountCell);

        // Комментарий (безопасно!)
        const commentCell = document.createElement('td');
        commentCell.textContent = change.comment || '-';
        row.appendChild(commentCell);

        // Дата
        const dateCell = document.createElement('td');
        const date = new Date(change.created_at);
        dateCell.textContent = date.toLocaleDateString('ru-RU') + ' ' + 
                             date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
        row.appendChild(dateCell);

        balanceChangesTableBody.appendChild(row);
    });
}

// Функция для обновления пагинации изменений баланса
function updateBalanceChangesPagination(currentPage, totalPages, userId) {
    const paginationContainer = document.getElementById('balanceChangesPagination');
    if (!paginationContainer) return;
    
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
        prevBtn.onclick = () => {
            if (currentPage > 0) {
                loadUserBalanceChanges(userId, currentPage - 1);
            }
        };
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPage >= totalPages - 1;
        nextBtn.onclick = () => {
            if (currentPage < totalPages - 1) {
                loadUserBalanceChanges(userId, currentPage + 1);
            }
        };
    }
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('Страница профиля пользователя загружена');
    
    const token = localStorage.getItem('adminToken');
    if (!token) {
        console.error('Токен не найден, перенаправление на страницу входа');
        window.location.href = 'login.html';
        return;
    }
    
    const userId = getUserIdFromUrl();
    console.log(`ID пользователя из URL: ${userId}`);
    
    // Настраиваем вкладки
    setupTabs();
    
    // Загружаем профиль пользователя
    loadUserProfile();
    
    // Обработчики для модальных окон
    document.querySelectorAll('.modal .cancel').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            closeModal(modal.id);
        });
    });
    
    // Обработчик для формы изменения баланса
    const confirmBtn = document.querySelector('#balanceModal .confirm');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', adjustBalance);
    }
    
    // Обработчики для вкладок
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', () => {
            // Удаляем активный класс у всех вкладок
            document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
            // Добавляем активный класс выбранной вкладке
            tab.classList.add('active');
            
            // Скрываем все контейнеры с содержимым
            document.querySelectorAll('.tab-content').forEach(content => {
                content.style.display = 'none';
            });
            
            // Показываем выбранный контейнер
            const tabId = tab.dataset.tab;
            document.getElementById(tabId).style.display = 'block';
            
            // Загружаем данные для выбранной вкладки
            const userId = getUserIdFromUrl();
            if (tabId === 'deposits') {
                loadUserDeposits(userId);
            } else if (tabId === 'withdrawals') {
                loadUserWithdrawals(userId);
            } else if (tabId === 'balance-changes') {
                loadUserBalanceChanges(userId);
            }
        });
    });
}); 