// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Проверка доступа администратора
function checkAdminAccess() {
    // TODO: Добавить проверку через API
    return true;
}

// Загрузка статистики колеса
async function loadWheelStats() {
    try {
        // TODO: Заменить на реальный API-запрос
        const stats = {
            totalSpins: 1234,
            todaySpins: 45,
            totalBonuses: 23450,
            conversionRate: 67.5
        };

        updateWheelStats(stats);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        // TODO: Показать уведомление об ошибке
    }
}

// Обновление статистики
function updateWheelStats(stats) {
    document.getElementById('totalSpins').textContent = formatNumber(stats.totalSpins);
    document.getElementById('todaySpins').textContent = stats.todaySpins;
    document.getElementById('totalBonuses').textContent = formatMoney(stats.totalBonuses);
    document.getElementById('conversionRate').textContent = stats.conversionRate;
}

// Управление секторами
let sectors = [];

// Загрузка секторов
async function loadSectors() {
    try {
        // TODO: Заменить на реальный API-запрос
        sectors = [
            {
                id: 1,
                type: 'money',
                value: 100,
                probability: 20,
                color: '#FF6B6B'
            }
            // Другие секторы...
        ];

        updateSectorsList();
        updateWheelPreview();
    } catch (error) {
        console.error('Ошибка загрузки секторов:', error);
        // TODO: Показать уведомление об ошибке
    }
}

// Обновление списка секторов
function updateSectorsList() {
    const list = document.querySelector('.sectors-list');
    list.innerHTML = sectors.map(sector => createSectorCard(sector)).join('');
    
    // Инициализация обработчиков
    initializeSectorHandlers();
}

// Создание карточки сектора
function createSectorCard(sector) {
    return `
        <div class="sector-card" data-sector-id="${sector.id}">
            <div class="sector-header">
                <div class="sector-color" style="background: ${sector.color}"></div>
                <div class="sector-title">Сектор #${sector.id}</div>
                <button class="action-btn delete-sector">
                    <i class="icon-delete"></i>
                </button>
            </div>
            <div class="sector-form">
                <div class="form-group">
                    <label>Тип приза</label>
                    <select class="prize-type" value="${sector.type}">
                        <option value="money">Деньги</option>
                        <option value="bonus">Бонус</option>
                        <option value="multiplier">Множитель депозита</option>
                        <option value="freespin">Бесплатное вращение</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Значение</label>
                    <input type="number" class="prize-value" value="${sector.value}">
                </div>
                <div class="form-group">
                    <label>Вероятность</label>
                    <div class="probability-input">
                        <input type="range" class="probability-slider" min="1" max="100" value="${sector.probability}">
                        <span class="probability-value">${sector.probability}%</span>
                    </div>
                </div>
                <div class="form-group">
                    <label>Цвет</label>
                    <input type="color" class="sector-color-picker" value="${sector.color}">
                </div>
            </div>
        </div>
    `;
}

// Инициализация обработчиков секторов
function initializeSectorHandlers() {
    // Слайдеры вероятности
    const sliders = document.querySelectorAll('.probability-slider');
    sliders.forEach(slider => {
        const display = slider.nextElementSibling;
        slider.addEventListener('input', () => {
            display.textContent = `${slider.value}%`;
            updateSector(slider.closest('.sector-card'));
        });
    });

    // Выбор цвета
    const colorPickers = document.querySelectorAll('.sector-color-picker');
    colorPickers.forEach(picker => {
        picker.addEventListener('change', () => {
            const card = picker.closest('.sector-card');
            card.querySelector('.sector-color').style.background = picker.value;
            updateSector(card);
        });
    });

    // Изменение типа и значения
    const typeSelects = document.querySelectorAll('.prize-type');
    const valueInputs = document.querySelectorAll('.prize-value');

    typeSelects.forEach(select => {
        select.addEventListener('change', () => {
            updateSector(select.closest('.sector-card'));
        });
    });

    valueInputs.forEach(input => {
        input.addEventListener('change', () => {
            updateSector(input.closest('.sector-card'));
        });
    });
}

