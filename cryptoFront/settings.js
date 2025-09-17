document.addEventListener('DOMContentLoaded', () => {
    // Инициализация Telegram WebApp
    const tg = window.Telegram.WebApp;
    tg.expand();
    tg.ready();

    // Загружаем текущие настройки
    let hiddenCurrencies = JSON.parse(localStorage.getItem('hiddenCurrencies') || '["KZT", "BYN"]');

    // Функция обновления внешнего вида валюты
    function updateCurrencyAppearance(item, isHidden) {
        const toggle = item.querySelector('.visibility-toggle');
        if (isHidden) {
            toggle.classList.remove('active');
            item.classList.add('inactive');
        } else {
            toggle.classList.add('active');
            item.classList.remove('inactive');
        }
    }

    // Устанавливаем начальное состояние кнопок
    document.querySelectorAll('.currency-item').forEach(item => {
        const currency = item.dataset.currency;
        
        // Рубль всегда видим
        if (currency === 'RUB') {
            updateCurrencyAppearance(item, false);
            return;
        }
        
        // Остальные валюты зависят от настроек
        updateCurrencyAppearance(item, hiddenCurrencies.includes(currency));

        // Обработчик нажатия
        const toggle = item.querySelector('.visibility-toggle');
        toggle.addEventListener('click', async () => {
            if (currency === 'RUB') return;

            const isHidden = hiddenCurrencies.includes(currency);
            if (isHidden) {
                // Показываем валюту
                hiddenCurrencies = hiddenCurrencies.filter(c => c !== currency);
            } else {
                // Скрываем валюту
                hiddenCurrencies.push(currency);
            }

            // Обновляем внешний вид
            updateCurrencyAppearance(item, !isHidden);

            // Сохраняем настройки на сервере
            await apiService.updateSettings({
                hiddenCurrencies
            });
        });
    });

    // Обработчик кнопки "Назад"
    document.querySelector('.back-btn').addEventListener('click', () => {
        window.location.href = 'index.html';
    });
});
