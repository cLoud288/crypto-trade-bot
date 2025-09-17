import { apiService } from '../services/api.js';

document.addEventListener('DOMContentLoaded', () => {
    // Получаем валюту из URL
    const urlParams = new URLSearchParams(window.location.search);
    const currency = urlParams.get('currency')?.toUpperCase();
    
    if (!currency) {
        console.error('Валюта не указана');
        window.location.href = 'index.html';
        return;
    }

    // Обновляем заголовок с указанием валюты
    const pageTitle = document.querySelector('.page-title');
    if (pageTitle) {
        pageTitle.textContent = `Как вы хотите вывести ${currency}?`;
    }
    let innerHTML = `<div class="deposit-method" data-method="manual">
                <div class="method-icon">
                    <img src="assets/icons/card.svg" alt="Банковская карта">
                </div>
                <div class="method-info">
                    <h3>Банковская карта / Кошелек</h3>
                    <p>Вывод на реквизиты</p>
                </div>
            </div>`;
    if (currency == 'RUB'){
        innerHTML += `<div class="deposit-method" data-method="sbp">
                <div class="method-icon">
                    <img src="assets/icons/crypto.svg" alt="Crypto Bot">
                </div>
                <div class="method-info">
                    <h3>СБП</h3>
                    <p>Вывод через СБП</p>
                </div>
            </div>`;
    } else if (currency != 'RUB'){
        innerHTML += `<div class="deposit-method" data-method="cryptobot">
                <div class="method-icon">
                    <img src="assets/icons/crypto.svg" alt="Crypto Bot">
                </div>
                <div class="method-info">
                    <h3>Crypto Bot</h3>
                    <p>Вывод через Crypto Bot</p>
                </div>
            </div>`
    }
    document.getElementById('withdraw-methods-list').innerHTML = innerHTML;
    const withdrawMethods = document.querySelectorAll('.deposit-method');
    if (withdrawMethods.length === 0) {
        console.error('Не найдены элементы .deposit-method');
        return;
    }

    console.log('Найдено методов вывода:', withdrawMethods.length);

    // Добавляем обработчики для каждого метода
    withdrawMethods.forEach(method => {
        method.addEventListener('click', (e) => {
            e.preventDefault();
            const methodType = method.dataset.method;
            console.log('Выбран метод:', methodType);
            
            if (methodType === 'manual') {
                // Перенаправляем на страницу вывода с указанием валюты
                window.location.href = `withdraw.html?currency=${currency}`;
            } else if (methodType === 'cryptobot') {
                // Обрабатываем вывод через Crypto Bot
                handleCryptoBotWithdrawal(currency);
            } else if (methodType == 'sbp') {
                window.location.href = `withdraw.html?currency=${currency}&is_sbp=true`;
            }
        });
    });
});

