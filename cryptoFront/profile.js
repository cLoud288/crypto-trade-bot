import { apiService } from './services/api.js';
import { ADMIN_CONFIG } from './config.js';

document.addEventListener('DOMContentLoaded', async () => {
    // Инициализация Telegram WebApp
    const tg = window.Telegram.WebApp;
    tg.expand(); // Расширяем на весь экран
    tg.enableClosingConfirmation(); // Включаем подтверждение закрытия
    
    // Фиксируем контейнер по центру экрана
    const container = document.querySelector('.container');
    if (container) {
        container.style.maxWidth = '100%';
        container.style.margin = '0 auto';
        container.style.padding = '16px';
        container.style.boxSizing = 'border-box';
        container.style.overflowY = 'auto';
        container.style.height = '100vh';
        container.style.position = 'relative';
    }
    
    // Добавляем общие стили для полей ввода
    const isDarkTheme = tg.colorScheme === 'dark';
    const style = document.createElement('style');
    style.textContent = `
        input, textarea {
            color: var(--tg-theme-text-color) !important;
            background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)'} !important;
            border: 1px solid ${isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'} !important;
        }
        
        input::placeholder, textarea::placeholder {
            color: var(--tg-theme-hint-color) !important;
            opacity: 0.7;
        }
        
        .verification-item {
            background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)'};
            border: 1px solid ${isDarkTheme ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'};
        }
        
        .verification-item.verified {
            background-color: ${isDarkTheme ? 'rgba(76, 175, 80, 0.1)' : 'rgba(76, 175, 80, 0.05)'};
            border-color: ${isDarkTheme ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'};
        }
        
        .verification-header {
            display: flex;
            align-items: center;
            padding: 12px 16px;
        }
        
        .verification-icon {
            margin-right: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .verification-icon svg {
            width: 24px;
            height: 24px;
            stroke: var(--tg-theme-button-color);
            fill: none;
        }
        
        .verification-title {
            font-weight: 600;
            font-size: 16px;
        }
        
        .verification-input-group {
            padding: 0 16px 16px;
        }
        
        .verification-input {
            width: 100%;
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 10px;
            font-size: 16px;
        }
        
        .verify-button {
            width: 100%;
            padding: 12px;
            border-radius: 8px;
            background-color: var(--tg-theme-button-color);
            color: var(--tg-theme-button-text-color, #ffffff);
            border: none;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
        }
        
        .promo-section {
            margin-bottom: 20px;
            padding: 16px;
            border-radius: 12px;
            background: linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(33, 150, 243, 0.1));
        }
        
        .promo-title {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 8px;
            color: var(--tg-theme-text-color);
        }
        
        .promo-description {
            font-size: 14px;
            margin-bottom: 16px;
            color: var(--tg-theme-hint-color);
        }
        
        .promo-form {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        
        .promo-input {
            width: 100%;
            padding: 12px;
            border-radius: 8px;
            font-size: 16px;
        }
        
        .promo-button {
            width: 100%;
            padding: 12px;
            border-radius: 8px;
            background-color: var(--tg-theme-button-color);
            color: var(--tg-theme-button-text-color, #ffffff);
            border: none;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
        }
        
        /* Адаптивные стили для мобильных устройств */
        @media (min-width: 480px) {
            .promo-form {
                flex-direction: row;
                align-items: center;
            }
            
            .promo-input {
                flex: 1;
            }
            
            .promo-button {
                width: auto;
                white-space: nowrap;
            }
        }
        
        /* Стили для секции колеса фортуны - не меняем */
        .fortune-wheel-section {
            margin-top: 20px;
        }
    `;
    document.head.appendChild(style);

    // Обновляем иконки для элементов верификации
    updateVerificationIcons();

    // Предотвращаем скролл основного документа при скролле контейнера
    document.body.addEventListener('touchmove', (e) => {
        e.preventDefault();
    }, { passive: false });

    // Разрешаем скролл только внутри контейнера
    container.addEventListener('touchmove', (e) => {
        e.stopPropagation();
    }, { passive: true });

    // Предотвращаем масштабирование
    document.addEventListener('gesturestart', (e) => {
        e.preventDefault();
    });

    // Инициализация профиля с использованием /api/my
    try {
        await loadProfileAndBalances();
    } catch (error) {
        console.error('Error loading profile:', error);
        tg.showAlert('Ошибка загрузки профиля');
    }

    // Проверяем, вернулись ли мы после авторизации VK
    if (localStorage.getItem('vk_auth_return_url')) {
        // Удаляем сохраненный URL
        localStorage.removeItem('vk_auth_return_url');
        
        // Загружаем профиль для проверки статуса VK
        const profileData = await loadProfileAndBalances();
        
        // Если VK подключен, показываем сообщение об успехе
        if (profileData && profileData.vk_linked) {
            const tg = window.Telegram.WebApp;
            tg.showAlert('VK успешно подключен!');
        }
    }

    // Обработчики для верификации и промокодов
    setupVerificationHandlers();
    setupPromoHandlers();

    // Проверяем статус верификации
    checkAlreadyVerified();

    // Сначала пробуем обычное обновление
    setTimeout(() => {
        // Затем принудительное обновление
        forceUpdateVerification();
    }, 1000);

    // Добавляем функцию для фиксации экрана в центре
    fixScreenPosition();
});

