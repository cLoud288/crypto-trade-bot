// API Configuration
const API_CONFIG = {
    BASE_URL: '/api',
    ENDPOINTS: {
        MY: '/my',
        ORDERS: '/orders',
        DEPOSIT: '/deposit',
        WITHDRAWALS: '/withdrawals',
        CHART: '/chart'
    }
};

// Telegram WebApp Configuration
const TG_CONFIG = {
    INIT_DATA_FIELD: 'X-Init-data',
    PLATFORM: 'tg'
};

// Admin Configuration
const ADMIN_CONFIG = {
    // Укажите здесь username администратора (без символа @)
    // Например: TELEGRAM_USERNAME: 'admin_support'
    TELEGRAM_USERNAME: 'Italy812',
    ADMIN_USERNAME: 'Italy812' // Замените на реальное имя пользователя администратора
};

export { API_CONFIG, TG_CONFIG, ADMIN_CONFIG };
