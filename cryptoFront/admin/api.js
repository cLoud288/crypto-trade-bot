// Функция для выполнения API запросов с авторизацией
async function apiRequest(url, options = {}) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            throw new Error('Необходима авторизация');
        }

        // Добавляем заголовок авторизации
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...options.headers
        };

        // Выполняем запрос
        const response = await fetch(url, {
            ...options,
            headers
        });

        // Проверяем статус ответа
        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem('adminToken');
            window.location.href = 'login.html';
            return; 
        }

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка запроса');
        }

        // Если ответ пустой, возвращаем успех
        if (response.status === 204) {
            return { success: true };
        }

        // Парсим JSON ответ
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showStatus(error.message, true);
        throw error;
    }
}

// API для работы с пользователями
const usersAPI = {
    // Получение списка пользователей
    getUsers: async (page = 0, pageSize = 10, search = '') => {
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (search) params.append('q', search);
        
        return await apiRequest(`/api/admin/all_users?${params}`);
    },
    
    // Блокировка/разблокировка пользователя
    toggleBlock: async (userId, block) => {
        return await apiRequest('/api/admin/blocked_users', {
            method: 'POST',
            body: JSON.stringify({
                user_id: userId,
                block: block
            })
        });
    },
    
    // Верификация пользователя
    verifyUser: async (userId, passport = "verified") => {
        return await apiRequest('/api/admin/verificated_users', {
            method: 'POST',
            body: JSON.stringify({
                user_id: userId,
                passport: passport
            })
        });
    },
    
    // Изменение роли пользователя
    changeRole: async (userId, role) => {
        return await apiRequest('/api/admin/roles', {
            method: 'POST',
            body: JSON.stringify({
                user_id: userId,
                role: role
            })
        });
    },
    
    // Получение информации о пользователе
    getUserInfo: async (userId) => {
        const params = new URLSearchParams();
        params.append('user_id', userId);
        
        return await apiRequest(`/api/admin/user_info?${params}`);
    }
};

// API для работы с финансами
const financeAPI = {
    // Получение списка депозитов
    getDeposits: async (page = 0, pageSize = 10, search = '') => {
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (search) params.append('q', search);
        
        return await apiRequest(`/api/admin/all_deposits?${params}`);
    },
    
    // Получение списка выводов
    getWithdrawals: async (page = 0, pageSize = 10, search = '') => {
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (search) params.append('q', search);
        
        return await apiRequest(`/api/admin/all_withdrawals?${params}`);
    },
    
    // Получение списка обменов
    getSwaps: async (page = 0, pageSize = 10, search = '') => {
        const params = new URLSearchParams();
        params.append('page_id', page);
        params.append('page_size', pageSize);
        if (search) params.append('q', search);
        
        return await apiRequest(`/api/admin/all_swaps?${params}`);
    },
    
    // Подтверждение депозита
    confirmDeposit: async (id) => {
        return await apiRequest(`/api/admin/deposit/${id}?status=accepted`, {
            method: 'PATCH'
        });
    },
    
    // Подтверждение вывода
    confirmWithdrawal: async (id) => {
        return await apiRequest(`/api/admin/withdrawal/${id}?status=success`, {
            method: 'PATCH'
        });
    },
    
    // Изменение баланса пользователя
    changeBalance: async (userId, amount, isBonus = false, comment = '') => {
        return await apiRequest('/api/admin/change_user_balance', {
            method: 'POST',
            body: JSON.stringify({
                user_id: parseInt(userId),
                amount: parseFloat(amount),
                is_bonus: isBonus,
                comment: comment
            })
        });
    }
};

// API для работы с промокодами
const promoAPI = {
    // Получение списка промокодов
    getPromocodes: async () => {
        return await apiRequest('/api/admin/promocodes');
    },
    
    // Создание промокода
    createPromocode: async (code, amount, activations) => {
        return await apiRequest('/api/admin/promocodes', {
            method: 'POST',
            body: JSON.stringify({
                code: code,
                amount: parseInt(amount),
                activations: parseInt(activations)
            })
        });
    },
    
    // Удаление промокода
    deletePromocode: async (id) => {
        return await apiRequest(`/api/admin/promocodes/${id}`, {
            method: 'DELETE'
        });
    }
};

// API для работы с реквизитами
const requisitesAPI = {
    // Получение списка карт
    getCards: async () => {
        return await apiRequest('/api/admin/card_numbers');
    },
    
    // Добавление карты
    addCard: async (number, currency, intervalStart = null, intervalEnd = null) => {
        return await apiRequest('/api/admin/card_numbers', {
            method: 'POST',
            body: JSON.stringify({
                number: number,
                currency: currency,
                interval_start: intervalStart,
                interval_end: intervalEnd
            })
        });
    },
    
    // Удаление карты
    deleteCard: async (id) => {
        return await apiRequest(`/api/admin/card_numbers/${id}`, {
            method: 'DELETE'
        });
    }
};

// API для работы с ордерами
const ordersAPI = {
    // Получение статистики ордеров
    getOrderStats: async () => {
        return await apiRequest('/api/admin/order_stat');
    },
    
    // Установка результата трейда
    setTradeResult: async (tradeId, isWin) => {
        const url = isWin 
            ? `/api/admin/trades/top-up` 
            : `/api/admin/trades/looses`;
        
        return await apiRequest(`${url}?trade_id=${tradeId}`, {
            method: 'POST'
        });
    }
};

// API для работы со статистикой
const statsAPI = {
    // Получение общей статистики
    getStatistics: async (startDate = null, endDate = null) => {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        
        return await apiRequest(`/api/admin/statistic?${params}`);
    }
}; 