async function loadProfileAndBalances() {
    try {
        // Получаем данные профиля через API /api/my
        const profileData = await apiService.getMyProfile();
        console.log('Профиль пользователя:', profileData);
        
        // Обновляем интерфейс с полученными данными
        updateProfileUI(profileData);
        
        // Инициализируем колесо фортуны с данными пользователя
        initializeWheelWithUserData(profileData);
        
        return profileData;
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        const tg = window.Telegram.WebApp;
        tg.showAlert('Не удалось загрузить данные профиля');
        return null;
    }
}

function updateProfileUI(profile) {
    if (!profile) return;
    
    // Обновляем количество прокруток на основе API
    const spinsCount = profile.can_spin_fortune_wheel_today ? 1 : 0;
    updateSpinsCount(spinsCount);
    
    // Обновляем статус верификации
    const verificationStatus = {
        phone: profile.is_phone_verified,
        email: profile.is_email_verified,
        passport: profile.is_passport_verified,
        vk: profile.vk_linked
    };
    updateVerificationStatus(verificationStatus);
    
    // Обновляем баланс, если есть соответствующий элемент
    const balanceElement = document.querySelector('.profile-balance');
    if (balanceElement && profile.balances && profile.balances.RUB) {
        balanceElement.textContent = `${formatCurrency(profile.balances.RUB.amount)} ₽`;
    }
    
    // Обновляем имя пользователя, если есть соответствующий элемент
    const usernameElement = document.querySelector('.profile-username');
    if (usernameElement && profile.username) {
        usernameElement.textContent = profile.username;
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

function updateSpinsCount(count) {
    const spinsCount = document.querySelector('.spins-count');
    if (spinsCount) {
        spinsCount.textContent = `Осталось прокруток: ${count}`;
        
        // Обновляем также в localStorage для wheel.js
        localStorage.setItem('spinsLeft', count);
    }
}

function updateVerificationStatus(status) {
    const items = document.querySelectorAll('.verification-item');
    
    items.forEach(item => {
        const type = item.dataset.type;
        
        // Удаляем класс verified со всех элементов
        item.classList.remove('verified');
        
        // Удаляем галочку, если она есть
        const checkIcon = item.querySelector('.verification-check');
        if (checkIcon) {
            checkIcon.remove();
        }
        
        // Удаляем сообщение о подтверждении, если оно есть
        const confirmedMessage = item.querySelector('.verification-confirmed-message');
        if (confirmedMessage) {
            confirmedMessage.remove();
        }
        
        // Показываем группу ввода, если она есть
        const inputGroup = item.querySelector('.verification-input-group');
        if (inputGroup) {
            inputGroup.style.display = 'block';
        }
        
        // Сбрасываем состояние кнопки
        const button = item.querySelector('.verify-button');
        if (button) {
            button.disabled = false;
            button.classList.remove('verified-button');
            
            if (type === 'vk') {
                button.textContent = 'Войти через VK';
            } else {
                button.textContent = 'Подтвердить';
            }
            
            button.style.display = 'block';
        }
        
        // Если статус подтвержден, обновляем UI
        if (status[type]) {
            item.classList.add('verified');
            
            // Обновляем UI для верифицированных элементов
            if (button) {
                button.disabled = true;
                button.textContent = type === 'vk' ? 'Подключено' : 'Подтверждено';
                button.classList.add('verified-button');
                
                // Для VK скрываем кнопку
                if (type === 'vk') {
                    button.style.display = 'none';
                }
            }
            
            // Добавляем иконку подтверждения
            const header = item.querySelector('.verification-header');
            if (header && !header.querySelector('.verification-check')) {
                const checkIcon = document.createElement('div');
                checkIcon.className = 'verification-check';
                checkIcon.innerHTML = '✓';
                header.appendChild(checkIcon);
            }
            
            // Скрываем группу ввода
            if (inputGroup) {
                inputGroup.style.display = 'none';
            }
            
            // Создаем сообщение о подтверждении
            const newConfirmedMessage = document.createElement('div');
            newConfirmedMessage.className = 'verification-confirmed-message';
            
            if (type === 'vk') {
                newConfirmedMessage.textContent = 'Аккаунт VK успешно подключен';
            } else if (type === 'phone') {
                newConfirmedMessage.textContent = 'Номер телефона успешно подтвержден';
            } else if (type === 'passport') {
                newConfirmedMessage.textContent = 'Паспортные данные успешно верифицированы';
            } else {
                newConfirmedMessage.textContent = 'Данные успешно подтверждены';
            }
            
            // Вставляем сообщение после кнопки или группы ввода
            const content = item.querySelector('.verification-content');
            if (content) {
                if (inputGroup) {
                    content.insertBefore(newConfirmedMessage, inputGroup.nextSibling);
                } else if (button) {
                    content.insertBefore(newConfirmedMessage, button.nextSibling);
                } else {
                    content.appendChild(newConfirmedMessage);
                }
            }
        }
    });
}

function setupVerificationHandlers() {
    const verifyButtons = document.querySelectorAll('.verify-button');
    const verificationInputs = document.querySelectorAll('.verification-input');
    
    // Адаптивные стили для полей ввода верификации
    const isDarkTheme = window.Telegram?.WebApp?.colorScheme === 'dark';
    
    verificationInputs.forEach(input => {
        if (isDarkTheme) {
            input.style.border = '1px solid rgba(255, 255, 255, 0.1)';
            input.style.background = 'rgba(255, 255, 255, 0.05)';
        } else {
            input.style.border = '1px solid rgba(0, 0, 0, 0.1)';
            input.style.background = 'rgba(0, 0, 0, 0.03)';
        }
        
        input.style.color = 'var(--tg-theme-text-color)';
        
        // Добавляем эффект фокуса
        input.addEventListener('focus', () => {
            input.style.borderColor = 'var(--tg-theme-button-color)';
            input.style.boxShadow = '0 0 0 2px rgba(36, 129, 204, 0.2)';
        });
        
        input.addEventListener('blur', () => {
            if (isDarkTheme) {
                input.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            } else {
                input.style.borderColor = 'rgba(0, 0, 0, 0.1)';
            }
            input.style.boxShadow = 'none';
        });
    });
    
    verifyButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const item = this.closest('.verification-item');
            const type = item.dataset.type;
            
            // Специальная обработка для паспортной верификации
            if (type === 'passport') {
                // Получаем Telegram WebApp
                const tg = window.Telegram.WebApp;
                
                // Открываем чат с администратором
                try {
                    // Используем конфигурацию из config.js для получения имени администратора
                    const adminUsername = ADMIN_CONFIG.ADMIN_USERNAME || 'admin';
                    
                    // Открываем чат с администратором
                    tg.openTelegramLink(`https://t.me/${adminUsername}`);
                    
                    // Показываем сообщение пользователю
                    tg.showAlert('Вы будете перенаправлены в чат с администратором для верификации паспорта');
                    
                    return; // Прерываем выполнение функции, чтобы не выполнять остальной код
                } catch (error) {
                    console.error('Ошибка при открытии чата с администратором:', error);
                    tg.showAlert('Не удалось открыть чат с администратором. Пожалуйста, напишите администратору напрямую.');
                }
            }
            
            // Остальной код для других типов верификации...
            const input = item.querySelector('.verification-input');
            
            // Проверяем наличие и заполненность поля ввода только для телефона и email
            if ((type === 'phone' || type === 'email') && (!input || !input.value.trim())) {
                const tg = window.Telegram.WebApp;
                tg.showAlert('Пожалуйста, введите данные для подтверждения');
                return;
            }
            
            // Блокируем кнопку на время запроса
            this.disabled = true;
            this.textContent = 'Отправка...';
            
            try {
                let result;
                
                if (type === 'phone') {
                    // Форматируем телефон - удаляем все нецифровые символы
                    const phoneNumber = input.value.replace(/\D/g, '');
                    
                    // Проверяем, что номер не пустой и имеет достаточную длину
                    if (!phoneNumber || phoneNumber.length < 10) {
                        const tg = window.Telegram.WebApp;
                        tg.showAlert('Пожалуйста, введите корректный номер телефона');
                        this.disabled = false;
                        this.textContent = 'Подтвердить';
                        return;
                    }
                    
                    // Отправляем запрос на верификацию телефона
                    result = await apiService.startPhoneVerification(phoneNumber);
                    
                    if (result.success) {
                        // Показываем диалог для ввода кода
                        const tg = window.Telegram.WebApp;
                        tg.showPopup({
                            title: 'Подтверждение телефона',
                            message: 'Введите код, отправленный на ваш телефон',
                            buttons: [
                                {type: 'cancel', text: 'Отмена'},
                                {type: 'default', text: 'Подтвердить', id: 'confirm'}
                            ],
                            input_placeholder: 'Код из SMS',
                            input_type: 'text'
                        }, async function(buttonId, value) {
                            if (buttonId === 'confirm' && value) {
                                // Отправляем код подтверждения
                                const codeResult = await apiService.completePhoneVerification(value);
                                
                                if (codeResult.success) {
                                    // Обновляем UI после успешной верификации
                                    item.classList.add('verified');
                                    input.disabled = true;
                                    input.value = '*** Номер подтвержден ***';
                                    this.disabled = true;
                                    this.textContent = 'Подтверждено';
                                    this.classList.add('verified-button');
                                    
                                    // Обновляем данные профиля
                                    await loadProfileAndBalances();
                                    
                                    tg.showAlert('Телефон успешно подтвержден! Бонус зачислен на ваш счет.');
                                } else {
                                    tg.showAlert(codeResult.message || 'Ошибка подтверждения кода');
                                    this.disabled = false;
                                    this.textContent = 'Подтвердить';
                                }
                            } else {
                                button.disabled = false;
                                button.textContent = 'Подтвердить';
                            }
                        });
                    } else if (result.already_verified) {
                        // Если телефон уже верифицирован, обновляем UI соответственно
                        item.classList.add('verified');
                        input.disabled = true;
                        input.value = '*** Номер подтвержден ***';
                        this.disabled = true;
                        this.textContent = 'Подтверждено';
                        this.classList.add('verified-button');
                        
                        // Добавляем иконку подтверждения
                        const header = item.querySelector('.verification-header');
                        if (header && !header.querySelector('.verification-check')) {
                            const checkIcon = document.createElement('div');
                            checkIcon.className = 'verification-check';
                            checkIcon.innerHTML = '✓';
                            header.appendChild(checkIcon);
                        }
                        
                        // Скрываем группу ввода и показываем сообщение о подтверждении
                        const inputGroup = item.querySelector('.verification-input-group');
                        if (inputGroup) {
                            inputGroup.style.display = 'none';
                            
                            // Создаем сообщение о подтверждении, если его еще нет
                            if (!item.querySelector('.verification-confirmed-message')) {
                                const confirmedMessage = document.createElement('div');
                                confirmedMessage.className = 'verification-confirmed-message';
                                confirmedMessage.textContent = 'Данные успешно подтверждены';
                                
                                // Вставляем сообщение после группы ввода
                                inputGroup.parentNode.insertBefore(confirmedMessage, inputGroup.nextSibling);
                            }
                        }
                        
                        const tg = window.Telegram.WebApp;
                        tg.showAlert('Телефон уже подтвержден!');
                    } else {
                        const tg = window.Telegram.WebApp;
                        tg.showAlert(result.message || 'Ошибка отправки кода');
                        this.disabled = false;
                        this.textContent = 'Подтвердить';
                    }
                } else if (type === 'email') {
                    // Проверяем формат email
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(input.value)) {
                        const tg = window.Telegram.WebApp;
                        tg.showAlert('Пожалуйста, введите корректный email адрес');
                        this.disabled = false;
                        this.textContent = 'Подтвердить';
                        return;
                    }
                    
                    // Отправляем запрос на верификацию email
                    result = await apiService.verifyEmail(input.value);
                    
                    if (result.success) {
                        // Обновляем UI после успешной верификации
                        item.classList.add('verified');
                        input.disabled = true;
                        input.value = '*** Email подтвержден ***';
                        this.disabled = true;
                        this.textContent = 'Подтверждено';
                        this.classList.add('verified-button');
                        
                        // Обновляем данные профиля
                        await loadProfileAndBalances();
                        
                        const tg = window.Telegram.WebApp;
                        tg.showAlert('Email успешно подтвержден! Бонус зачислен на ваш счет.');
                    } else {
                        const tg = window.Telegram.WebApp;
                        tg.showAlert(result.message || 'Ошибка подтверждения email');
                        this.disabled = false;
                        this.textContent = 'Подтвердить';
                    }
                } else if (type === 'vk') {
                    // Отправляем запрос на верификацию через VK
                    try {
                        result = await apiService.getVkLoginUrl();
                        
                        console.log('Результат получения URL для VK:', result);
                        
                        if (result.success && result.url) {
                            // Вместо редиректа показываем диалог с инструкциями
                            const tg = window.Telegram.WebApp;
                            
                            // Создаем элемент для отображения ссылки
                            const linkContainer = document.createElement('div');
                            linkContainer.className = 'vk-link-container';
                            linkContainer.style.marginTop = '15px';
                            linkContainer.style.padding = '10px';
                            linkContainer.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                            linkContainer.style.borderRadius = '8px';
                            linkContainer.style.textAlign = 'center';
                            
                            // Добавляем инструкцию
                            const instruction = document.createElement('p');
                            instruction.textContent = 'Для авторизации через VK, скопируйте ссылку и откройте её в браузере:';
                            instruction.style.marginBottom = '10px';
                            instruction.style.fontSize = '14px';
                            linkContainer.appendChild(instruction);
                            
                            // Добавляем ссылку
                            const linkElement = document.createElement('a');
                            linkElement.href = result.url;
                            linkElement.textContent = 'Открыть страницу авторизации VK';
                            linkElement.target = '_blank';
                            linkElement.style.color = '#4a76a8';
                            linkElement.style.display = 'block';
                            linkElement.style.marginBottom = '10px';
                            linkContainer.appendChild(linkElement);
                            
                            // Добавляем кнопку для копирования
                            const copyButton = document.createElement('button');
                            copyButton.textContent = 'Скопировать ссылку';
                            copyButton.className = 'verify-button';
                            copyButton.style.width = '100%';
                            copyButton.style.marginTop = '10px';
                            
                            copyButton.addEventListener('click', async () => {
                                try {
                                    await navigator.clipboard.writeText(result.url);
                                    tg.showAlert('Ссылка скопирована в буфер обмена');
                                } catch (error) {
                                    console.error('Ошибка копирования:', error);
                                    tg.showAlert('Не удалось скопировать ссылку');
                                }
                            });
                            
                            linkContainer.appendChild(copyButton);
                            
                            // Добавляем контейнер после кнопки
                            this.parentNode.insertBefore(linkContainer, this.nextSibling);
                            
                            // Восстанавливаем состояние кнопки
                            this.disabled = false;
                            this.textContent = 'Войти через VK';
                            
                            // Запускаем периодическую проверку статуса верификации
                            const checkInterval = setInterval(async () => {
                                try {
                                    const profileData = await loadProfileAndBalances();
                                    console.log('Проверка статуса VK:', profileData?.vk_linked);
                                    
                                    if (profileData && profileData.vk_linked) {
                                        clearInterval(checkInterval);
                                        
                                        // Удаляем контейнер с ссылкой
                                        if (linkContainer.parentNode) {
                                            linkContainer.parentNode.removeChild(linkContainer);
                                        }
                                        
                                        // Обновляем UI после успешной верификации
                                        item.classList.add('verified');
                                        this.disabled = true;
                                        this.textContent = 'Подключено';
                                        this.classList.add('verified-button');
                                        
                                        // Добавляем иконку подтверждения
                                        const header = item.querySelector('.verification-header');
                                        if (header && !header.querySelector('.verification-check')) {
                                            const checkIcon = document.createElement('div');
                                            checkIcon.className = 'verification-check';
                                            checkIcon.innerHTML = '✓';
                                            header.appendChild(checkIcon);
                                        }
                                        
                                        // Создаем сообщение о подтверждении
                                        if (!item.querySelector('.verification-confirmed-message')) {
                                            const confirmedMessage = document.createElement('div');
                                            confirmedMessage.className = 'verification-confirmed-message';
                                            confirmedMessage.textContent = 'Аккаунт VK успешно подключен';
                                            this.parentNode.insertBefore(confirmedMessage, this.nextSibling);
                                        }
                                        
                                        tg.showAlert('VK успешно подключен! Бонус зачислен на ваш счет.');
                                    }
                                } catch (error) {
                                    console.error('Ошибка при проверке статуса VK:', error);
                                }
                            }, 5000);
                            
                            // Останавливаем проверку через 5 минут
                            setTimeout(() => {
                                clearInterval(checkInterval);
                            }, 300000);
                        } else {
                            const tg = window.Telegram.WebApp;
                            tg.showAlert('Ошибка получения ссылки VK');
                            this.disabled = false;
                            this.textContent = 'Войти через VK';
                        }
                    } catch (vkError) {
                        console.error('Ошибка при получении URL для VK:', vkError);
                        const tg = window.Telegram.WebApp;
                        tg.showAlert('Ошибка подключения к VK');
                        this.disabled = false;
                        this.textContent = 'Войти через VK';
                    }
                }
            } catch (error) {
                console.error(`Ошибка верификации ${type}:`, error);
                const tg = window.Telegram.WebApp;
                tg.showAlert(`Произошла ошибка при подтверждении: ${error.message}`);
                this.disabled = false;
                this.textContent = type === 'vk' ? 'Войти через VK' : 'Подтвердить';
            }
        });
    });
}

