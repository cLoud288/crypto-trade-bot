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
        pageTitle.textContent = `Пополнение ${currency}`;
    }
    let innerHtml = `<div class="deposit-method" data-method="manual">
                <div class="method-icon">
                    <img src="assets/icons/card.svg" alt="Банковская карта">
                </div>
                <div class="method-info">
                    <h3>Bik pay</h3>
                    <p>Пополнить по реквизитам</p>
                </div>
            </div>`;
    if (currency == 'RUB'){
        innerHtml += `<div class="deposit-method" data-method="sbp">
                <div class="method-icon">
                    <img src="assets/icons/card.svg" alt="Банковская карта">
                </div>
                <div class="method-info">
                    <h3>Bik pay(СБП)</h3>
                    <p>Пополнить через СБП</p>
                </div>
            </div>`;
        innerHtml += `<div class="deposit-method" data-method="oneplat">
                <div class="method-icon">
                    <img src="assets/icons/oneplat.svg" alt="OnePlat">
                </div>
                <div class="method-info">
                    <h3>OnePlat</h3>
                    <p>Быстрое пополнение картой</p>
                </div>`;
    } else if (currency != 'RUB'){
        innerHtml += `<div class="deposit-method" data-method="cryptobot">
                <div class="method-icon">
                    <img src="assets/icons/crypto.svg" alt="Crypto Bot">
                </div>
                <div class="method-info">
                    <h3>Crypto Bot</h3>
                    <p>Пополнить через Crypto Bot</p>
                </div>
            </div>`;
    }
    document.getElementById('deposit-methods-list').innerHTML = innerHtml;

    // Добавляем обработчик для выбора метода оплаты
    document.querySelectorAll('.deposit-method').forEach(method => {
        console.log('Добавляем обработчик для метода:', method);
        method.addEventListener('click', () => {
           showAmountModal(method.dataset.method);
        });
    });
});

function showAmountModal(method) {
    // Получаем валюту из URL
    const urlParams = new URLSearchParams(window.location.search);
    const currency = urlParams.get('currency')?.toUpperCase();
    
    console.log('Открываем модальное окно для метода:', method);
    
    console.log('Текущий путь:', window.location.pathname);
    console.log('Определенная валюта:', currency);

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
        try{
            await apiService.createDeposit({
                amount: parseFloat(amount),
                currency: currency,
                method: method
            });
        } catch (error) {
            console.error('Произошла ошибка при создании депозита:', error);
            alert('Произошла ошибка при создании депозита. Попробуйте позже.');
        }
    });

    // Фокус на поле ввода
    setTimeout(() => {
        amountInput.focus();
    }, 100);
}

function showBankCardModal(cardDetails, amount, depositId) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2>Пополнение баланса</h2>
                <button class="close-button" onclick="this.closest('.modal').remove()">×</button>
            </div>
            <div class="card-details">
                <p>Сумма: <strong>${amount} USDT</strong></p>
                <p>Номер карты: <strong>${cardDetails.number}</strong></p>
                <button class="copy-button" data-copy="${cardDetails.number}">
                    <span class="copy-icon">📋</span>
                    <span class="copy-text">Копировать</span>
                </button>
            </div>
            <div class="instructions">
                <p>1. Выполните перевод точно указанной суммы</p>
                <p>2. Сохраните чек или скриншот перевода</p>
                <p>3. После выполнения перевода нажмите кнопку "Я оплатил"</p>
            </div>
            <div class="modal-footer">
                <button class="primary-button" onclick="confirmPayment('${depositId}')">Я оплатил</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Добавляем обработчик для кнопки копирования
    const copyButton = modal.querySelector('.copy-button');
    copyButton.addEventListener('click', () => {
        const textToCopy = copyButton.dataset.copy;
        navigator.clipboard.writeText(textToCopy);
        copyButton.classList.add('copied');
        setTimeout(() => copyButton.classList.remove('copied'), 2000);
    });
}