// Обновление сектора
function updateSector(card) {
    const sectorId = parseInt(card.dataset.sectorId);
    const sector = sectors.find(s => s.id === sectorId);

    if (sector) {
        sector.type = card.querySelector('.prize-type').value;
        sector.value = parseFloat(card.querySelector('.prize-value').value);
        sector.probability = parseInt(card.querySelector('.probability-slider').value);
        sector.color = card.querySelector('.sector-color-picker').value;

        updateWheelPreview();
    }
}

// Добавление сектора
function addSector() {
    const newSector = {
        id: sectors.length + 1,
        type: 'money',
        value: 100,
        probability: 20,
        color: generateRandomColor()
    };

    sectors.push(newSector);
    updateSectorsList();
    updateWheelPreview();
}

// Удаление сектора
function deleteSector(sectorId) {
    showConfirmDeleteModal(() => {
        sectors = sectors.filter(s => s.id !== sectorId);
        updateSectorsList();
        updateWheelPreview();
    });
}

// Сохранение секторов
async function saveSectors() {
    try {
        // TODO: API запрос на сохранение
        console.log('Сохранение секторов:', sectors);
        // TODO: Показать уведомление об успехе
    } catch (error) {
        console.error('Ошибка сохранения секторов:', error);
        // TODO: Показать уведомление об ошибке
    }
}

// Визуализация колеса
function updateWheelPreview() {
    const canvas = document.getElementById('wheelCanvas');
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    // Очищаем канвас
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Рисуем секторы
    let startAngle = 0;
    sectors.forEach(sector => {
        const angle = (sector.probability / 100) * Math.PI * 2;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + angle);
        ctx.closePath();

        ctx.fillStyle = sector.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        // Добавляем текст
        const textAngle = startAngle + angle / 2;
        const text = formatPrizeText(sector);
        
        ctx.save();
        ctx.translate(
            centerX + Math.cos(textAngle) * radius * 0.75,
            centerY + Math.sin(textAngle) * radius * 0.75
        );
        ctx.rotate(textAngle + Math.PI / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(text, 0, 0);
        ctx.restore();

        startAngle += angle;
    });

    // Обновляем информацию
    document.getElementById('totalSectors').textContent = sectors.length;
    document.getElementById('averageWin').textContent = calculateAverageWin();
}

// История вращений
async function loadHistory(startDate = null, endDate = null) {
    try {
        // TODO: Заменить на реальный API-запрос
        const history = [
            {
                id: "SPIN12345",
                userId: 67890,
                userName: "John Doe",
                date: "2025-01-22T13:45:23",
                prize: {
                    type: "money",
                    value: 100
                },
                status: "success"
            }
            // Другие записи...
        ];

        updateHistoryTable(history);
    } catch (error) {
        console.error('Ошибка загрузки истории:', error);
        // TODO: Показать уведомление об ошибке
    }
}

// Обновление таблицы истории
function updateHistoryTable(history) {
    const table = document.getElementById('historyTable');
    table.innerHTML = history.map(spin => `
        <tr>
            <td>${spin.id}</td>
            <td>${spin.userName} (ID: ${spin.userId})</td>
            <td>${formatDate(spin.date)}</td>
            <td>${getPrizeTypeText(spin.prize.type)}</td>
            <td>${formatPrizeValue(spin.prize)}</td>
            <td><span class="status-badge ${spin.status}">${getStatusText(spin.status)}</span></td>
        </tr>
    `).join('');
}

// Экспорт истории
async function exportHistory(format, period, startDate = null, endDate = null) {
    try {
        // TODO: API запрос на экспорт
        console.log(`Экспорт истории в формате ${format} за период ${period}`);
    } catch (error) {
        console.error('Ошибка экспорта:', error);
    }
}