// Функция для обработки вывода через Crypto Bot
async function handleCryptoBotWithdrawal(currency) {
    const tg = window.Telegram.WebApp;
    
    try {
        // Создаем модальное окно для ввода суммы в стиле Telegram
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Введите сумму ${currency}</h2>
                    <button class="close-button">&times;</button>
                </div>
                <div class="amount-input-wrapper">
                    <input type="number" class="amount-input" placeholder="0.00" min="1" step="1">
                    <span class="currency-label">${currency}</span>
                </div>
                <div class="quick-amounts">
                    <button class="quick-amount" data-amount="100">100 ${currency}</button>
                    <button class="quick-amount" data-amount="500">500 ${currency}</button>
                    <button class="quick-amount" data-amount="1000">1000 ${currency}</button>
                    <button class="quick-amount" data-amount="5000">5000 ${currency}</button>
                </div>
                <button class="continue-button" disabled>Продолжить</button>
            </div>
        `;

        // Добавляем стили для модального окна в стиле Telegram
        const style = document.createElement('style');
        style.textContent = `
            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
                backdrop-filter: blur(5px);
            }
            .modal-content {
                background: var(--tg-theme-bg-color, #fff);
                border-radius: 14px;
                width: 90%;
                max-width: 360px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            }
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 16px 20px;
                border-bottom: 1px solid rgba(0, 0, 0, 0.1);
            }
            .modal-header h2 {
                font-size: 18px;
                font-weight: 600;
                margin: 0;
                color: var(--tg-theme-text-color, #000);
            }
            .close-button {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: var(--tg-theme-hint-color, #999);
                padding: 0;
                line-height: 1;
            }
            .amount-input-wrapper {
                margin: 20px;
                padding: 12px 16px;
                background-color: var(--tg-theme-secondary-bg-color, #f5f5f5);
                border-radius: 10px;
                position: relative;
                display: flex;
                align-items: center;
            }
            .amount-input {
                flex: 1;
                border: none;
                background: transparent;
                font-size: 24px;
                font-weight: 500;
                color: var(--tg-theme-text-color, #000);
                outline: none;
                padding: 0;
                width: 100%;
            }
            .currency-label {
                font-size: 20px;
                color: var(--tg-theme-hint-color, #999);
                margin-left: 8px;
            }
            .quick-amounts {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 10px;
                padding: 0 20px 20px;
            }
            .quick-amount {
                background: var(--tg-theme-secondary-bg-color, #f1f1f1);
                border: none;
                border-radius: 10px;
                padding: 12px;
                font-size: 16px;
                color: var(--tg-theme-text-color, #000);
                cursor: pointer;
                transition: background-color 0.2s;
            }
            .quick-amount:hover {
                background: rgba(0, 0, 0, 0.05);
            }
            .continue-button {
                width: calc(100% - 40px);
                margin: 0 20px 20px;
                padding: 14px;
                border: none;
                border-radius: 10px;
                background: var(--tg-theme-button-color, #2481cc);
                color: var(--tg-theme-button-text-color, #fff);
                font-size: 16px;
                font-weight: 500;
                cursor: pointer;
                transition: opacity 0.2s;
            }
            .continue-button:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(modal);

        // Получаем элементы модального окна
        const closeButton = modal.querySelector('.close-button');
        const amountInput = modal.querySelector('.amount-input');
        const quickAmounts = modal.querySelectorAll('.quick-amount');
        const continueButton = modal.querySelector('.continue-button');

        // Обработчик для закрытия модального окна
        closeButton.addEventListener('click', () => {
            modal.remove();
            style.remove();
        });

        // Закрытие по клику вне модального окна
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                style.remove();
            }
        });

        // Обработчик для ввода суммы
        amountInput.addEventListener('input', () => {
            const amount = parseFloat(amountInput.value);
            continueButton.disabled = isNaN(amount) || amount <= 0;
        });

        // Обработчики для кнопок быстрого выбора суммы
        quickAmounts.forEach(button => {
            button.addEventListener('click', () => {
                const amount = button.dataset.amount;
                amountInput.value = amount;
                continueButton.disabled = false;
            });
        });

        // Обработчик для кнопки "Продолжить"
        continueButton.addEventListener('click', async () => {
            const amount = amountInput.value;
            modal.remove();
            style.remove();
            
            try {
                // Создаем запрос на вывод через Crypto Bot
                const response = await apiService.createWithdrawal({
                    currency: currency,
                    amount: parseFloat(amount),
                    method: 'cryptobot',
                    address: 'cryptobot' // Используем специальный адрес для Crypto Bot
                });
                
                if (response.success) {
                    // Показываем уведомление об успешном создании заявки
                    tg.showPopup({
                        title: 'Успешно!',
                        message: `Заявка на вывод ${amount} ${currency} успешно создана. Средства будут отправлены через Crypto Bot.`,
                        buttons: [{type: 'ok'}]
                    });
                    
                    // Перенаправляем на страницу с деталями валюты
                    setTimeout(() => {
                        if (currency === 'RUB') {
                            window.location.href = 'currency.html';
                        } else {
                            window.location.href = `crypto-details.html?crypto=${currency.toLowerCase()}`;
                        }
                    }, 2000);
                } else {
                    tg.showPopup({
                        title: 'Ошибка',
                        message: response.error || 'Произошла ошибка при создании заявки на вывод',
                        buttons: [{type: 'ok'}]
                    });
                }
            } catch (error) {
                console.error('Error creating withdrawal:', error);
                
                // Проверяем, является ли ошибка блокировкой пользователя
                if (error.response && error.response.status === 403 && 
                    error.responseData && error.responseData.detail === "user is blocked") {
                    // Ошибка уже обработана в API-сервисе
                    return;
                }
                
                // Проверяем текст ошибки
                let errorMessage = 'Произошла ошибка при создании заявки на вывод';
                if (error.message && error.message.includes('not enough balance')) {
                    errorMessage = `На вашем балансе недостаточно ${currency} для совершения этой операции`;
                }
                
                tg.showPopup({
                    title: 'Ошибка',
                    message: errorMessage,
                    buttons: [{type: 'ok'}]
                });
            }
        });

        // Фокус на поле ввода
        setTimeout(() => {
            amountInput.focus();
        }, 100);
    } catch (error) {
        console.error('Error showing modal:', error);
        tg.showAlert('Произошла ошибка. Пожалуйста, попробуйте позже.');
    }
} 