async function confirmPayment(depositId) {
    try {
        const result = await apiService.confirmDeposit(depositId);
        if (result.success) {
            closeModal();
            showMessage('Спасибо! Мы проверим ваш платеж и зачислим средства.');
            // Начинаем проверять статус депозита
            startCheckingDepositStatus(depositId);
        } else {
            showError(result.error || 'Ошибка при подтверждении платежа');
        }
    } catch (error) {
        console.error('Error confirming payment:', error);
        showError('Произошла ошибка при подтверждении платежа');
    }
}

function closeModal() {
    const modal = document.querySelector('.modal');
    if (modal) {
        modal.remove();
    }
}

function showMessage(message, type = 'success') {
    const messageElement = document.createElement('div');
    messageElement.className = `message ${type}`;
    messageElement.textContent = message;
    document.body.appendChild(messageElement);
    setTimeout(() => {
        messageElement.remove();
    }, 3000);
}

function showError(message) {
    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.textContent = message;
    errorElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: #ff4444;
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        z-index: 1000;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    `;
    
    document.body.appendChild(errorElement);
    
    setTimeout(() => {
        errorElement.remove();
    }, 5000); // Увеличил время показа до 5 секунд
}

async function startCheckingDepositStatus(depositId) {
    const checkStatus = async () => {
        try {
            const result = await apiService.checkDepositStatus(depositId);
            if (result.success) {
                switch (result.status) {
                    case 'completed':
                        showMessage('Депозит успешно зачислен!');
                        return true;
                    case 'failed':
                        showError('Ошибка при обработке депозита');
                        return true;
                    default:
                        return false;
                }
            }
            return false;
        } catch (error) {
            console.error('Error checking deposit status:', error);
            return false;
        }
    };

    // Проверяем статус каждые 5 секунд
    const interval = setInterval(async () => {
        const finished = await checkStatus();
        if (finished) {
            clearInterval(interval);
        }
    }, 5000);
}

// Функция для обработки ответа от сервера
function handleDepositResponse(response, method, amount, currency) {
    // Создаем информационное окно для OnePlat
    if (method === 'oneplat') {
        // Проверяем, что ответ не null
        if (!response) {
            showError('Сервер вернул пустой ответ. Пожалуйста, попробуйте позже или выберите другой метод оплаты.');
            return;
        }
        
        const infoModal = document.createElement('div');
        infoModal.className = 'modal';
        infoModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Информация о платеже OnePlat</h2>
                    <button class="close-button">&times;</button>
                </div>
                <div class="payment-info">
                    <p>Сумма: ${amount} ${currency}</p>
                    <p>Метод: OnePlat</p>
                    <p>Статус: ${response && response.payment_url ? 'Создан' : 'В обработке'}</p>
                    ${response && response.payment_url ? `<p>URL платежа: <a href="${response.payment_url}" target="_blank">${response.payment_url}</a></p>` : '<p>URL платежа: Ожидание...</p>'}
                    ${response && response.deposit_id ? `<p>ID депозита: ${response.deposit_id}</p>` : ''}
                    <p class="info-message">Ваш платеж обрабатывается. Пожалуйста, подождите...</p>
                </div>
                <div class="modal-actions">
                    ${response && response.payment_url ? `<button class="primary-button" id="goToPayment">Перейти к оплате</button>` : ''}
                    <button class="secondary-button" id="closeInfoModal">Закрыть</button>
                </div>
            </div>
        `;
        
        // Добавляем стили для информационного сообщения
        const style = document.createElement('style');
        style.textContent = `
            .info-message {
                background-color: rgba(33, 150, 243, 0.1);
                color: #2196F3;
                padding: 10px;
                border-radius: 5px;
                margin-top: 10px;
                font-size: 14px;
            }
            .primary-button {
                background-color: var(--tg-theme-button-color, #2481cc);
                color: var(--tg-theme-button-text-color, #fff);
                border: none;
                padding: 10px 15px;
                border-radius: 5px;
                cursor: pointer;
                margin-right: 10px;
            }
            .secondary-button {
                background-color: transparent;
                color: var(--tg-theme-text-color, #000);
                border: 1px solid var(--tg-theme-button-color, #2481cc);
                padding: 10px 15px;
                border-radius: 5px;
                cursor: pointer;
            }
            .modal-actions {
                display: flex;
                justify-content: flex-end;
                margin-top: 20px;
            }
            .payment-info {
                margin-bottom: 20px;
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(infoModal);
        
        // Обработчики для кнопок
        const closeBtn = infoModal.querySelector('.close-button');
        const closeModalBtn = infoModal.querySelector('#closeInfoModal');
        const goToPaymentBtn = infoModal.querySelector('#goToPayment');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                infoModal.remove();
                style.remove();
            });
        }
        
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                infoModal.remove();
                style.remove();
            });
        }
        
        if (goToPaymentBtn && response && response.payment_url) {
            goToPaymentBtn.addEventListener('click', () => {
                window.location.href = response.payment_url;
                infoModal.remove();
                style.remove();
            });
        }
        
        // Закрытие по клику вне модального окна
        infoModal.addEventListener('click', (e) => {
            if (e.target === infoModal) {
                infoModal.remove();
                style.remove();
            }
        });
        
        // Если есть URL для оплаты, перенаправляем через 3 секунды
        if (response && response.payment_url) {
            setTimeout(() => {
                window.location.href = response.payment_url;
            }, 3000);
        } else {
            // Если URL нет, показываем сообщение и предлагаем попробовать другой метод
            const infoMessage = infoModal.querySelector('.info-message');
            if (infoMessage) {
                infoMessage.textContent = 'Не удалось получить URL для оплаты. Пожалуйста, попробуйте позже или выберите другой метод оплаты.';
                infoMessage.style.backgroundColor = 'rgba(244, 67, 54, 0.1)';
                infoMessage.style.color = '#F44336';
            }
        }
        
        return; // Прерываем выполнение функции, так как мы уже обработали OnePlat
    }

    // Обработка для других методов оплаты (существующая логика)
    // Создаем и показываем уведомление для Cryptobot
    if (method === 'cryptobot') {
        const notification = document.createElement('div');
        notification.className = 'telegram-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-header">
                    <div class="bot-avatar-placeholder">🤖</div>
                    <div class="notification-title">CryptoBot</div>
                </div>
                <div class="notification-message">
                    ✉️ Инструкции по оплате отправлены в чат с ботом
                </div>
            </div>
        `;

        // Добавляем стили для уведомления
        const style = document.createElement('style');
        style.textContent = `
            .telegram-notification {
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: var(--tg-theme-bg-color);
                border-radius: 12px;
                padding: 16px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                z-index: 1000;
                animation: slideIn 0.3s ease-out;
                border: 1px solid var(--tg-theme-hint-color);
            }

            .notification-content {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .notification-header {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .bot-avatar-placeholder {
                width: 24px;
                height: 24px;
                background: var(--tg-theme-button-color);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 14px;
            }

            .notification-title {
                font-weight: 500;
                color: var(--tg-theme-text-color);
            }

            .notification-message {
                color: var(--tg-theme-text-color);
                opacity: 0.8;
            }

            @keyframes slideIn {
                from {
                    transform: translate(-50%, -100%);
                    opacity: 0;
                }
                to {
                    transform: translate(-50%, 0);
                    opacity: 1;
                }
            }

            @keyframes slideOut {
                from {
                    transform: translate(-50%, 0);
                    opacity: 1;
                }
                to {
                    transform: translate(-50%, -100%);
                    opacity: 0;
                }
            }
        `;

        document.head.appendChild(style);
        document.body.appendChild(notification);

        // Закрываем уведомление через 3 секунды
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                notification.remove();
                style.remove();
            }, 300);
        }, 3000);

        // Закрываем WebApp через 3.5 секунды
        setTimeout(() => {
            const tg = window.Telegram.WebApp;
            tg.close();
        }, 3500);

        // Перенаправляем на URL оплаты
        if (response.bot_invoice_url) {
            window.location.href = response.bot_invoice_url;
        }
    } else if (method === 'manual') {
        // Для ручного метода показываем инструкции
        showMessage(`Переведите ${amount} ${currency} на указанный адрес: ${response.wallet_address}`);
    }

    // Начинаем проверять статус депозита, если есть ID
    if (response.deposit_id) {
        startCheckingDepositStatus(response.deposit_id);
    }
}