// Модальные окна
function showExportModal() {
    const modal = document.getElementById('exportModal');
    modal.classList.add('active');

    const periodSelect = document.getElementById('exportPeriod');
    const dateRange = modal.querySelector('.date-range');
    const confirmBtn = modal.querySelector('.confirm');
    const cancelBtn = modal.querySelector('.cancel');

    periodSelect.onchange = () => {
        dateRange.classList.toggle('hidden', periodSelect.value !== 'custom');
    };

    confirmBtn.onclick = async () => {
        const format = document.getElementById('exportFormat').value;
        const period = periodSelect.value;
        const startDate = document.getElementById('exportStartDate').value;
        const endDate = document.getElementById('exportEndDate').value;

        await exportHistory(format, period, startDate, endDate);
        modal.classList.remove('active');
    };

    cancelBtn.onclick = () => {
        modal.classList.remove('active');
    };
}

function showConfirmDeleteModal(onConfirm) {
    const modal = document.getElementById('confirmDeleteModal');
    modal.classList.add('active');

    const confirmBtn = modal.querySelector('.confirm');
    const cancelBtn = modal.querySelector('.cancel');

    confirmBtn.onclick = () => {
        onConfirm();
        modal.classList.remove('active');
    };

    cancelBtn.onclick = () => {
        modal.classList.remove('active');
    };
}

// Утилиты
function formatNumber(num) {
    return new Intl.NumberFormat('ru-RU').format(num);
}

function formatMoney(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
}

function formatDate(date) {
    return new Date(date).toLocaleString('ru-RU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getPrizeTypeText(type) {
    const types = {
        money: 'Деньги',
        bonus: 'Бонус',
        multiplier: 'Множитель',
        freespin: 'Бесплатное вращение'
    };
    return types[type] || type;
}

function formatPrizeText(prize) {
    switch (prize.type) {
        case 'money':
            return `₽${prize.value}`;
        case 'bonus':
            return `${prize.value} бонус`;
        case 'multiplier':
            return `x${prize.value}`;
        case 'freespin':
            return 'Free Spin';
        default:
            return prize.value.toString();
    }
}

function formatPrizeValue(prize) {
    switch (prize.type) {
        case 'money':
        case 'bonus':
            return `₽ ${formatMoney(prize.value)}`;
        case 'multiplier':
            return `x${prize.value}`;
        case 'freespin':
            return '1 вращение';
        default:
            return prize.value.toString();
    }
}

function getStatusText(status) {
    const statuses = {
        success: 'Успешно',
        pending: 'В обработке',
        failed: 'Ошибка'
    };
    return statuses[status] || status;
}

function generateRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

function calculateAverageWin() {
    let totalWin = 0;
    let totalProbability = 0;

    sectors.forEach(sector => {
        if (sector.type === 'money' || sector.type === 'bonus') {
            totalWin += sector.value * sector.probability;
            totalProbability += sector.probability;
        }
    });

    return totalProbability > 0 ? Math.round(totalWin / totalProbability) : 0;
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAdminAccess()) {
        tg.close();
        return;
    }

    // Загрузка данных
    loadWheelStats();
    loadSectors();
    loadHistory();

    // Обработчик фильтра истории
    const applyFilter = document.querySelector('.apply-filter');
    applyFilter.addEventListener('click', () => {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        loadHistory(startDate, endDate);
    });

    // Обработчик экспорта
    const exportBtn = document.querySelector('.export-history');
    exportBtn.addEventListener('click', () => {
        showExportModal();
    });

    // Обработчики секторов
    const addSectorBtn = document.querySelector('.add-sector');
    const saveSectorsBtn = document.querySelector('.save-sectors');

    addSectorBtn.addEventListener('click', () => {
        addSector();
    });

    saveSectorsBtn.addEventListener('click', () => {
        saveSectors();
    });

    // Обработчики удаления секторов
    document.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.delete-sector');
        if (deleteBtn) {
            const sectorId = parseInt(deleteBtn.closest('.sector-card').dataset.sectorId);
            deleteSector(sectorId);
        }
    });
});