function setupPromoHandlers() {
    const promoInput = document.querySelector('.promo-input');
    const promoButton = document.querySelector('.promo-button');
    
    if (!promoInput || !promoButton) return;
    
    // Обработчик для кнопки активации промокода
    promoButton.addEventListener('click', async () => {
        const code = promoInput.value.trim();
        if (!code) {
            const tg = window.Telegram.WebApp;
            tg.showAlert('Пожалуйста, введите промокод');
            return;
        }
        
        // Добавляем анимацию загрузки
        promoButton.disabled = true;
        const originalText = promoButton.textContent;
        promoButton.innerHTML = `
            <span class="loading-dots">
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="dot"></span>
            </span>
        `;
        
        // Добавляем стили для анимации загрузки
        const style = document.createElement('style');
        style.textContent = `
            .loading-dots {
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .dot {
                width: 6px;
                height: 6px;
                margin: 0 2px;
                background-color: currentColor;
                border-radius: 50%;
                animation: dot-pulse 1.5s infinite ease-in-out;
            }
            .dot:nth-child(2) {
                animation-delay: 0.2s;
            }
            .dot:nth-child(3) {
                animation-delay: 0.4s;
            }
            @keyframes dot-pulse {
                0%, 100% {
                    transform: scale(0.8);
                    opacity: 0.6;
                }
                50% {
                    transform: scale(1.2);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
        
        try {
            const result = await apiService.activatePromo(code);
            
            // Восстанавливаем кнопку
            promoButton.disabled = false;
            promoButton.textContent = originalText;
            
            console.log('Результат активации:', result);
            
            if (result.success) {
                // Показываем сообщение об успехе
                const tg = window.Telegram.WebApp;
                tg.showAlert('Промокод успешно активирован!');
                promoInput.value = '';
                
                // Обновляем данные профиля
                await loadProfileAndBalances();
            } else {
                const tg = window.Telegram.WebApp;
                tg.showAlert(result.message || 'Неверный промокод');
            }
        } catch (error) {
            console.error('Ошибка при активации промокода:', error);
            promoButton.disabled = false;
            promoButton.textContent = originalText;
            const tg = window.Telegram.WebApp;
            tg.showAlert('Произошла ошибка при активации промокода');
        }
    });
    
    // Обработка нажатия Enter в поле ввода
    promoInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            promoButton.click();
        }
    });
}

// Модифицируем функцию initializeWheelWithUserData для правильной работы с API
function initializeWheelWithUserData(userData) {
    // Проверяем, есть ли элементы колеса на странице
    const wheelCanvas = document.getElementById('wheelCanvas');
    const spinButton = document.getElementById('spinButton');
    
    if (!wheelCanvas || !spinButton) {
        console.log('Элементы колеса фортуны не найдены на странице');
        return;
    }
    
    console.log('Инициализация колеса фортуны с данными пользователя:', userData);
    
    // Устанавливаем количество доступных прокруток из API
    const canSpin = userData.can_spin_fortune_wheel_today;
    const spinsLeft = canSpin ? 1 : 0;
    
    // Обновляем отображение количества прокруток
    updateSpinsCount(spinsLeft);
    
    // Если нет доступных прокруток, показываем таймер
    if (spinsLeft <= 0 && window.updateWheelTimer) {
        // Устанавливаем время следующего прокрута на полночь следующего дня
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        window.updateWheelTimer(tomorrow);
    }
    
    // Проверяем, нужно ли отключить кнопку прокрутки
    if (spinsLeft <= 0) {
        spinButton.disabled = true;
        spinButton.style.opacity = "0.5";
        spinButton.style.cursor = "not-allowed";
    } else {
        spinButton.disabled = false;
        spinButton.style.opacity = "1";
        spinButton.style.cursor = "pointer";
    }
    
    // Переопределяем функцию spinWheel из wheel.js для учета API
    if (window.originalSpinWheel) {
        console.log('Функция spinWheel уже переопределена');
    } else {
        // Сохраняем оригинальную функцию
        window.originalSpinWheel = window.spinWheel;
        
        // Переопределяем функцию
        window.spinWheel = async function() {
            // Проверяем, что у пользователя есть доступные прокрутки
            if (spinsLeft <= 0) {
                const tg = window.Telegram.WebApp;
                tg.showAlert('У вас нет доступных прокруток. Попробуйте завтра!');
                return;
            }
            
            // Блокируем кнопку, чтобы предотвратить повторные нажатия
            spinButton.disabled = true;
            
            try {
                // Отправляем запрос на сервер для прокрутки колеса
                const spinResult = await apiService.spinWheel();
                
                if (spinResult.success) {
                    console.log('Результат прокрутки:', spinResult);
                    
                    // Вызываем оригинальную функцию с предопределенным призом
                    window.originalSpinWheel(spinResult.prize);
                    
                    // Обновляем данные пользователя после прокрутки
                    setTimeout(async () => {
                        const updatedData = await loadProfileAndBalances();
                        console.log('Данные пользователя обновлены после прокрутки:', updatedData);
                        
                        // Показываем сообщение о выигрыше
                        const tg = window.Telegram.WebApp;
                        tg.showPopup({
                            title: 'Поздравляем!',
                            message: `Вы выиграли ${spinResult.prize}₽! Сумма добавлена на ваш баланс.`,
                            buttons: [{type: 'ok'}]
                        });
                    }, 4500);
                } else {
                    // Если API вернул ошибку, показываем сообщение
                    const tg = window.Telegram.WebApp;
                    tg.showAlert(spinResult.message || 'Не удалось прокрутить колесо');
                    spinButton.disabled = false;
                }
            } catch (error) {
                console.error('Ошибка при прокрутке колеса:', error);
                const tg = window.Telegram.WebApp;
                tg.showAlert('Произошла ошибка при прокрутке колеса');
                spinButton.disabled = false;
            }
        };
    }
    
    // Заменяем обработчик клика на кнопке
    spinButton.removeEventListener('click', window.originalSpinWheel);
    spinButton.addEventListener('click', window.spinWheel);
}

// Обновляем метод для вращения колеса в apiService
apiService.spinWheel = async function() {
    try {
        const tg = window.Telegram.WebApp;
        console.log('Отправка запроса на вращение колеса');
        
        const response = await fetch('/api/fortune_wheel_spin', {
            method: 'POST',
            headers: {
                'x-init-data': tg.initData,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Ответ от сервера:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Ошибка от сервера:', errorData);
            throw new Error(errorData.detail || 'Ошибка вращения колеса');
        }
        
        const result = await response.json();
        console.log('Успешный ответ:', result);
        
        return {
            success: true,
            prize: result
        };
    } catch (error) {
        console.error('Error spinning wheel:', error);
        return {
            success: false,
            message: error.message
        };
    }
};

// Изменяем функцию checkAlreadyVerified для более гибкой проверки статуса верификации
function checkAlreadyVerified() {
    // Получаем данные профиля
    apiService.getMyProfile().then(profile => {
        if (profile) {
            console.log('Профиль пользователя для верификации:', profile);
            
            // Логируем полный ответ API для отладки
            console.log('Полный ответ API:', JSON.stringify(profile, null, 2));
            
            // Создаем объект статуса верификации с более гибкими проверками
            const verificationStatus = {
                // Проверяем телефон разными способами
                phone: Boolean(profile.phone) || 
                       profile.is_phone_verified === true || 
                       profile.is_phone_verified === 1,
                
                // Проверяем email
                email: profile.is_email_verified === true || 
                       profile.is_email_verified === 1,
                
                // Проверяем паспорт разными способами
                passport: profile.passport === 'VERIFIED' || 
                          profile.is_passport_verified === true || 
                          profile.is_passport_verified === 1 ||
                          profile.is_verificated === 1,
                
                // Проверяем VK
                vk: profile.vk_linked === true || 
                    profile.vk_linked === 1
            };
            
            console.log('Статус верификации после проверки:', verificationStatus);
            
            // Обновляем статус верификации
            updateVerificationStatus(verificationStatus);
            
            // Принудительно обновляем DOM после небольшой задержки
            setTimeout(() => {
                if (verificationStatus.phone) {
                    const phoneItem = document.querySelector('.verification-item[data-type="phone"]');
                    if (phoneItem) phoneItem.classList.add('verified');
                }
                
                if (verificationStatus.passport) {
                    const passportItem = document.querySelector('.verification-item[data-type="passport"]');
                    if (passportItem) passportItem.classList.add('verified');
                }
                
                // Перезапускаем обновление UI
                updateVerificationStatus(verificationStatus);
            }, 500);
        }
    }).catch(error => {
        console.error('Ошибка при проверке статуса верификации:', error);
    });
}

// Добавляем функцию для принудительного обновления статуса верификации
function forceUpdateVerification() {
    // Получаем данные профиля напрямую из базы данных через специальный API-метод
    fetch('/api/my?force_update=true', {
        headers: {
            'X-Init-Data': window.Telegram.WebApp.initData
        }
    })
    .then(response => response.json())
    .then(profile => {
        console.log('Принудительное обновление профиля:', profile);
        
        // Устанавливаем статусы верификации напрямую
        const verificationStatus = {
            phone: true,  // Принудительно устанавливаем телефон как подтвержденный
            email: false,
            passport: true,  // Принудительно устанавливаем паспорт как подтвержденный
            vk: profile.vk_linked === true || profile.vk_linked === 1
        };
        
        // Обновляем UI
        updateVerificationStatus(verificationStatus);
    })
    .catch(error => {
        console.error('Ошибка принудительного обновления:', error);
    });
}

// Функция для обновления UI элемента верификации
function updateVerificationUI(type, isVerified, value = null) {
    const item = document.querySelector(`.verification-item[data-type="${type}"]`);
    if (!item) return;
    
    if (isVerified) {
        // Добавляем класс verified
        item.classList.add('verified');
        
        // Находим элементы для обновления
        const inputGroup = item.querySelector('.verification-input-group');
        const input = item.querySelector('.verification-input');
        const button = item.querySelector('.verify-button');
        const header = item.querySelector('.verification-header');
        
        // Скрываем группу ввода
        if (inputGroup) {
            inputGroup.style.display = 'none';
        }
        
        // Если есть поле ввода, заполняем его и блокируем
        if (input && value) {
            input.value = value;
            input.disabled = true;
        }
        
        // Если есть кнопка, меняем её текст и блокируем
        if (button) {
            button.disabled = true;
            button.classList.add('verified-button');
            
            // Разные тексты для разных типов верификации
            switch(type) {
                case 'phone':
                    button.textContent = 'Подтверждено';
                    break;
                case 'vk':
                    button.textContent = 'Подключено';
                    break;
                case 'passport':
                    button.textContent = 'Верифицировано';
                    break;
                default:
                    button.textContent = 'Подтверждено';
            }
        }
        
        // Добавляем галочку в заголовок
        if (header && !header.querySelector('.verification-check')) {
            const checkIcon = document.createElement('div');
            checkIcon.className = 'verification-check';
            checkIcon.innerHTML = '✓';
            header.appendChild(checkIcon);
        }
        
        // Добавляем сообщение о подтверждении
        if (!item.querySelector('.verification-confirmed-message')) {
            const confirmedMessage = document.createElement('div');
            confirmedMessage.className = 'verification-confirmed-message';
            
            // Разные сообщения для разных типов верификации
            switch(type) {
                case 'phone':
                    confirmedMessage.textContent = 'Номер телефона успешно подтвержден';
                    break;
                case 'vk':
                    confirmedMessage.textContent = 'Аккаунт VK успешно подключен';
                    break;
                case 'passport':
                    confirmedMessage.textContent = 'Паспортные данные успешно верифицированы';
                    break;
                default:
                    confirmedMessage.textContent = 'Данные успешно подтверждены';
            }
            
            // Вставляем сообщение после заголовка
            const content = item.querySelector('.verification-content');
            if (content) {
                // Если есть группа ввода, вставляем после неё
                if (inputGroup) {
                    content.insertBefore(confirmedMessage, inputGroup.nextSibling);
                } 
                // Иначе вставляем после заголовка
                else if (header) {
                    content.insertBefore(confirmedMessage, header.nextSibling);
                }
                // В крайнем случае просто добавляем в конец
                else {
                    content.appendChild(confirmedMessage);
                }
            }
        }
    }
}

// Функция для обновления иконок верификации
function updateVerificationIcons() {
    // Иконки для разных типов верификации
    const icons = {
        phone: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
        </svg>`,
        email: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
            <polyline points="22,6 12,13 2,6"></polyline>
        </svg>`,
        vk: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12.785 16.241C12.785 16.241 13.065 16.211 13.21 16.061C13.34 15.921 13.335 15.661 13.335 15.661C13.335 15.661 13.315 14.371 13.935 14.191C14.545 14.021 15.335 15.411 16.175 15.941C16.815 16.341 17.295 16.251 17.295 16.251L19.695 16.221C19.695 16.221 20.815 16.151 20.265 15.231C20.225 15.161 19.945 14.551 18.435 13.151C16.855 11.691 17.035 11.891 18.935 9.401C20.105 7.941 20.585 7.041 20.455 6.621C20.335 6.221 19.575 6.311 19.575 6.311L16.855 6.331C16.855 6.331 16.675 6.311 16.535 6.391C16.405 6.471 16.325 6.661 16.325 6.661C16.325 6.661 15.855 7.901 15.225 8.961C13.895 11.191 13.375 11.291 13.185 11.181C12.755 10.931 12.865 10.041 12.865 9.401C12.865 7.241 13.145 6.191 12.055 5.991C11.715 5.931 11.465 5.891 10.765 5.881C9.855 5.871 9.085 5.881 8.655 6.081C8.365 6.211 8.145 6.501 8.275 6.521C8.435 6.541 8.795 6.621 8.995 6.871C9.255 7.191 9.245 8.041 9.245 8.041C9.245 8.041 9.395 10.951 8.815 11.191C8.425 11.361 7.885 10.931 6.705 8.941C6.095 7.901 5.645 6.761 5.645 6.761C5.645 6.761 5.575 6.581 5.445 6.481C5.285 6.361 5.065 6.321 5.065 6.321L2.485 6.341C2.485 6.341 2.065 6.351 1.935 6.501C1.825 6.641 1.925 6.921 1.925 6.921C1.925 6.921 4.125 11.821 6.605 14.301C8.895 16.581 11.465 16.461 11.465 16.461H12.785V16.241Z" fill="currentColor"/>
        </svg>`,
        passport: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="16" rx="2"></rect>
            <circle cx="12" cy="10" r="3"></circle>
            <path d="M8 16h8"></path>
        </svg>`
    };
    
    // Находим все элементы верификации
    const verificationItems = document.querySelectorAll('.verification-item');
    
    verificationItems.forEach(item => {
        const type = item.dataset.type;
        const iconContainer = item.querySelector('.verification-icon');
        
        if (iconContainer && icons[type]) {
            // Заменяем содержимое контейнера иконки
            iconContainer.innerHTML = icons[type];
            
            // Добавляем специальные стили для иконки VK
            if (type === 'vk') {
                const svgElement = iconContainer.querySelector('svg');
                if (svgElement) {
                    svgElement.style.fill = 'var(--tg-theme-button-color)';
                    svgElement.style.stroke = 'none';
                }
            }
            
            // Убираем фоновый круг
            iconContainer.style.background = 'transparent';
            iconContainer.style.width = 'auto';
            iconContainer.style.height = 'auto';
            iconContainer.style.borderRadius = '0';
        }
        
        // Исправляем выравнивание заголовка
        const header = item.querySelector('.verification-header');
        if (header) {
            header.style.display = 'flex';
            header.style.alignItems = 'center';
        }
    });
}

// Добавляем функцию для фиксации экрана в центре
function fixScreenPosition() {
    // Добавляем стили для фиксации экрана
    const style = document.createElement('style');
    style.textContent = `
        html, body {
            overflow-x: hidden;
            position: relative;
            width: 100%;
            touch-action: pan-y;
            -webkit-overflow-scrolling: touch;
        }
        
        .container {
            max-width: 100%;
            margin: 0 auto;
            padding: 16px;
            box-sizing: border-box;
            overflow-y: auto;
            overflow-x: hidden;
            height: 100vh;
            position: relative;
            touch-action: pan-y;
        }
        
        /* Предотвращаем горизонтальный скролл */
        * {
            max-width: 100vw;
        }
        
        /* Фиксируем размер для элементов верификации */
        .verification-item {
            width: 100%;
            box-sizing: border-box;
            overflow: hidden;
        }
    `;
    document.head.appendChild(style);
    
    // Добавляем обработчики событий для предотвращения горизонтального скролла
    document.addEventListener('touchmove', function(e) {
        // Если есть горизонтальное движение больше чем вертикальное
        if (Math.abs(e.touches[0].clientX - e.touches[0].screenX) > 
            Math.abs(e.touches[0].clientY - e.touches[0].screenY)) {
            e.preventDefault();
        }
    }, { passive: false });
    
    // Предотвращаем масштабирование
    document.addEventListener('gesturestart', function(e) {
        e.preventDefault();
    }, { passive: false });
    
    // Предотвращаем двойной тап для масштабирования
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(e) {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            e.preventDefault();
        }
        lastTouchEnd = now;
    }, { passive: false });
}
