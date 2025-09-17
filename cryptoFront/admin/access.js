// Базовый URL API
const API_BASE_URL = '/api';

// Функция для получения токена из localStorage
function getToken() {
    return localStorage.getItem('adminToken');
}

// Функция для проверки авторизации
function checkAuth() {
    const token = getToken();
    if (!token) {
        window.location.href = 'login.html';
    }
}

// Загрузка списка пользователей
async function loadUsers() {
    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/credentials`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (!response.ok) {
            const errorMessage = data.detail || 'Ошибка загрузки пользователей';
            throw new Error(errorMessage);
        }
        
        console.log('Полученные данные:', data);
        displayUsers(data);
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification(error.message, 'error');
        displayUsers([]);
    }
}

// Отображение списка пользователей
function displayUsers(users) {
    const usersList = document.getElementById('usersList');
    usersList.innerHTML = '';

    // Проверяем, что users - это массив
    if (!Array.isArray(users)) {
        console.error('Ответ API не является массивом:', users);
        
        // Если нет данных, показываем сообщение
        usersList.innerHTML = '<tr><td colspan="5" class="empty-state">Нет данных</td></tr>';
        return;
    }

    if (users.length === 0) {
        usersList.innerHTML = '<tr><td colspan="5" class="empty-state">Нет данных</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement('tr');
        
        // Форматирование IP-адресов
        let ipsText = 'Любой IP';
        if (user.ips && user.ips.length > 0) {
            ipsText = user.ips.map(ip => ip.ip).join(', ');
        }

        // Преобразование числового значения роли в текст
        const roleText = user.role === 1 ? 'Администратор' : 'Менеджер';

        row.innerHTML = `
            <td>${user.id}</td>
            <td>${user.username}</td>
            <td>${roleText}</td>
            <td>${ipsText}</td>
            <td>
                <button class="btn btn-sm btn-delete" data-id="${user.id}">Удалить</button>
            </td>
        `;
        usersList.appendChild(row);
    });

    // Добавляем обработчики событий для кнопок
    document.querySelectorAll('.btn-edit').forEach(button => {
        button.addEventListener('click', () => openEditModal(button.dataset.id));
    });

    document.querySelectorAll('.btn-delete').forEach(button => {
        button.addEventListener('click', () => deleteUser(button.dataset.id));
    });
}

// Создание нового пользователя
async function createUser(userData) {
    try {
        const token = getToken();
        
        // Преобразуем роль из текста в число
        userData.role = userData.role === 'admin' ? 1 : 2;
        
        // Удаляем allowed_ips из данных, так как API ожидает отдельный запрос для IP
        const allowedIps = userData.allowed_ips;
        delete userData.allowed_ips;
        
        const response = await fetch(`${API_BASE_URL}/credentials`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка создания пользователя');
        }

        // Получаем ответ от API
        const responseData = await response.json();
        console.log('Ответ API при создании пользователя:', responseData);
        
        // Извлекаем ID пользователя из ответа
        // Предполагаем, что API возвращает объект с полем id или сам ID
        const newUserId = typeof responseData === 'object' ? responseData.id : responseData;
        
        if (!newUserId) {
            console.error('Не удалось получить ID нового пользователя:', responseData);
            throw new Error('Не удалось получить ID нового пользователя');
        }
        
        // Если есть IP-адреса, добавляем их
        if (allowedIps && allowedIps.length > 0) {
            for (const ip of allowedIps) {
                await addAllowedIp(newUserId, ip);
            }
        }

        showNotification('Пользователь успешно создан', 'success');
        loadUsers();
        closeModal('createUserModal');
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification(error.message, 'error');
    }
}

// Добавление разрешенного IP-адреса
async function addAllowedIp(credentialsId, ip) {
    try {
        console.log(`Добавление IP ${ip} для пользователя с ID ${credentialsId}`);
        
        if (!credentialsId) {
            throw new Error('ID пользователя не указан');
        }
        
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/credentials/${credentialsId}/ips`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ ip })
        });

        const responseData = await response.json();
        console.log(`Ответ API при добавлении IP ${ip}:`, responseData);

        if (!response.ok) {
            throw new Error(responseData.detail || `Ошибка добавления IP-адреса: ${ip}`);
        }

        return responseData;
    } catch (error) {
        console.error(`Ошибка при добавлении IP ${ip}:`, error);
        throw error;
    }
}