// Вынесем обработку ошибок в отдельную функцию
function handleDepositError(error) {
    let errorMessage = 'Ошибка при создании депозита. ';
    if (error.data?.detail) {
        errorMessage += Array.isArray(error.data.detail) 
            ? error.data.detail[0].msg 
            : error.data.detail;
    } else {
        errorMessage += 'Пожалуйста, попробуйте еще раз.';
    }
    
    showError(errorMessage);
}

// Функция для отображения формы криптобота
function showCryptobotForm() {
    const formContainer = document.querySelector('.payment-form');
    formContainer.innerHTML = `
        <div class="amount-input">
            <label>Сумма пополнения</label>
            <input type="number" id="amount" placeholder="Введите сумму" min="1" step="1">
            <span class="currency-label">₽</span>
        </div>
        <button class="submit-btn" id="submitPayment">Перейти к оплате</button>
    `;

    // Добавляем обработчик для кнопки оплаты
    document.getElementById('submitPayment').addEventListener('click', handleCryptobotPayment);
}

// Функция для обработки оплаты через криптобота
async function handleCryptobotPayment() {
    try {
        const amount = document.getElementById('amount').value;
        const urlParams = new URLSearchParams(window.location.search);
        const currency = urlParams.get('currency') || 'RUB';
        
        if (!amount || amount <= 0) {
            tg.showPopup({
                title: 'Ошибка',
                message: 'Введите корректную сумму',
                buttons: [{ type: 'ok' }]
            });
            return;
        }

        // Показываем индикатор загрузки
        const submitBtn = document.getElementById('submitPayment');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Создание платежа...';

        try {
            // Используем существующий метод createDeposit с типом cryptobot
            const response = await apiService.createDeposit({
                amount: parseFloat(amount),
                currency: currency,
                method: 'cryptobot' // Используем значение из DepositMethodsEnum
            });

            // Обрабатываем ответ через существующую функцию
            handleDepositResponse(response, 'cryptobot', amount, currency);

        } finally {
            // Восстанавливаем кнопку
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }

    } catch (error) {
        console.error('Error creating cryptobot payment:', error);
        handleDepositError(error);
    }
}

