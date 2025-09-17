// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Получение данных инициализации Telegram
function getInitData() {
    const tgData = window.Telegram.WebApp;
    return tgData.initData || '';
}

// Проверка доступа администратора
function checkAdminAccess() {
    return getInitData() ? true : false;
}

// Загрузка списка карт
async function loadCards() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch('/api/card_numbers', {
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка загрузки карт');
        }

        const cards = await response.json();
        renderCards(cards);
    } catch (error) {
        console.error('Ошибка загрузки карт:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Отображение списка карт
function renderCards(cards) {
    const container = document.getElementById('cardsContainer');
    
    if (!cards || cards.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">💳</div>
                <div class="empty-state-text">Нет добавленных реквизитов</div>
                <div class="empty-state-subtext">Добавьте карту или криптокошелек, нажав на кнопку выше</div>
            </div>
        `;
        return;
    }

    // Группируем карты по валюте
    const cardsByType = {};
    cards.forEach(card => {
        if (!cardsByType[card.currency]) {
            cardsByType[card.currency] = [];
        }
        cardsByType[card.currency].push(card);
    });

    // Создаем HTML для каждой группы
    let html = '';
    for (const [currency, currencyCards] of Object.entries(cardsByType)) {
        html += `
            <div class="currency-group">
                <div class="currency-header">
                    <h3>${getCurrencyName(currency)}</h3>
                    <span class="currency-badge">${currency}</span>
                </div>
                <div class="cards-grid">
                    ${currencyCards.map(card => createCardHTML(card)).join('')}
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
    
    // Добавляем обработчики событий для кнопок копирования
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const number = e.currentTarget.getAttribute('data-number');
            copyToClipboard(number);
            showStatus('Номер скопирован в буфер обмена');
        });
    });
}

// Получение полного названия валюты
function getCurrencyName(code) {
    const currencies = {
        'RUB': 'Российский рубль',
        'BTC': 'Bitcoin',
        'ETH': 'Ethereum',
        'USDT': 'Tether',
        'USDC': 'USD Coin',
        'BNB': 'BNB',
        'SOL': 'Solana',
        'TON': 'Toncoin',
        'DOGE': 'Dogecoin',
        'ADA': 'Cardano',
        'TRX': 'Tron',
        'DOT': 'Polkadot',
        'LINK': 'Chainlink',
        'LTC': 'Litecoin',
        'UNI': 'Uniswap',
        'ETC': 'Ethereum Classic',
        'APT': 'Aptos',
        'FIL': 'Filecoin',
        'ATOM': 'Cosmos',
        'SUI': 'Sui',
        'OP': 'Optimism',
        'GRT': 'The Graph',
        'AAVE': 'Aave'
    };
    return currencies[code] || code;
}

// Создание HTML для карточки
function createCardHTML(card) {
    const isCrypto = isCryptoCurrency(card.currency);
    const formattedNumber = formatCardNumber(card.number, card.currency);
    const statusAction = card.is_active ? 'inactive' : 'active';
    const statusText = card.is_active ? 'Отключить' : 'Включить';
    const statusIcon = card.is_active ? 'close' : 'check';
    
    return `
        <div class="card-item" data-id="${card.id}">
            <div class="card-header">
                <div class="card-type-icon">${getCurrencyIcon(card.currency)}</div>
                <div class="card-details">
                    <div class="card-number">${formattedNumber}</div>
                    ${card.recipient_name ? `<div class="card-recipient">Получатель: ${card.recipient_name}</div>` : ''}
                    ${card.interval_start && card.interval_end ? 
                        `<div class="card-interval">Лимит: ${formatMoney(card.interval_start)} - ${formatMoney(card.interval_end)} ${card.currency}</div>` : 
                        '<div class="card-interval">Без ограничений по сумме</div>'}
                </div>
            </div>
            <div class="card-actions">
                <button class="action-btn copy-btn" data-number="${card.number}">
                    <i class="fas fa-copy"></i>
                    <span>Копировать</span>
                </button>
                <button class="action-btn status-btn ${card.is_active ? 'active' : 'inactive'}" onclick="updateCardStatus(${card.id}, '${statusAction}')">
                    <i class="fas fa-${statusIcon}"></i>
                    <span>${statusText}</span>
                </button>
                <button class="action-btn delete-btn" onclick="confirmDelete(${card.id})">
                    <i class="fas fa-trash"></i>
                    <span>Удалить</span>
                </button>
            </div>
        </div>
    `;
}

// Получение иконки для валюты
function getCurrencyIcon(currency) {
    const icons = {
        'RUB': '₽',
        'BTC': '₿',
        'ETH': 'Ξ',
        'USDT': '₮',
        'USDC': '$',
        'BNB': 'B',
        'SOL': 'S',
        'TON': 'T',
        'DOGE': 'D',
        'ADA': 'A',
        'TRX': 'T',
        'DOT': '•',
        'LINK': 'L',
        'LTC': 'Ł',
        'UNI': 'U',
        'ETC': 'E',
        'APT': 'A',
        'FIL': 'F',
        'ATOM': 'A',
        'SUI': 'S',
        'OP': 'O',
        'GRT': 'G',
        'AAVE': 'A'
    };
    return icons[currency] || currency;
}

