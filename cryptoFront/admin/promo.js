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

// Загрузка списка промокодов
async function loadPromocodes() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/promocodes', {
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки промокодов');
        }

        const promocodes = await response.json();
        renderPromocodes(promocodes);
    } catch (error) {
        console.error('Ошибка загрузки промокодов:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Отображение списка промокодов
function renderPromocodes(promocodes) {
    const container = document.getElementById('promocodesContainer');
    
    if (!promocodes || promocodes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎁</div>
                <div class="empty-state-text">Нет промокодов</div>
                <div class="empty-state-subtext">Добавьте промокод, нажав на кнопку выше</div>
            </div>
        `;
        return;
    }

    // Создаем таблицу промокодов
    let html = `
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Код</th>
                        <th>Сумма</th>
                        <th>Активаций</th>
                        <th>Использовано</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody>
    `;

    promocodes.forEach(promo => {
        html += `
            <tr>
                <td>${promo.code}</td>
                <td>${formatMoney(promo.amount)} ₽</td>
                <td>${promo.activations}</td>
                <td>${promo.used || 0}</td>
                <td>
                    <button class="action-btn delete-btn" onclick="confirmDelete(${promo.id})">
                        <i class="icon-delete"></i>
                        <span>Удалить</span>
                    </button>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

// Форматирование денежной суммы
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

// Подтверждение удаления промокода
function confirmDelete(id) {
    const modal = document.getElementById('confirmDeleteModal');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    
    // Устанавливаем ID промокода для удаления
    confirmBtn.setAttribute('data-id', id);
    
    // Показываем модальное окно
    modal.style.display = 'flex';
}

// Удаление промокода
async function deletePromocode(id) {
    try {
        console.log('Удаление промокода с ID:', id);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`/api/promocodes/${id}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка удаления промокода');
        }

        showStatus('Промокод успешно удален');
        
        // Перезагружаем список промокодов
        loadPromocodes();
        
        return true;
    } catch (error) {
        console.error('Ошибка удаления промокода:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return false;
    }
}

// Добавление нового промокода
async function addPromocode(formData) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        // Изменяем структуру данных в соответствии с ожиданиями API
        const promocodeData = {
            code: formData.code,
            amount: parseInt(formData.amount),
            activations: parseInt(formData.activations)
        };

        console.log('Отправляемые данные:', promocodeData); // Для отладки

        const response = await fetch('/api/promocodes', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(promocodeData)
        });

        console.log('Статус ответа:', response.status); // Для отладки

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка от сервера:', errorData); // Для отладки
            throw new Error(errorData.detail || 'Ошибка добавления промокода');
        }

        showStatus('Промокод успешно добавлен');
        loadPromocodes(); // Перезагружаем список
        closeModal('addPromoModal');
    } catch (error) {
        console.error('Ошибка добавления промокода:', error);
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

// Управление модальным окном
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

// Добавляем алиас для совместимости
function showModal(modalId) {
    openModal(modalId);
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    if (modalId === 'addPromoModal') {
        document.getElementById('addPromoForm').reset();
    } else if (modalId === 'createInviteLinkModal') {
        document.getElementById('createInviteLinkForm').reset();
    }
}

// Генерация случайного промокода
function generateRandomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    document.getElementById('promoCode').value = code;
}

// Загрузка инвайт-ссылок
async function loadInviteLinks(page = 0, pageSize = 10, statusFilter = 'all') {
    try {
        console.log('Загрузка инвайт-ссылок, страница:', page, 'размер страницы:', pageSize, 'фильтр статуса:', statusFilter);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        
        // Добавляем параметр фильтрации по статусу
        if (statusFilter !== 'all') {
            params.append('is_activated', statusFilter === 'activated' ? 'true' : 'false');
        }
        
        console.log('URL запроса:', `/api/invite_links?${params}`);

        const response = await fetch(`/api/invite_links?${params}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка загрузки инвайт-ссылок');
        }

        const inviteLinks = await response.json();
        console.log('Полученные инвайт-ссылки:', inviteLinks);
        
        // Обновляем UI с полученными данными
        updateInviteLinksUI(inviteLinks);
        
    } catch (error) {
        console.error('Ошибка загрузки инвайт-ссылок:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Обновление UI инвайт-ссылок
function updateInviteLinksUI(inviteLinks) {
    console.log('Обновление UI инвайт-ссылок, количество:', inviteLinks ? inviteLinks.length : 0);
    
    const tbody = document.querySelector('#invite-links-table tbody');
    if (!tbody) {
        console.error('Элемент #invite-links-table tbody не найден');
        return;
    }
    
    tbody.innerHTML = '';

    if (!inviteLinks || !Array.isArray(inviteLinks) || inviteLinks.length === 0) {
        console.warn('Нет инвайт-ссылок для отображения');
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="7" class="empty-state">Нет инвайт-ссылок</td>`;
        tbody.appendChild(tr);
        return;
    }

    // Проверяем структуру данных
    let inviteLinksArray = inviteLinks;
    if (inviteLinks.invite_links && Array.isArray(inviteLinks.invite_links)) {
        inviteLinksArray = inviteLinks.invite_links;
    }

    // Сортируем инвайт-ссылки по дате (новые сверху)
    const sortedInviteLinks = [...inviteLinksArray].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
    });

    console.log('Отсортированные инвайт-ссылки:', sortedInviteLinks);

    sortedInviteLinks.forEach(link => {
        console.log('Обработка инвайт-ссылки:', link);
        
        const tr = document.createElement('tr');
        
        // Форматируем дату
        const date = new Date(link.created_at);
        const formattedDate = date.toLocaleDateString('ru-RU') + ' ' + date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
        
        // Определяем статус активации
        const isActivated = link.is_activated || false;
        const statusText = isActivated ? 'Активирован' : 'Не активирован';
        const statusClass = isActivated ? 'status-activated' : 'status-not-activated';
        
        tr.innerHTML = `
            <td>${link.id}</td>
            <td>${link.code}</td>
            <td>${link.fortune_wheel_duration || 0} дней</td>
            <td>${link.count_of_profit_trades || 0}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>${formattedDate}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn copy-btn" data-code="${link.code}" title="Копировать код">
                        <i class="fas fa-copy"></i>
                        <span class="action-label">Копировать</span>
                    </button>
                    <button class="action-btn delete-btn" data-id="${link.id}" title="Удалить">
                        <i class="fas fa-trash-alt"></i>
                        <span class="action-label">Удалить</span>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Добавляем обработчики событий для кнопок действий
    document.querySelectorAll('#invite-links-table .action-btn.copy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const code = btn.dataset.code;
            copyToClipboard(code);
            showStatus(`Код ${code} скопирован в буфер обмена`);
        });
    });
    
    document.querySelectorAll('#invite-links-table .action-btn.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            if (confirm(`Вы уверены, что хотите удалить инвайт-ссылку с ID ${id}?`)) {
                deleteInviteLink(id);
            }
        });
    });
}

