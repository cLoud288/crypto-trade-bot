import { apiService } from './services/api.js';

// По умолчанию видимые валюты
const DEFAULT_VISIBLE = ['BTC', 'ETH', 'TON'];

// Инициализируем состояния по умолчанию для всех валют
const visibilityStates = {};

document.addEventListener('DOMContentLoaded', async () => {
    const tg = window.Telegram.WebApp;
    tg.expand();
    tg.ready();

    // Загружаем текущие настройки видимости
    try {
        const profile = await apiService.getMyProfile();
        
        // Инициализируем все валюты значениями по умолчанию
        document.querySelectorAll('.currency-item').forEach(item => {
            const currency = item.dataset.currency;
            visibilityStates[currency] = DEFAULT_VISIBLE.includes(currency);
        });

        // Затем обновляем из профиля если есть данные
        for (const [currency, balanceData] of Object.entries(profile.balances)) {
            const upperCurrency = currency.toUpperCase();
            if (typeof balanceData === 'object') {
                visibilityStates[upperCurrency] = !balanceData.is_hidden;
            }
        }

        // Обновляем UI состояние всех кнопок
        document.querySelectorAll('.visibility-toggle').forEach(button => {
            const currencyItem = button.closest('.currency-item');
            const currency = currencyItem.dataset.currency;
            
            if (visibilityStates[currency]) {
                button.classList.add('active');
                currencyItem.classList.remove('inactive');
            } else {
                button.classList.remove('active');
                currencyItem.classList.add('inactive');
            }
        });
    } catch (error) {
        console.error('Failed to load profile:', error);
    }

    // Обработчики для кнопок видимости
    document.querySelectorAll('.visibility-toggle').forEach(button => {
        button.addEventListener('click', async () => {
            const currencyItem = button.closest('.currency-item');
            const currency = currencyItem.dataset.currency;

            try {
                await apiService.changeVisibility(currency.toLowerCase());
                
                // Обновляем состояние в кэше
                visibilityStates[currency] = !visibilityStates[currency];
                
                // Сохраняем настройки в localStorage для синхронизации между страницами
                localStorage.setItem('cryptoVisibility', JSON.stringify(visibilityStates));
                
                // Обновляем UI
                if (visibilityStates[currency]) {
                    button.classList.add('active');
                    currencyItem.classList.remove('inactive');
                } else {
                    button.classList.remove('active');
                    currencyItem.classList.add('inactive');
                }
            } catch (error) {
                console.error('Failed to change visibility:', error);
                tg.showAlert('Ошибка при изменении видимости валюты');
            }
        });
    });
});