// Проверка, является ли валюта криптовалютой
function isCryptoCurrency(currency) {
    return ['BTC', 'ETH', 'USDT', 'USDC', 'BNB', 'SOL', 'TON', 'DOGE', 'ADA', 'TRX', 
            'DOT', 'LINK', 'LTC', 'UNI', 'ETC', 'APT', 'FIL', 'ATOM', 'SUI', 'OP', 
            'GRT', 'AAVE'].includes(currency);
}

// Форматирование номера карты или кошелька
function formatCardNumber(number, currency) {
    // Если это криптокошелек, показываем только часть
    if (isCryptoCurrency(currency)) {
        return number.substring(0, 6) + '...' + number.substring(number.length - 4);
    }
    
    // Форматируем как номер карты
    return number.replace(/(\d{4})(?=\d)/g, '$1 ');
}

// Форматирование денежной суммы
function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

// Копирование в буфер обмена
function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

// Подтверждение удаления карты
function confirmDelete(id) {
    const modal = document.getElementById('confirmDeleteModal');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    
    // Устанавливаем ID карты для удаления
    confirmBtn.setAttribute('data-id', id);
    
    // Показываем модальное окно
    modal.style.display = 'flex';
}

// Удаление карты
async function deleteCard(id) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const response = await fetch(`/api/card_numbers/${id}`, {
            method: 'DELETE',
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка удаления карты');
        }

        showStatus('Реквизиты успешно удалены');
        loadCards(); // Перезагружаем список
    } catch (error) {
        console.error('Ошибка удаления карты:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Добавление новой карты
async function addCard(formData) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }

        // Создаем объект с данными для API
        const cardData = {
            number: formData.cardNumber,
            currency: formData.currency,
            interval_start: formData.intervalStart || null,
            interval_end: formData.intervalEnd || null,
            recipient_name: formData.recipientName,
            is_sbp: formData.currency === 'RUB' ? formData.isSbp : false,
            bank: formData.currency === 'RUB' ? formData.bank : null
        };

        console.log('Отправляемые данные:', cardData);

        const response = await fetch('/api/card_numbers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(cardData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка добавления карты');
        }

        showStatus('Реквизиты успешно добавлены');
        loadCards(); // Перезагружаем список карт
        closeModal('addCardModal');
    } catch (error) {
        console.error('Ошибка:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
}

// Функция для отображения статуса
function showStatus(message, isError = false) {
    // Создаем элемент для статуса, если его нет
    let statusEl = document.getElementById('statusMessage');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'statusMessage';
        statusEl.style.position = 'fixed';
        statusEl.style.top = '20px';
        statusEl.style.right = '20px';
        statusEl.style.padding = '10px 20px';
        statusEl.style.borderRadius = '5px';
        statusEl.style.color = '#fff';
        statusEl.style.fontWeight = 'bold';
        statusEl.style.zIndex = '9999';
        statusEl.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
        document.body.appendChild(statusEl);
    }

    // Устанавливаем стиль в зависимости от типа сообщения
    statusEl.style.backgroundColor = isError ? '#f44336' : '#4caf50';
    statusEl.textContent = message;

    // Показываем статус
    statusEl.style.display = 'block';
    
    // Скрываем через 3 секунды
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 3000);
}

// Управление модальным окном
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    if (modalId === 'addCardModal') {
        document.getElementById('addCardForm').reset();
    }
}

// Обновление плейсхолдера в зависимости от выбранной валюты
function updateCardPlaceholder() {
    const cardInput = document.getElementById('cardNumber');
    const currencySelect = document.getElementById('currency');
    const currency = currencySelect.value;
    const sbpGroup = document.getElementById('sbpGroup');
    const bankGroup = document.getElementById('bankGroup');
    const isSbpCheckbox = document.getElementById('isSbp');
    
    if (isCryptoCurrency(currency)) {
        cardInput.placeholder = 'Адрес кошелька';
        document.getElementById('cardNumberLabel').textContent = 'Адрес кошелька';
        sbpGroup.style.display = 'none';
        bankGroup.style.display = 'none';
        isSbpCheckbox.checked = false;
    } else {
        cardInput.placeholder = '0000 0000 0000 0000';
        document.getElementById('cardNumberLabel').textContent = 'Номер карты';
        sbpGroup.style.display = 'block';
        bankGroup.style.display = 'block';
    }
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Загрузка карт
    loadCards();

    // Обработчик кнопки добавления карты
    document.getElementById('addCardBtn').addEventListener('click', () => openModal('addCardModal'));

    // Обработчик закрытия модальных окон
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            closeModal(modal.id);
        });
    });

    // Обработчик клика вне модального окна
    window.addEventListener('click', (event) => {
        document.querySelectorAll('.modal').forEach(modal => {
            if (event.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    // Обработчик формы добавления карты
    document.getElementById('addCardForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.target;
        const formData = {
            cardNumber: form.cardNumber.value.trim(),
            currency: form.currency.value,
            recipientName: form.recipientName.value.trim(),
            intervalStart: parseInt(form.intervalStart.value) || null,
            intervalEnd: parseInt(form.intervalEnd.value) || null,
            isSbp: form.isSbp.checked,
            bank: form.bankName.value
        };
        addCard(formData);
    });
    
    // Обработчик изменения валюты
    document.getElementById('currency').addEventListener('change', updateCardPlaceholder);
    
    // Обработчик кнопки подтверждения удаления
    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
        const id = document.getElementById('confirmDeleteBtn').getAttribute('data-id');
        deleteCard(id);
        closeModal('confirmDeleteModal');
    });
    
    // Обработчик кнопки отмены удаления
    document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
        closeModal('confirmDeleteModal');
    });
    
    // Инициализация плейсхолдера
    updateCardPlaceholder();
});

