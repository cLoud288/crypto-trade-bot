

// Проверка доступа к админ-панели
async function checkAdminAccess() {
    return true;
    // try {
    //     const response = await fetch('/api/admin/user_info', {
    //         headers: {
    //             'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
    //         }
    //     });
        
    //     if (!response.ok) {
    //         return false;
    //     }
        
    //     const userData = await response.json();
    //     return userData && (userData.role === 'admin' || userData.role === 'finmanager');
    // } catch (error) {
    //     console.error('Ошибка проверки доступа:', error);
    //     return false;
    // }
}

// Проверка конкретного разрешения
function hasPermission(permissions, required) {
    if (!permissions) return false;
    if (permissions.includes('*')) return true;
    
    const [group, action] = required.split('.');
    return permissions.includes(required) || permissions.includes(`${group}.*`);
}

// Выход из админ-панели
function logout() {
    localStorage.removeItem('adminSession');
    window.location.href = 'login.html';
}

// Получение данных администратора
async function getAdminData() {
    try {
        const initData = getInitData();
        if (!initData) return null;

        const response = await fetch('/api/admin/user_info', {
            headers: {
                'x-init-data': initData
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Ошибка получения данных');
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка получения данных:', error);
        return null;
    }
}

// Логирование действий администратора
async function logAdminAction(action, object = null) {
    try {
        const initData = getInitData();
        if (!initData) return;

        const response = await fetch('/api/admin/log', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-init-data': initData
            },
            body: JSON.stringify({
                action,
                object,
                timestamp: new Date().toISOString()
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Ошибка логирования');
        }
    } catch (error) {
        console.error('Ошибка логирования:', error);
    }
}

// Функция для отладочного вывода
function showDebugLog(title, message) {
    const tg = window.Telegram.WebApp;
    if (tg) {
        if (typeof message === 'object') {
            message = JSON.stringify(message, null, 2);
        }
        tg.showPopup({
            title: title,
            message: String(message),
            buttons: [{type: 'ok'}]
        });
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
