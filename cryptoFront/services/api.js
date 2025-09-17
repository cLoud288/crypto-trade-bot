import { API_CONFIG } from '../config.js';

class ApiService {
    constructor() {
        console.log('ApiService initialized with baseURL:', this.baseURL);
        this.baseURL = '/api';  // Убедимся, что baseURL правильный
        // Маппинг для преобразования тикеров в значения enum
        this.currencyMap = {
                        'BTC': 'BTC',
            'ETH': 'ETH',
            'USDT': 'USDT',
            'TON': 'TON',
            'RUB': 'RUB',
            'USDC': 'USDC',
            'BNB': 'BNB',
            'SOL': 'SOL',
            'DOGE': 'DOGE',
            'ADA': 'ADA',
            'TRX': 'TRX',
            'DOT': 'DOT',
            'LINK': 'LINK',
            'LTC': 'LTC',
            'UNI': 'UNI',
            'ETC': 'ETC',
            'APT': 'APT',
            'FIL': 'FIL',
            'ATOM': 'ATOM',
            'SUI': 'SUI',
            'OP': 'OP',
            'GRT': 'GRT',
            'AAVE': 'AAVE',
            'NOT': 'NOT'
        };
    }

    // Добавим общую функцию для обработки блокировки пользователя
    handleUserBlocked(error) {
        console.error('API error:', error);
        
        // Проверяем, является ли ошибка блокировкой пользователя
        if (error.response && error.response.status === 403) {
            try {
                const errorData = error.responseData || {};
                if (errorData.detail === "user is blocked") {
                    const tg = window.Telegram.WebApp;
                    
                    // Показываем уведомление о блокировке
                    tg.showPopup({
                        title: 'Аккаунт заблокирован',
                        message: 'Ваш аккаунт был заблокирован администратором. Пожалуйста, обратитесь в поддержку для получения дополнительной информации.',
                        buttons: [{type: 'ok'}]
                    });
                    
                    // Можно также добавить редирект на специальную страницу блокировки
                    // window.location.href = 'blocked.html';
                    
                    return true; // Ошибка обработана
                }
            } catch (e) {
                console.error('Error parsing error response:', e);
            }
        }
        
        return false; // Ошибка не обработана
    }