// Удаление разрешенного IP-адреса
async function deleteAllowedIp(ipId) {
    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/credentials/ips/${ipId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || `Ошибка удаления IP-адреса`);
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка при удалении IP:', error);
        throw error;
    }
}

// Функции для работы с модальными окнами
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'block';
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'none';
    
    // Если это форма создания, сбрасываем её
    if (modalId === 'createUserModal') {
        document.getElementById('createUserForm').reset();
    }
    // Если это форма редактирования, сбрасываем её
    else if (modalId === 'editUserModal') {
        document.getElementById('editUserForm').reset();
    }
}

// Открытие модального окна для редактирования
async function openEditModal(userId) {
    try {
        const token = getToken();
        
        console.log(`Открытие модального окна для редактирования пользователя с ID ${userId}`);
        
        // Получаем данные пользователя
        const response = await fetch(`${API_BASE_URL}/credentials/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const responseData = await response.json();
        console.log('Данные пользователя:', responseData);

        if (!response.ok) {
            throw new Error(responseData.detail || 'Ошибка загрузки данных пользователя');
        }

        const user = responseData;
        
        // Получаем разрешенные IP-адреса
        const ipsResponse = await fetch(`${API_BASE_URL}/credentials/${userId}/ips`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const ipsData = await ipsResponse.json();
        console.log('IP-адреса пользователя:', ipsData);

        if (!ipsResponse.ok) {
            throw new Error(ipsData.detail || 'Ошибка загрузки IP-адресов');
        }

        const ips = ipsData;
        
        // Заполняем форму данными пользователя
        document.getElementById('editUserId').value = user.id;
        document.getElementById('editUsername').value = user.username;
        document.getElementById('editRole').value = user.role === 1 ? 'admin' : 'manager';
        
        // Заполняем поле IP-адресов
        if (ips && Array.isArray(ips) && ips.length > 0) {
            document.getElementById('editAllowedIps').value = ips.map(ip => ip.ip).join(', ');
        } else {
            document.getElementById('editAllowedIps').value = '';
        }
        
        // Сохраняем IP-адреса в dataset формы для последующего обновления
        document.getElementById('editUserForm').dataset.ips = JSON.stringify(ips || []);
        
        // Показываем модальное окно
        openModal('editUserModal');
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification(error.message, 'error');
    }
}

// Обновление пользователя
async function updateUser(userId, userData) {
    try {
        const token = getToken();
        
        // Преобразуем роль из текста в число
        userData.role = userData.role === 'admin' ? 1 : 2;
        
        // Получаем текущие IP-адреса из формы
        const ipsData = JSON.parse(document.getElementById('editUserForm').dataset.ips || '[]');
        const currentIps = ipsData.map(ip => ip.ip);
        
        // Получаем новые IP-адреса из формы
        const newIps = userData.allowed_ips;
        delete userData.allowed_ips;
        
        console.log('Обновление пользователя:', userId);
        console.log('Текущие IP:', currentIps);
        console.log('Новые IP:', newIps);
        
        // Обновляем данные пользователя
        const response = await fetch(`${API_BASE_URL}/credentials/${userId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const responseData = await response.json();
        console.log('Ответ API при обновлении пользователя:', responseData);

        if (!response.ok) {
            throw new Error(responseData.detail || 'Ошибка обновления пользователя');
        }

        // Обновляем IP-адреса
        // Удаляем IP-адреса, которых нет в новом списке
        for (const ipData of ipsData) {
            if (!newIps.includes(ipData.ip)) {
                console.log(`Удаление IP ${ipData.ip} (ID: ${ipData.id})`);
                await deleteAllowedIp(ipData.id);
            }
        }
        
        // Добавляем новые IP-адреса
        for (const ip of newIps) {
            if (!currentIps.includes(ip)) {
                console.log(`Добавление нового IP ${ip}`);
                await addAllowedIp(userId, ip);
            }
        }

        showNotification('Пользователь успешно обновлен', 'success');
        loadUsers();
        closeModal('editUserModal');
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification(error.message, 'error');
    }
}

// Удаление пользователя
async function deleteUser(userId) {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя?')) {
        return;
    }

    try {
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/credentials/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка удаления пользователя');
        }

        showNotification('Пользователь успешно удален', 'success');
        loadUsers();
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification(error.message, 'error');
    }
}

