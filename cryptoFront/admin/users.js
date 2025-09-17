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

// Загрузка списка пользователей
async function loadUsers(page = 0, pageSize = 10, searchQuery = '') {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (searchQuery) {
            params.append('q', searchQuery);
        }

        const response = await fetch(`/api/all_users?${params}`, {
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
        
        // Обновляем пагинацию с использованием данных с бэкенда
        updatePagination(page, data.total_pages, data.users.length);
        
        // Обновляем таблицу
        updateUsersTable(data.users);
        
        // Загружаем статистику
        loadUserStats();
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        
        // Используем mock-данные в случае ошибки
        const mockUsers = [
            {
                id: 1,
                tg_id: 123456789,
                username: 'user1',
                fname: 'Иван',
                lname: 'Иванов',
                created_at: new Date().toISOString(),
                last_login: new Date().toISOString(),
                rub_balance: 10000,
                total_balance: 10000,
                is_verificated: true,
                is_blocked: false
            },
            {
                id: 2,
                tg_id: 987654321,
                username: 'user2',
                fname: 'Петр',
                lname: 'Петров',
                created_at: new Date().toISOString(),
                last_login: new Date().toISOString(),
                rub_balance: 5000,
                total_balance: 5000,
                is_verificated: false,
                is_blocked: true
            }
        ];
        
        updateUsersTable(mockUsers);
        
        // Mock-данные для статистики
        const mockStats = {
            total_users: 2,
            active_users: 1,
            verified_users: 1,
            blocked_users: 1
        };
        
        updateUserStats(mockStats);
    }
}

// Загрузка статистики пользователей
async function loadUserStats() {
    try {
        const initDataRaw = getInitData();
        if (!initDataRaw) return;

        const response = await fetch('/api/statistic', {
            headers: {
                'Accept': 'application/json',
                'x-init-data': initDataRaw
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки статистики');
        }

        const stats = await response.json();
        updateUserStats(stats);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
    }
}

// Обновление статистики пользователей
function updateUserStats(stats) {
    // Функция для безопасного обновления элементов
    const updateElement = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };
    
    // Обновляем статистику
    updateElement('totalUsers', stats.total_users || stats.users_count || 0);
    updateElement('activeUsers', stats.active_users || stats.active_users_count || 0);
    updateElement('verifiedUsers', stats.verified_users || stats.verificated_users_count || 0);
    updateElement('blockedUsers', stats.blocked_users || stats.blocked_users_count || 0);
}

// Обновление таблицы пользователей
function updateUsersTable(users) {
    const tbody = document.querySelector('.users-table tbody');
    if (!tbody) {
        console.warn('Элемент .users-table tbody не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!Array.isArray(users) || users.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="8" class="empty-state">Нет пользователей</td>`;
        tbody.appendChild(tr);
        return;
    }

    // Сортируем пользователей по ID в убывающем порядке
    users.sort((a, b) => b.id - a.id);

    users.forEach(user => {
        const tr = document.createElement('tr');
        tr.dataset.userId = user.id; // Добавляем ID пользователя как атрибут
        
        // Добавляем класс для стилизации строки как кликабельной
        tr.classList.add('clickable-row');
        
        // Форматируем дату регистрации
        const registrationDate = new Date(user.created_on || user.created_at);
        const formattedRegistrationDate = registrationDate.toLocaleDateString('ru-RU');
        
        // Форматируем дату последней активности
        const lastActivityDate = new Date(user.last_login);
        const formattedLastActivityDate = lastActivityDate.toLocaleDateString('ru-RU');
        
        // Форматируем баланс
        const formattedBalance = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 2
        }).format(user.rub_balance || 0);
        
        tr.innerHTML = `
            <td>${user.id}</td>
            <td>${user.tg_id || '-'}</td>
            <td>${user.username || '-'}</td>
            <td>${user.fname || ''} ${user.lname || ''}</td>
            <td>${formattedRegistrationDate}</td>
            <td>${formattedLastActivityDate}</td>
            <td>${formattedBalance}</td>
            <td>
                <span class="status-badge ${user.is_blocked ? 'blocked' : (user.is_verificated ? 'verified' : 'unverified')}">
                    ${user.is_blocked ? 'Заблокирован' : (user.is_verificated ? 'Верифицирован' : 'Не верифицирован')}
                </span>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Добавляем обработчик клика на строку таблицы
    document.querySelectorAll('.clickable-row').forEach(row => {
        row.addEventListener('click', () => {
            const userId = row.dataset.userId;
            window.location.href = `user-profile.html?id=${userId}`;
        });
    });
}

// Верификация пользователя
async function verifyUser(userId) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const response = await fetch('/api/verificated_users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: userId,
                passport: "verified"
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка верификации пользователя');
        }

        showStatus(`Пользователь #${userId} успешно верифицирован`);
        loadUsers(); // Перезагружаем список
    } catch (error) {
        console.error('Ошибка верификации:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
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
        
        // Перезагружаем список пользователей
        const currentPage = getCurrentPage();
        loadUsers(currentPage);
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Функция для получения текущей страницы
function getCurrentPage() {
    const paginationInfo = document.getElementById('paginationInfo');
    if (!paginationInfo) return 0;
    
    const [_, currentPageStr] = paginationInfo.textContent.split(' ');
    return parseInt(currentPageStr) - 1; // Преобразуем в 0-based индекс
}

// Поиск пользователей
function searchUsers() {
    const query = document.getElementById('userSearch').value.trim();
    loadUsers(0, 10, query.length >= 3 ? query : '');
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
    return new Date(dateString).toLocaleDateString('ru-RU');
}

function formatDateTime(dateString) {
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
        return date.toLocaleDateString('ru-RU');
    }
}

// Обновление информации о пагинации
function updatePagination(currentPage, totalPages, itemsCount) {
    const paginationInfo = document.getElementById('paginationInfo');
    if (paginationInfo) {
        paginationInfo.textContent = `Страница ${currentPage + 1} из ${totalPages}`;
    }
    
    // Обновляем состояние кнопок пагинации
    const prevButton = document.getElementById('prevPage');
    const nextButton = document.getElementById('nextPage');
    
    if (prevButton) {
        prevButton.disabled = currentPage <= 0;
    }
    
    if (nextButton) {
        nextButton.disabled = currentPage >= totalPages - 1;
    }
    
    // Обновляем счетчик всего записей
    const totalCount = document.getElementById('totalCount');
    if (totalCount) {
        totalCount.textContent = `Всего: ${itemsCount}`;
    }
}

// Функция для навигации по страницам
function navigatePage(direction) {
    const paginationInfo = document.getElementById('paginationInfo');
    if (!paginationInfo) return;
    
    const [_, currentPageStr, __, totalPagesStr] = paginationInfo.textContent.split(' ');
    let currentPage = parseInt(currentPageStr) - 1; // Преобразуем в 0-based индекс
    const totalPages = parseInt(totalPagesStr);
    
    if (direction === 'prev' && currentPage > 0) {
        currentPage--;
    } else if (direction === 'next' && currentPage < totalPages - 1) {
        currentPage++;
    } else {
        return; // Нет изменений
    }
    
    // Загружаем пользователей для новой страницы
    const searchQuery = document.getElementById('userSearch').value.trim();
    loadUsers(currentPage, 10, searchQuery.length >= 3 ? searchQuery : '');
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

// Закрыть модальное окно
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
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
        
        // Перезагружаем список пользователей
        loadUsers();
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        // Загрузка пользователей
        loadUsers();
    } catch (error) {
        console.error('Ошибка инициализации страницы:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }

    // Обработчик поиска
    const searchInput = document.getElementById('userSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (query.length >= 3 || query.length === 0) {
                // Используем debounce для предотвращения слишком частых запросов
                clearTimeout(searchInput.timer);
                searchInput.timer = setTimeout(() => {
                    searchUsers();
                }, 300);
            }
        });
    }

    // Обработчики пагинации
    document.getElementById('prevPage').addEventListener('click', () => navigatePage('prev'));
    document.getElementById('nextPage').addEventListener('click', () => navigatePage('next'));
    
    // Обработчики для модальных окон
    document.querySelectorAll('.modal .cancel').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            closeModal(modal.id);
        });
    });
    
    // Обработчик для формы изменения баланса
    document.querySelector('#balanceModal .confirm').addEventListener('click', adjustBalance);

    // Обработчик для кнопки обновления статистики
    document.getElementById('refreshStats').addEventListener('click', () => {
        loadUsers();
        const now = new Date();
        document.getElementById('lastUpdated').textContent = `Последнее обновление: ${now.toLocaleTimeString()}`;
    });
});