// Создание новой инвайт-ссылки
async function createInviteLink(data) {
    try {
        console.log('Создание новой инвайт-ссылки:', data);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/invite_links', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            
            // Проверяем, является ли ошибка дубликатом кода
            if (response.status === 500 && errorData.detail && errorData.detail.includes('Duplicate entry')) {
                throw new Error('Код уже существует. Пожалуйста, используйте другой код или оставьте поле пустым для автоматической генерации.');
            }
            
            throw new Error(errorData.detail || 'Ошибка создания инвайт-ссылки');
        }

        const result = await response.json();
        console.log('Результат создания инвайт-ссылки:', result);
        
        showStatus('Инвайт-ссылка успешно создана');
        
        // Перезагружаем список инвайт-ссылок
        loadInviteLinks();
        
        // Закрываем модальное окно
        closeModal('createInviteLinkModal');
        
        return result;
    } catch (error) {
        console.error('Ошибка создания инвайт-ссылки:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return null;
    }
}

// Удаление инвайт-ссылки
async function deleteInviteLink(id) {
    try {
        console.log('Удаление инвайт-ссылки с ID:', id);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`/api/invite_links/${id}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            throw new Error(errorData.detail || 'Ошибка удаления инвайт-ссылки');
        }

        showStatus('Инвайт-ссылка успешно удалена');
        
        // Перезагружаем список инвайт-ссылок
        loadInviteLinks();
        
        return true;
    } catch (error) {
        console.error('Ошибка удаления инвайт-ссылки:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return false;
    }
}

// Копирование текста в буфер обмена
function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('Инициализация страницы промокодов');
    
    const token = localStorage.getItem('adminToken');
    if (!token) {
        console.error('Токен не найден, перенаправление на страницу входа');
        window.location.href = 'login.html';
        return;
    }

    // Загружаем промокоды
    loadPromocodes();
    
    // Загружаем инвайт-ссылки с учетом фильтра
    const inviteStatusFilter = document.getElementById('inviteStatusFilter');
    const statusFilter = inviteStatusFilter ? inviteStatusFilter.value : 'all';
    loadInviteLinks(0, 10, statusFilter);

    // Обработчик для кнопки создания инвайт-ссылки
    document.getElementById('createInviteLinkBtn').addEventListener('click', () => {
        console.log('Нажата кнопка создания инвайт-ссылки');
        openModal('createInviteLinkModal');
    });

    // Обработчик для кнопки добавления промокода
    document.getElementById('addPromoBtn').addEventListener('click', () => {
        console.log('Нажата кнопка добавления промокода');
        openModal('addPromoModal');
    });

    // Обработчик для кнопки генерации кода
    document.getElementById('generateCodeBtn').addEventListener('click', () => {
        console.log('Нажата кнопка генерации кода');
        generateRandomCode();
    });

    // Обработчик для формы создания промокода
    document.getElementById('addPromoForm').addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('Отправка формы создания промокода');
        submitCreatePromocode();
    });
    
    // Обработчик для формы создания инвайт-ссылки
    document.getElementById('createInviteLinkForm').addEventListener('submit', (e) => {
        e.preventDefault();
        submitCreateInviteLink();
    });

    // Обработчик закрытия модальных окон
    document.querySelectorAll('.close-modal, .close').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            closeModal(modal.id);
        });
    });
    
    // Обработчик для кнопки подтверждения удаления
    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
        const id = document.getElementById('confirmDeleteBtn').getAttribute('data-id');
        console.log('Подтверждено удаление промокода с ID:', id);
        deletePromocode(id);
        closeModal('confirmDeleteModal');
    });
    
    // Обработчик для кнопки отмены удаления
    document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
        closeModal('confirmDeleteModal');
    });

    // Обработчик для кнопки генерации кода инвайт-ссылки
    document.getElementById('generateInviteCodeBtn').addEventListener('click', () => {
        console.log('Нажата кнопка генерации кода инвайт-ссылки');
        document.getElementById('inviteCode').value = generateRandomInviteCode();
    });

    // Добавляем обработчик для фильтра статуса инвайт-ссылок
    if (inviteStatusFilter) {
        inviteStatusFilter.addEventListener('change', () => {
            const statusFilter = inviteStatusFilter.value;
            loadInviteLinks(0, 10, statusFilter);
        });
    }
});

// Отправка формы создания промокода
function submitCreatePromocode() {
    console.log('Создание нового промокода');
    
    const code = document.getElementById('promoCode').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const activations = parseInt(document.getElementById('activations').value);
    
    if (!code || isNaN(amount) || isNaN(activations)) {
        showStatus('Пожалуйста, заполните все поля корректно', true);
        return;
    }
    
    // Используем правильную структуру данных в соответствии с API
    const data = {
        code: code,
        amount: amount,
        activations: activations // Изменено с max_activations на activations
    };
    
    console.log('Отправляемые данные:', data);
    createPromocode(data);
}

// Создание промокода
async function createPromocode(data) {
    try {
        console.log('Создание нового промокода:', data);
        
        const token = localStorage.getItem('adminToken');
        if (!token) {
            console.error('Ошибка: Токен не найден');
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/promocodes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        console.log('Статус ответа:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка ответа API:', errorData);
            
            // Показываем более подробную информацию об ошибке
            let errorMessage = 'Ошибка создания промокода';
            if (errorData.detail && Array.isArray(errorData.detail)) {
                errorMessage = errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('\n');
            } else if (errorData.detail) {
                errorMessage = errorData.detail;
            }
            
            throw new Error(errorMessage);
        }

        const result = await response.json();
        console.log('Результат создания промокода:', result);
        
        showStatus('Промокод успешно создан');
        
        // Перезагружаем список промокодов
        loadPromocodes();
        
        // Закрываем модальное окно
        closeModal('addPromoModal');
        
        return result;
    } catch (error) {
        console.error('Ошибка создания промокода:', error);
        showStatus(`Ошибка: ${error.message}`, true);
        return null;
    }
}

// Обновление UI промокодов
function updatePromocodesUI(promocodes) {
    console.log('Обновление UI промокодов, количество:', promocodes ? promocodes.length : 0);
    
    const container = document.getElementById('promocodesContainer');
    if (!container) {
        console.error('Контейнер для промокодов не найден');
        return;
    }
    
    container.innerHTML = '';

    if (!promocodes || !Array.isArray(promocodes) || promocodes.length === 0) {
        console.warn('Нет промокодов для отображения');
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎁</div>
                <div class="empty-state-text">Нет промокодов</div>
                <div class="empty-state-subtext">Добавьте промокоды для пользователей</div>
            </div>
        `;
        return;
    }

    // Создаем таблицу для промокодов
    const table = document.createElement('table');
    table.className = 'data-table';
    
    // Создаем заголовок таблицы
    const thead = document.createElement('thead');
    thead.innerHTML = `
        <tr>
            <th>Код</th>
            <th>Сумма</th>
            <th>Активаций</th>
            <th>Использовано</th>
            <th>Статус</th>
            <th>Действия</th>
        </tr>
    `;
    table.appendChild(thead);
    
    // Создаем тело таблицы
    const tbody = document.createElement('tbody');
    
    // Сортируем промокоды по дате (новые сверху)
    const sortedPromocodes = [...promocodes].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
    });

    // Добавляем строки с промокодами
    sortedPromocodes.forEach(promo => {
        const tr = document.createElement('tr');
        
        // Вычисляем процент использования
        const usagePercent = promo.max_activations > 0 ? (promo.activations_count / promo.max_activations) * 100 : 0;
        
        // Определяем статус
        const statusClass = promo.is_active ? 'active' : 'inactive';
        const statusText = promo.is_active ? 'Активен' : 'Неактивен';
        
        tr.innerHTML = `
            <td>${promo.code}</td>
            <td>${promo.amount} ₽</td>
            <td>
                <div class="progress-container">
                    <div class="progress-text">${promo.activations_count} / ${promo.max_activations}</div>
                    <div class="progress-bar-container">
                        <div class="progress-bar" style="width: ${usagePercent}%"></div>
                    </div>
                </div>
            </td>
            <td>${promo.activations_count}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn copy-btn" data-code="${promo.code}" title="Копировать код">
                        <i class="fas fa-copy"></i>
                    </button>
                    <button class="action-btn toggle-btn" data-id="${promo.id}" data-active="${promo.is_active}" title="${promo.is_active ? 'Деактивировать' : 'Активировать'}">
                        <i class="fas ${promo.is_active ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
                    </button>
                    <button class="delete-btn" data-id="${promo.id}">
                        <i class="fas fa-trash-alt"></i> Удалить
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    table.appendChild(tbody);
    container.appendChild(table);
    
    // Добавляем обработчики событий для кнопок
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const code = btn.dataset.code;
            copyToClipboard(code);
            showStatus(`Код ${code} скопирован в буфер обмена`);
        });
    });
    
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            const isActive = btn.dataset.active === 'true';
            togglePromocode(id, !isActive);
        });
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            showDeleteConfirmation(id);
        });
    });
}

// Функция для отображения модального окна подтверждения удаления
function showDeleteConfirmation(id) {
    console.log('Показываем подтверждение удаления для ID:', id);
    document.getElementById('confirmDeleteBtn').setAttribute('data-id', id);
    openModal('confirmDeleteModal');
}

// Отправка формы создания инвайт-ссылки
function submitCreateInviteLink() {
    console.log('Создание новой инвайт-ссылки');
    
    const form = document.getElementById('createInviteLinkForm');
    const formData = new FormData(form);
    
    // Получаем значения полей
    let code = formData.get('code') || '';
    const fortuneWheelDuration = parseInt(formData.get('fortune_wheel_duration')) || 0;
    const countOfProfitTrades = parseInt(formData.get('count_of_profit_trades')) || 0;
    
    // Если код не указан, генерируем случайный
    if (!code.trim()) {
        code = generateRandomInviteCode();
        console.log('Сгенерирован случайный код:', code);
    }
    
    const data = {
        code: code,
        fortune_wheel_duration: fortuneWheelDuration,
        count_of_profit_trades: countOfProfitTrades
    };
    
    console.log('Отправляемые данные:', data);
    createInviteLink(data);
}

// Генерация случайного кода для инвайт-ссылки
function generateRandomInviteCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}