// Функция для отображения уведомлений
function showNotification(message, type = 'info') {
    // Проверяем, существует ли уже элемент уведомления
    let notification = document.getElementById('notification');
    
    // Если нет, создаем новый
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'notification';
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.padding = '15px 20px';
        notification.style.borderRadius = '5px';
        notification.style.color = '#fff';
        notification.style.fontWeight = 'bold';
        notification.style.zIndex = '9999';
        notification.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
        document.body.appendChild(notification);
    }
    
    // Устанавливаем цвет в зависимости от типа уведомления
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#4caf50';
            break;
        case 'error':
            notification.style.backgroundColor = '#f44336';
            break;
        case 'warning':
            notification.style.backgroundColor = '#ff9800';
            break;
        default:
            notification.style.backgroundColor = '#2196f3';
    }
    
    // Устанавливаем текст уведомления
    notification.textContent = message;
    
    // Показываем уведомление
    notification.style.display = 'block';
    
    // Скрываем через 3 секунды
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    // Проверяем авторизацию
    checkAuth();
    
    // Загружаем список пользователей
    loadUsers();
    
    // Обработчик кнопки создания пользователя
    document.getElementById('createUserBtn').addEventListener('click', () => {
        openModal('createUserModal');
    });
    
    // Обработчики закрытия модальных окон
    document.querySelectorAll('.close-modal').forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            const modal = closeBtn.closest('.modal');
            modal.style.display = 'none';
        });
    });
    
    // Обработчик отправки формы создания пользователя
    document.getElementById('createUserForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;
        const allowedIpsString = document.getElementById('allowedIps').value;
        
        // Преобразуем строку с IP-адресами в массив
        const allowedIps = allowedIpsString.trim() ? 
            allowedIpsString.split(',').map(ip => ip.trim()) : 
            [];
        
        createUser({ username, password, role, allowed_ips: allowedIps });
        closeModal('createUserModal');
    });
    
    // Обработчик кнопки отмены создания
    document.getElementById('cancelCreate').addEventListener('click', () => {
        closeModal('createUserModal');
    });
    
    // Обработчик отправки формы редактирования пользователя
    document.getElementById('editUserForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const userId = document.getElementById('editUserId').value;
        const username = document.getElementById('editUsername').value;
        const password = document.getElementById('editPassword').value;
        const role = document.getElementById('editRole').value;
        const allowedIpsString = document.getElementById('editAllowedIps').value;
        
        console.log('Отправка формы редактирования:');
        console.log('userId:', userId);
        console.log('username:', username);
        console.log('role:', role);
        console.log('allowedIpsString:', allowedIpsString);
        
        // Преобразуем строку с IP-адресами в массив
        const allowedIps = allowedIpsString.trim() ? 
            allowedIpsString.split(',').map(ip => ip.trim()) : 
            [];
        
        // Создаем объект с данными для обновления
        const userData = { 
            username, 
            role, 
            allowed_ips: allowedIps 
        };
        
        // Добавляем пароль только если он был введен
        if (password) {
            userData.password = password;
        }
        
        try {
            await updateUser(userId, userData);
        } catch (error) {
            console.error('Ошибка при обновлении пользователя:', error);
            showNotification(error.message, 'error');
        }
    });
    
    // Обработчик кнопки отмены редактирования
    document.getElementById('cancelEdit').addEventListener('click', () => {
        closeModal('editUserModal');
    });
    
    // Закрытие модальных окон при клике вне их содержимого
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}); 