// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Получение данных инициализации Telegram
function getInitData() {
    const tgData = window.Telegram.WebApp;
    return tgData.initData || '';
}

// Проверка существующей сессии
async function checkSession() {
    try {
        const initDataRaw = getInitData();
        if (!initDataRaw) return false;

        const response = await fetch('/api/admin/check-session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-init-data': initDataRaw
            }
        });

        if (response.ok) {
            window.location.href = 'index.html';
            return true;
        }

        return false;
    } catch (error) {
        console.error('Ошибка проверки сессии:', error);
        return false;
    }
}

// Вход в админ-панель
async function login(adminId, accessCode) {
    try {
        const initDataRaw = getInitData();
        if (!initDataRaw) {
            showError('Ошибка: Страница должна быть открыта через Telegram');
            return;
        }

        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-init-data': initDataRaw
            },
            body: JSON.stringify({
                admin_id: adminId,
                access_code: accessCode
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка входа');
        }

        window.location.href = 'index.html';
    } catch (error) {
        showError(error.message || 'Ошибка входа. Проверьте данные и попробуйте снова.');
    }
}

// Показ ошибки
function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');

        setTimeout(() => {
            errorEl.classList.add('hidden');
        }, 5000);
    } else {
        alert(message);
    }
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    const tg = window.Telegram.WebApp;
    if (tg) {
        tg.expand();
        tg.ready();
    }

    const loginBtn = document.getElementById('loginBtn');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const totpInput = document.getElementById('totp');

    loginBtn.addEventListener('click', async () => {
        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();
        const totp = totpInput ? totpInput.value.trim() : '';

        if (!username || !password) {
            showError('Заполните все обязательные поля');
            return;
        }

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username,
                    password,
                    totp_code: totp
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Ошибка входа');
            }

            const data = await response.json();
            localStorage.setItem('adminToken', data.access_token);
            window.location.href = 'index.html';
        } catch (error) {
            showError(error.message || 'Ошибка входа. Проверьте данные и попробуйте снова.');
        }
    });

    // Обработка Enter
    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loginBtn.click();
        }
    });
});