// Функция для отображения формы OnePlat
function showOnePlatForm() {
    const formContainer = document.querySelector('.payment-form');
    formContainer.innerHTML = `
        <div class="amount-input">
            <label>Сумма пополнения</label>
            <input type="number" id="amount" placeholder="Введите сумму" min="1" step="1">
            <span class="currency-label">₽</span>
        </div>
        <button class="submit-btn" id="submitPayment">Перейти к оплате</button>
    `;

    // Добавляем обработчик для кнопки оплаты
    document.getElementById('submitPayment').addEventListener('click', handleOnePlatPayment);
}

// Функция для обработки оплаты через OnePlat
async function handleOnePlatPayment() {
    try {
        const amount = document.getElementById('amount').value;
        const urlParams = new URLSearchParams(window.location.search);
        const currency = urlParams.get('currency') || 'RUB';
        
        if (!amount || amount <= 0) {
            showError('Введите корректную сумму');
            return;
        }

        // Показываем индикатор загрузки
        const submitBtn = document.getElementById('submitPayment');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Создание платежа...';

        try {
            // Создаем информационное окно с индикатором загрузки
            const loadingModal = document.createElement('div');
            loadingModal.className = 'modal';
            loadingModal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Создание платежа</h2>
                    </div>
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>Создание платежа OnePlat...</p>
                        <p>Сумма: ${amount} ${currency}</p>
                    </div>
                </div>
            `;
            
            // Добавляем стили для индикатора загрузки
            const loadingStyle = document.createElement('style');
            loadingStyle.textContent = `
                .loading-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    padding: 20px;
                }
                .loading-spinner {
                    border: 4px solid rgba(0, 0, 0, 0.1);
                    border-radius: 50%;
                    border-top: 4px solid var(--tg-theme-button-color, #2481cc);
                    width: 40px;
                    height: 40px;
                    animation: spin 1s linear infinite;
                    margin-bottom: 15px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            
            document.head.appendChild(loadingStyle);
            document.body.appendChild(loadingModal);
            
            // Используем существующий метод createDeposit с типом oneplat
            const response = await apiService.createDeposit({
                amount: parseFloat(amount),
                currency: currency,
                method: 'oneplat'
            });

            console.log('Ответ от сервера OnePlat:', response);
            
            // Удаляем индикатор загрузки
            loadingModal.remove();
            loadingStyle.remove();
            
            // Обрабатываем ответ через существующую функцию
            handleDepositResponse(response, 'oneplat', amount, currency);

        } finally {
            // Восстанавливаем кнопку
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }

    } catch (error) {
        console.error('Error creating OnePlat payment:', error);
        
        // Показываем подробную информацию об ошибке
        const errorModal = document.createElement('div');
        errorModal.className = 'modal';
        errorModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Ошибка при создании платежа</h2>
                    <button class="close-button">&times;</button>
                </div>
                <div class="error-container">
                    <p class="error-message">${error.message || 'Произошла ошибка при создании платежа'}</p>
                    <p>Пожалуйста, попробуйте позже или выберите другой метод оплаты.</p>
                    <div class="error-details">
                        <p>Технические детали:</p>
                        <pre>${JSON.stringify(error, null, 2)}</pre>
                    </div>
                </div>
                <div class="modal-actions">
                    <button class="secondary-button" id="closeErrorModal">Закрыть</button>
                </div>
            </div>
        `;
        
        // Добавляем стили для ошибки
        const errorStyle = document.createElement('style');
        errorStyle.textContent = `
            .error-container {
                padding: 15px;
            }
            .error-message {
                color: #F44336;
                font-weight: bold;
                margin-bottom: 10px;
            }
            .error-details {
                background-color: rgba(0, 0, 0, 0.05);
                padding: 10px;
                border-radius: 5px;
                margin-top: 15px;
                max-height: 150px;
                overflow-y: auto;
            }
            .error-details pre {
                white-space: pre-wrap;
                word-break: break-all;
                font-family: monospace;
                font-size: 12px;
            }
        `;
        
        document.head.appendChild(errorStyle);
        document.body.appendChild(errorModal);
        
        // Обработчики для кнопок
        const closeBtn = errorModal.querySelector('.close-button');
        const closeModalBtn = errorModal.querySelector('#closeErrorModal');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                errorModal.remove();
                errorStyle.remove();
            });
        }
        
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                errorModal.remove();
                errorStyle.remove();
            });
        }
        
        // Закрытие по клику вне модального окна
        errorModal.addEventListener('click', (e) => {
            if (e.target === errorModal) {
                errorModal.remove();
                errorStyle.remove();
            }
        });
        
        handleDepositError(error);
    }
}

// Функция для отображения формы с реквизитами банковской карты
function showBankCardForm(amount, currency, depositId, cardDetails) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2>Пополнение баланса</h2>
                <button class="close-button">&times;</button>
            </div>
            <div class="card-details">
                <p>Сумма: <strong>${amount} ${currency}</strong></p>
                <p>Номер карты: <strong>${cardDetails.number || '1234 5678 9012 3456'}</strong></p>
                <button class="copy-button" data-copy="${cardDetails.number || '1234567890123456'}">
                    <span class="copy-icon">📋</span>
                    <span class="copy-text">Копировать</span>
                </button>
            </div>
            <div class="instructions">
                <p>1. Выполните перевод точно указанной суммы</p>
                <p>2. Сохраните чек или скриншот перевода</p>
                <p>3. После выполнения перевода нажмите кнопку "Я оплатил"</p>
            </div>
            <div class="modal-footer">
                <button class="primary-button" id="confirmPaymentBtn">Я оплатил</button>
            </div>
        </div>
    `;
    
    // Добавляем стили для модального окна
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
        .card-details {
            padding: 20px;
            border-bottom: 1px solid rgba(0, 0, 0, 0.1);
        }
        .card-details p {
            margin: 8px 0;
        }
        .copy-button {
            display: flex;
            align-items: center;
            background: var(--tg-theme-secondary-bg-color, #f1f1f1);
            border: none;
            border-radius: 8px;
            padding: 8px 12px;
            margin-top: 10px;
            cursor: pointer;
        }
        .copy-icon {
            margin-right: 8px;
        }
        .instructions {
            padding: 20px;
        }
        .instructions p {
            margin: 8px 0;
        }
        .modal-footer {
            padding: 0 20px 20px;
        }
        .primary-button {
            width: 100%;
            padding: 14px;
            border: none;
            border-radius: 10px;
            background: var(--tg-theme-button-color, #2481cc);
            color: var(--tg-theme-button-text-color, #fff);
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(modal);
    
    // Добавляем обработчики событий
    const closeButton = modal.querySelector('.close-button');
    closeButton.addEventListener('click', () => {
        modal.remove();
        style.remove();
    });
    
    // Обработчик для кнопки копирования
    const copyButton = modal.querySelector('.copy-button');
    copyButton.addEventListener('click', () => {
        const textToCopy = copyButton.dataset.copy;
        navigator.clipboard.writeText(textToCopy)
            .then(() => {
                copyButton.innerHTML = '<span class="copy-icon">✓</span><span class="copy-text">Скопировано</span>';
                setTimeout(() => {
                    copyButton.innerHTML = '<span class="copy-icon">📋</span><span class="copy-text">Копировать</span>';
                }, 2000);
            })
            .catch(err => {
                console.error('Ошибка при копировании текста: ', err);
            });
    });
    
    // Обработчик для кнопки "Я оплатил"
    const confirmButton = modal.querySelector('#confirmPaymentBtn');
    confirmButton.addEventListener('click', async () => {
        try {
            // Отправляем запрос на подтверждение оплаты
            const response = await apiService.updateDepositStatus(depositId, 'pending');
            
            // Закрываем модальное окно
            modal.remove();
            style.remove();
            
            // Показываем уведомление об успешном подтверждении
            const tg = window.Telegram.WebApp;
            tg.showPopup({
                title: 'Успешно',
                message: 'Ваш платеж отмечен как оплаченный и ожидает подтверждения',
                buttons: [{type: 'ok'}]
            });
            
            // Перенаправляем на страницу с деталями валюты
            setTimeout(() => {
                if (currency === 'RUB') {
                    window.location.href = 'currency.html?currency=RUB';
                } else {
                    window.location.href = `crypto-details.html?crypto=${currency.toLowerCase()}`;
                }
            }, 2000);
        } catch (error) {
            console.error('Ошибка при подтверждении оплаты:', error);
            
            // Показываем ошибку пользователю
            const tg = window.Telegram.WebApp;
            tg.showPopup({
                title: 'Ошибка',
                message: 'Произошла ошибка при подтверждении оплаты. Пожалуйста, попробуйте позже.',
                buttons: [{type: 'ok'}]
            });
        }
    });
}
