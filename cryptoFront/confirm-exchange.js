import { apiService } from './services/api.js';

let fromCurrency, toCurrency, fromAmount, toAmount;

// Функция для подтверждения обмена
async function confirmExchange() {
    try {
        await apiService.swap(fromCurrency, toCurrency, fromAmount);
        
        // Очищаем данные обмена
        localStorage.removeItem('fromCurrency');
        localStorage.removeItem('toCurrency');
        localStorage.removeItem('fromAmount');
        localStorage.removeItem('toAmount');
        
        // Показываем уведомление об успешном обмене
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Успешно',
            message: `Обмен ${fromAmount} ${fromCurrency} на ${toAmount} ${toCurrency} выполнен успешно!`,
            buttons: [{
                type: 'ok'
            }]
        });
        
        // Возвращаемся на главную страницу
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error during exchange:', error);
        const tg = window.Telegram.WebApp;
        tg.showPopup({
            title: 'Ошибка',
            message: 'Произошла ошибка при обмене валют. Пожалуйста, попробуйте позже.',
            buttons: [{
                type: 'ok'
            }]
        });
    }
}

// Функция для загрузки баланса
async function loadBalance() {
    try {
        const profile = await apiService.getMyProfile();
        const availableBalance = profile.balances[fromCurrency]?.amount || 0;
        document.getElementById('availableAmount').textContent = availableBalance.toFixed(2);
    } catch (error) {
        console.error('Error loading balance:', error);
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    const tg = window.Telegram.WebApp;
    tg.expand();

    // Получаем данные из localStorage
    fromCurrency = localStorage.getItem('fromCurrency');
    toCurrency = localStorage.getItem('toCurrency');
    fromAmount = parseFloat(localStorage.getItem('fromAmount'));
    toAmount = parseFloat(localStorage.getItem('toAmount'));

    // Обновляем отображение на странице
    document.getElementById('fromCurrency').textContent = fromCurrency;
    document.getElementById('toCurrency').textContent = toCurrency;
    document.getElementById('displayFromCurrency').textContent = fromCurrency;
    document.getElementById('availableCurrency').textContent = fromCurrency;
    document.querySelector('.amount-value').textContent = fromAmount.toFixed(2);

    // Загружаем баланс
    loadBalance();
    
    // Получаем данные обмена из localStorage
    fromCurrency = localStorage.getItem('fromCurrency');
    toCurrency = localStorage.getItem('toCurrency');
    fromAmount = parseFloat(localStorage.getItem('fromAmount'));
    toAmount = parseFloat(localStorage.getItem('toAmount'));
    
    if (!fromCurrency || !toCurrency || !fromAmount || !toAmount) {
        window.location.href = 'exchange.html';
        return;
    }
    
    // Обновляем отображение
    document.getElementById('fromCurrency').textContent = fromCurrency;
    document.getElementById('toCurrency').textContent = toCurrency;
    document.getElementById('displayFromCurrency').textContent = fromCurrency;
    document.getElementById('availableCurrency').textContent = fromCurrency;
    document.querySelector('.amount-value').textContent = fromAmount.toFixed(2);
    
    // Загружаем доступный баланс
    loadBalance();
});