// Обновление UI реквизитов
function updateRequisitesUI(requisites) {
    console.log('Обновление UI реквизитов, количество:', requisites ? requisites.length : 0);
    
    const container = document.getElementById('requisitesContainer');
    if (!container) {
        console.error('Контейнер для реквизитов не найден');
        return;
    }
    
    container.innerHTML = '';

    if (!requisites || !Array.isArray(requisites) || requisites.length === 0) {
        console.warn('Нет реквизитов для отображения');
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <div class="empty-state-text">Нет реквизитов</div>
                <div class="empty-state-subtext">Добавьте реквизиты для вывода средств</div>
            </div>
        `;
        return;
    }

    // Группируем реквизиты по типу валюты
    const groupedRequisites = {};
    requisites.forEach(req => {
        const currency = req.currency || 'Unknown';
        if (!groupedRequisites[currency]) {
            groupedRequisites[currency] = [];
        }
        groupedRequisites[currency].push(req);
    });

    // Создаем секции для каждой валюты
    Object.keys(groupedRequisites).forEach(currency => {
        const currencyRequisites = groupedRequisites[currency];
        
        const section = document.createElement('div');
        section.className = 'requisites-section';
        
        const header = document.createElement('div');
        header.className = 'section-header';
        header.innerHTML = `
            <h2>${currency} Coin</h2>
            <div class="currency-tabs">
                ${currencyRequisites.map(req => `
                    <button class="currency-tab ${req.network === 'USDC' ? 'active' : ''}" data-network="${req.network}">
                        ${req.network}
                    </button>
                `).join('')}
            </div>
        `;
        
        section.appendChild(header);
        
        // Создаем карточки для каждого реквизита
        currencyRequisites.forEach(req => {
            const card = document.createElement('div');
            card.className = `requisite-card ${req.network === 'USDC' ? 'active' : ''}`;
            card.dataset.network = req.network;
            
            card.innerHTML = `
                <div class="requisite-icon">
                    <i class="fas fa-dollar-sign"></i>
                </div>
                <div class="requisite-details">
                    <div class="requisite-address">${req.address}</div>
                    <div class="requisite-limit">Лимит: ${req.min_amount || 0} - ${req.max_amount || 'Неограничено'} ${req.currency}</div>
                </div>
                <div class="requisite-actions">
                    <button class="action-btn copy-btn" data-address="${req.address}" title="Копировать адрес">
                        <i class="fas fa-copy"></i>
                    </button>
                    <button class="action-btn delete-btn" data-id="${req.id}" title="Удалить">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            `;
            
            section.appendChild(card);
        });
        
        container.appendChild(section);
    });
    
    // Добавляем обработчики событий для кнопок
    document.querySelectorAll('.currency-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const network = tab.dataset.network;
            const section = tab.closest('.requisites-section');
            
            // Активируем выбранную вкладку
            section.querySelectorAll('.currency-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Показываем соответствующую карточку
            section.querySelectorAll('.requisite-card').forEach(card => {
                if (card.dataset.network === network) {
                    card.classList.add('active');
                } else {
                    card.classList.remove('active');
                }
            });
        });
    });
    
    // Обработчики для кнопок копирования и удаления
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const address = btn.dataset.address;
            copyToClipboard(address);
            showStatus('Адрес скопирован в буфер обмена');
        });
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            if (confirm('Вы уверены, что хотите удалить этот реквизит?')) {
                deleteRequisite(id);
            }
        });
    });
}

// Обновление статуса карты
async function updateCardStatus(id, status) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const response = await fetch(`/api/card_numbers/${id}?status=${status}`, {
            method: 'PATCH',
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка обновления статуса');
        }

        showStatus('Статус реквизита успешно обновлен');
        loadCards(); // Перезагружаем список
    } catch (error) {
        console.error('Ошибка обновления статуса:', error);
        showStatus(`Ошибка: ${error.message}`, true);
    }
} 