    async fetchWithAuth(endpoint, options = {}) {
        const tg = window.Telegram.WebApp;
        const headers = {
            'Content-Type': 'application/json',
            'X-Init-data': tg.initData
        };

        try {
            const response = await fetch(`${this.baseURL}/${endpoint}`, {
                ...options,
                headers: {
                    ...headers,
                    ...options.headers
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                const error = new Error(`HTTP error! status: ${response.status}`);
                error.response = response;
                error.responseData = errorData;
                
                // Проверяем блокировку пользователя
                if (response.status === 403 && errorData && errorData.detail === "user is blocked") {
                    this.handleUserBlocked(error);
                    throw error;
                }
                
                throw error;
            }

            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            } else {
                const text = await response.text();
                try {
                    return JSON.parse(text);
                } catch (e) {
                    throw new Error(`Invalid JSON response: ${text}`);
                }
            }
        } catch (error) {
            // Проверяем, была ли ошибка уже обработана как блокировка
            if (!this.handleUserBlocked(error)) {
                console.error('API request failed:', error);
            }
            throw error;
        }
    }

    // Chart corrections
    async getChartCorrections({ currency, start_date, end_date }) {
        try {
            // Форматируем даты в ISO строки
            const formatDate = (dateStr) => {
                const date = new Date(dateStr);
                return date.toISOString();
            };

            // Формируем query параметры
            const queryParams = new URLSearchParams({
                currency: currency.toUpperCase(),
                start_date: formatDate(start_date),
                end_date: formatDate(end_date)
            }).toString();

            console.log('Requesting chart corrections with params:', queryParams);

            const response = await this.fetchWithAuth(`chart_corrections?${queryParams}`);
            
            if (!response.ok) {
                throw new Error(`Failed to get chart corrections: ${response.status}`);
            }

            return response;
        } catch (error) {
            console.error('Error getting chart corrections:', error);
            throw error;
        }
    }

    // Profile and balance endpoints
    async getMyProfile() {
        try {
            const response = await this.fetchWithAuth('my');
            console.log('API response for getMyProfile:', response);
            
            // Проверяем наличие Telegram ID в ответе
            if (response && response.tg_id) {
                console.log('Получен Telegram ID:', response.tg_id);
                
                // Сохраняем ID в localStorage для возможного использования в других местах
                localStorage.setItem('userTelegramId', response.tg_id);
            } else {
                console.warn('Telegram ID не найден в ответе API');
            }
            
            return response;
        } catch (error) {
            console.error('Error in getMyProfile:', error);
            throw error;
        }
    }

    async getOrders(filter = '') {
        return this.fetchWithAuth(`orders${filter ? `?filter=${filter}` : ''}`);
    }

    async createOrder(orderData) {
        return this.fetchWithAuth('orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
    }

    async deleteOrder(orderId) {
        return this.fetchWithAuth(`orders?id=${orderId}`, {
            method: 'DELETE'
        });
    }

    async createDeposit(depositData) {
        try {
            console.log('Создание депозита. Данные:', depositData);

            // Получаем данные инициализации от Telegram WebApp
            const webAppData = window.Telegram.WebApp.initData;
            console.log('Telegram WebApp initData получен:', !!webAppData);

            const response = await fetch('/api/deposit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Init-Data': webAppData,
                },
                body: JSON.stringify(depositData)
            });

            console.log('Ответ получен. Статус:', response.status);

            let data;
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.includes("application/json")) {
                data = await response.json();
                console.log('Получены JSON данные:', data);
            } else {
                const text = await response.text();
                console.error('Получен не-JSON ответ:', text);
                throw new Error('Ошибка сервера: неверный формат ответа');
            }

            if (!response.ok) {
                console.error('Ошибка от сервера:', data);
                throw {
                    status: response.status,
                    data: data
                };
            }

            return data;
        } catch (error) {
            console.error('Ошибка при создании депозита:', error);
            throw error;
        }
    }

    async checkDepositStatus(depositId) {
        try {
            const response = await this.fetchWithAuth(`/admin/deposit/${depositId}/status`);
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to check deposit status');
            }

            const data = await response.json();
            return {
                success: true,
                status: data.status,
                amount: data.amount,
                currency: data.currency
            };
        } catch (error) {
            console.error('Error checking deposit status:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async confirmDeposit(depositId) {
        try {
            const response = await this.fetchWithAuth(`deposit/${depositId}/confirm`, {
                method: 'POST'
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to confirm deposit');
            }

            return {
                success: true
            };
        } catch (error) {
            console.error('Error confirming deposit:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async createWithdrawal(withdrawData) {
        try {
            console.log('Sending withdrawal request:', withdrawData);
            
            const requestData = {
                currency: withdrawData.currency,
                amount: Math.abs(Math.floor(Number(withdrawData.amount))),
                wallet_address: withdrawData.address.trim(),
                method: withdrawData.method || 'manual' // Добавляем метод вывода
            };

            const response = await fetch(`${this.baseURL}/withdrawals`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Init-Data': window.Telegram.WebApp.initData
                },
                body: JSON.stringify(requestData)
            });

            const responseText = await response.text();
            console.log('Server response:', responseText);

            if (!response.ok) {
                throw new Error(`Server error: ${responseText}`);
            }

            // Возвращаем данные в нужном формате для отображения
            return {
                success: true,
                data: {
                    type: 'Вывод',
                    status: 'В обработке',
                    currency: withdrawData.currency,
                    amount: `-${requestData.amount}`,
                    wallet_address: requestData.wallet_address,
                    method: requestData.method,
                    created_at: new Date().toISOString()
                }
            };
        } catch (error) {
            console.error('Withdrawal error:', error);
            throw error;
        }
    }

    async checkWithdrawStatus(withdrawId) {
        try {
            const response = await this.fetchWithAuth(`withdraw/${withdrawId}/status`);
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to check withdraw status');
            }

            const data = await response.json();
            return {
                success: true,
                status: data.status,
                amount: data.amount,
                currency: data.currency
            };
        } catch (error) {
            console.error('Error checking withdraw status:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getWithdrawals() {
        return this.fetchWithAuth('withdrawals');
    }

    async getExchangeRates() {
        return this.fetchWithAuth('rates');
    }

    async post(endpoint, data) {
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Init-Data': window.Telegram.WebApp.initData
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Request failed');
            }

            return await response.json();
        } catch (error) {
            console.error('POST request failed:', error);
            throw error;
        }
    }

    async swap(swapData) {
        try {
            console.log('Sending swap request:', swapData);
            
            // Проверяем, что все необходимые поля присутствуют
            if (!swapData.from_currency || !swapData.to_currency || 
                !swapData.from_currency_quantity || !swapData.to_currency_quantity) {
                throw new Error('Не все обязательные поля заполнены');
            }
            
            // Проверяем, что валюты различаются
            if (swapData.from_currency === swapData.to_currency) {
                throw new Error('Нельзя обменять валюту на ту же самую');
            }
            
            const response = await fetch(`${this.baseURL}/swap`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Init-Data': window.Telegram.WebApp.initData
                },
                body: JSON.stringify(swapData)
            });
            
            const responseText = await response.text();
            console.log('Server response:', responseText);
            
            if (!response.ok) {
                throw new Error(responseText);
            }
            
            let data;
            try {
                data = JSON.parse(responseText);
            } catch (e) {
                data = { message: responseText };
            }
            
            return {
                success: true,
                data: data
            };
        } catch (error) {
            console.error('Swap error:', error);
            throw error;
        }
    }

    async getHistory() {
        return this.fetchWithAuth('transaction_history');
    }

    async changeVisibility(currency) {
        try {
            console.log(`Изменение видимости для валюты: ${currency}`);
            
            // Используем существующий маппинг валют
            const upperCurrency = currency.toUpperCase();
            const dbCurrency = this.currencyMap[upperCurrency] || upperCurrency.toLowerCase();
            
            // Отправляем запрос с правильным значением валюты
            const response = await this.fetchWithAuth(`change_visibility?currency=${dbCurrency}`, {
                method: 'POST'
            });
            
            console.log('Ответ от сервера:', response);
            
            // Обновляем локальное хранилище после успешного изменения
            const visibilityStates = JSON.parse(localStorage.getItem('cryptoVisibility') || '{}');
            visibilityStates[upperCurrency] = !visibilityStates[upperCurrency];
            localStorage.setItem('cryptoVisibility', JSON.stringify(visibilityStates));
            
            return response;
        } catch (error) {
            console.error('Ошибка при изменении видимости валюты:', error);
            throw error;
        }
    }

    async getCurrencyBalance(currency) {
        const profile = await this.getMyProfile();
        if (profile && profile.balances && profile.balances[currency]) {
            return {
                currency,
                amount: profile.balances[currency].amount || 0
            };
        }
        return {
            currency,
            amount: 0
        };
    }

    async getCurrencyTransactions(currency) {
        console.log('Requesting transactions for currency:', currency);
        try {
            const enumCurrency = this.currencyMap[currency.toUpperCase()];
            if (!enumCurrency) {
                throw new Error(`Unsupported currency: ${currency}`);
            }
            
            // Получаем данные инициализации от Telegram WebApp
            const tg = window.Telegram.WebApp;
            const webAppData = tg.initData;
            
            const url = `${this.baseURL}/transaction_history?currency=${enumCurrency}`;
            console.log('Request URL:', url);
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Init-Data': webAppData
                }
            });
            
            if (!response.ok) {
                const text = await response.text();
                console.error('Response text:', text);
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Transaction data received:', data);
            return data;
        } catch (error) {
            console.error('Error fetching transactions:', error);
            throw error;
        }
    }

    async getCryptoPrice(symbol) {
        try {
            const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`);
            const data = await response.json();
            return {
                price: parseFloat(data.lastPrice),
                priceChange: parseFloat(data.priceChange),
                priceChangePercent: parseFloat(data.priceChangePercent),
                volume: parseFloat(data.volume),
                high: parseFloat(data.highPrice),
                low: parseFloat(data.lowPrice)
            };
        } catch (error) {
            console.error('Error fetching price:', error);
            throw error;
        }
    }

    async getCryptoKlines(symbol, interval = '1m', limit = 100) {
        try {
            const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
            const data = await response.json();
            return data.map(kline => ({
                time: kline[0],
                open: parseFloat(kline[1]),
                high: parseFloat(kline[2]),
                low: parseFloat(kline[3]),
                close: parseFloat(kline[4]),
                volume: parseFloat(kline[5])
            }));
        } catch (error) {
            console.error('Error fetching klines:', error);
            throw error;
        }
    }

    // Добавляем базовый метод для PATCH запросов с query параметрами
    async patch(endpoint, data) {
        // Формируем URL с query параметрами
        const queryParams = new URLSearchParams(data).toString();
        const url = `${this.baseURL}${endpoint}${queryParams ? '?' + queryParams : ''}`;
        console.log('PATCH request to:', url);
        
        const response = await fetch(url, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'X-Init-Data': window.Telegram.WebApp.initData
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('PATCH request failed:', errorText);
            throw new Error(errorText || `HTTP error! status: ${response.status}`);
        }

        return response.json();
    }

    async updateDepositStatus(depositId, status) {
        try {
            alert(`Обновление статуса депозита ${depositId} на ${status}`);
            
            // Используем правильный эндпоинт для пользователя, а не для админа
            const response = await fetch(`/api/user/deposit/${depositId}?status=${status}`, {
                method: 'PATCH',
                headers: {
                    'x-init-data': window.Telegram.WebApp.initData,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                alert('Ошибка обновления статуса депозита:', errorData);
                throw new Error(errorData.detail || 'Ошибка обновления статуса депозита');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Ошибка при обновлении статуса депозита:', error);
            throw error;
        }
    }

    // Начало верификации телефона
    async startPhoneVerification(phone) {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Отправка запроса на верификацию телефона:', phone);
            
            // Форматируем телефон для API
            const formattedPhone = phone.startsWith('+') ? phone : `+${phone}`;
            
            const response = await fetch(`/api/start_phone_verification?phone=${encodeURIComponent(formattedPhone)}`, {
                method: 'POST',
                headers: {
                    'x-init-data': tg.initData,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('Ответ от сервера:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Ошибка от сервера:', errorText);
                
                let errorMessage;
                try {
                    const errorData = JSON.parse(errorText);
                    errorMessage = errorData.detail || 'Ошибка верификации телефона';
                } catch (e) {
                    errorMessage = 'Ошибка верификации телефона';
                    if (errorText.includes('already verified')) {
                        errorMessage = 'Телефон уже подтвержден';
                        // Возвращаем специальный статус для уже верифицированного телефона
                        return {
                            success: false,
                            already_verified: true,
                            message: errorMessage
                        };
                    }
                }
                
                throw new Error(errorMessage);
            }
            
            return {
                success: true,
                message: 'Код отправлен на ваш телефон'
            };
        } catch (error) {
            console.error('Error verifying phone:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Верификация email
    async verifyEmail(email) {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Отправка запроса на верификацию email:', email);
            
            const response = await fetch(`/api/verify_email?email=${encodeURIComponent(email)}`, {
                method: 'POST',
                headers: {
                    'x-init-data': tg.initData,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('Ответ от сервера:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Ошибка от сервера:', errorText);
                
                let errorMessage;
                try {
                    const errorData = JSON.parse(errorText);
                    errorMessage = errorData.detail || 'Ошибка верификации email';
                } catch (e) {
                    errorMessage = 'Ошибка верификации email';
                    if (errorText.includes('already verified')) {
                        errorMessage = 'Email уже подтвержден';
                    }
                }
                
                throw new Error(errorMessage);
            }
            
            return {
                success: true,
                message: 'Email успешно подтвержден'
            };
        } catch (error) {
            console.error('Error verifying email:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    async getProfile() {
        try {
            const tg = window.Telegram.WebApp;
            const response = await fetch('/api/profile', {
                headers: {
                    'x-init-data': tg.initData
                }
            });
            
            if (!response.ok) {
                throw new Error('Ошибка загрузки профиля');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching profile:', error);
            throw error;
        }
    }

    // Верификация профиля (телефон, email и т.д.)
    async verifyProfile(data) {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Отправка запроса на верификацию профиля:', data);
            
            // Изменяем метод с POST на GET, так как сервер возвращает 405 Method Not Allowed
            const queryParams = new URLSearchParams();
            for (const [key, value] of Object.entries(data)) {
                queryParams.append(key, value);
            }
            
            const response = await fetch(`/api/verify_profile?${queryParams.toString()}`, {
                method: 'GET',  // Меняем на GET
                headers: {
                    'x-init-data': tg.initData
                }
            });
            
            console.log('Ответ от сервера:', response.status);
            
            if (!response.ok) {
                const errorData = await response.json();
                console.error('Ошибка от сервера:', errorData);
                throw new Error(errorData.detail || 'Ошибка верификации');
            }
            
            const result = await response.json();
            console.log('Успешный ответ:', result);
            
            return {
                success: true,
                message: 'Верификация успешна',
                ...result
            };
        } catch (error) {
            console.error('Error verifying profile:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Активация промокода
    async activatePromo(code) {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Отправка запроса на активацию промокода:', code);
            
            const response = await fetch(`/api/activate_promocode?code=${encodeURIComponent(code)}`, {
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
                throw new Error(errorData.detail || 'Ошибка активации промокода');
            }
            
            const result = await response.json();
            console.log('Успешный ответ:', result);
            
            return {
                success: true,
                message: 'Промокод успешно активирован',
                ...result
            };
        } catch (error) {
            console.error('Error activating promo:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Завершение верификации телефона
    async completePhoneVerification(code) {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Отправка запроса на подтверждение кода:', code);
            
            const response = await fetch(`/api/complete_phone_verification?code=${encodeURIComponent(code)}`, {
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
                throw new Error(errorData.detail || 'Неверный код верификации');
            }
            
            return {
                success: true,
                message: 'Телефон успешно подтвержден'
            };
        } catch (error) {
            console.error('Error completing phone verification:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Вращение колеса фортуны
    async spinWheel() {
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
    }

    // Получение URL для авторизации через VK
    async getVkLoginUrl() {
        try {
            const tg = window.Telegram.WebApp;
            console.log('Запрос URL для авторизации через VK');
            
            const response = await fetch('/api/vk/login_url', {
                headers: {
                    'x-init-data': tg.initData
                }
            });
            
            console.log('Ответ от сервера:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Ошибка от сервера:', errorText);
                
                let errorMessage;
                try {
                    const errorData = JSON.parse(errorText);
                    errorMessage = errorData.detail || 'Ошибка получения URL для авторизации';
                } catch (e) {
                    errorMessage = 'Ошибка получения URL для авторизации: ' + errorText;
                }
                
                throw new Error(errorMessage);
            }
            
            const result = await response.json();
            console.log('Успешный ответ от VK API:', result);
            
            if (!result.url) {
                throw new Error('Сервер не вернул URL для авторизации');
            }
            
            return {
                success: true,
                url: result.url
            };
        } catch (error) {
            console.error('Error getting VK login URL:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }
}

// Экспортируем только один экземпляр
export const apiService = new ApiService();
