// Функция для выбора валюты
function selectCurrency(code, icon) {
    const type = localStorage.getItem('selectingCurrencyType');
    if (type === 'from') {
        localStorage.setItem('fromCurrency', code);
        localStorage.setItem('fromIcon', icon);
    } else {
        localStorage.setItem('toCurrency', code);
        localStorage.setItem('toIcon', icon);
    }
    window.history.back();
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    const tg = window.Telegram.WebApp;
    tg.expand();
});
