// Сервис для работы с авторизацией
const authService = {
    // Авторизация пользователя
    login: async (username, password, totpCode = '') => {
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username,
                    password,
                    totp_code: totpCode
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Ошибка авторизации');
            }

            const data = await response.json();
            localStorage.setItem('adminToken', data.access_token);
            return data;
        } catch (error) {
            console.error('Ошибка при входе:', error);
            throw error;
        }
    },

    // Проверка авторизации
    isAuthenticated: () => {
        return !!localStorage.getItem('adminToken');
    },

    // Выход из системы
    logout: () => {
        localStorage.removeItem('adminToken');
        window.location.href = 'login.html';
    },

    // Получение токена
    getToken: () => {
        return localStorage.getItem('adminToken');
    }
}; 