const API_URL = '/api'; // Было '/api/admin'

const API_CONFIG = {
    BASE_URL: '',  // Пустой, так как на одном домене
    ENDPOINTS: {
        // Аутентификация
        LOGIN: '/api/login',
        CHECK_SESSION: '/api/admin/check-session',
        
        // Карты
        CARD_NUMBERS: '/api/card_numbers',
        
        // Финансы
        DEPOSITS: '/api/deposit',
        WITHDRAWALS: '/api/withdrawal',
        ALL_DEPOSITS: '/api/all_deposits',
        ALL_WITHDRAWALS: '/api/all_withdrawals',
        ALL_SWAPS: '/api/all_swaps',
        CHANGE_BALANCE: '/api/change_user_balance',
        
        // Пользователи
        USERS: '/api/all_users',
        USER_INFO: '/api/user_info',
        VERIFICATED_USERS: '/api/verificated_users',
        BLOCKED_USERS: '/api/blocked_users',
        ROLES: '/api/roles',
        
        // Статистика
        STATISTICS: '/api/statistic',
        ORDER_STAT: '/api/order_stat',
        
        // Промокоды
        PROMOCODES: '/api/promocodes',
        
        // Трейды
        TRADES: '/api/trades',
        TRADE_WIN: '/api/trades/top-up',
        TRADE_LOSE: '/api/trades/looses',
        ORDER_STATS: '/api/order_stat',
        
        USER_VERIFY: (userId) => `/api/verify_user/${userId}`,
        USER_BLOCK: (userId) => `/api/blocked_users`,
    }
}; 