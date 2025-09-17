export class OrderModal {
    constructor() {
        this.modal = null;
        this.createModal();
    }

    createModal() {
        // Создаем модальное окно
        this.modal = document.createElement('div');
        this.modal.className = 'order-modal';
        this.modal.innerHTML = `
            <div class="order-modal-content">
                <div class="order-modal-header">
                    <h3 class="order-type-title"></h3>
                    <button class="close-btn">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </div>
                <div class="order-modal-body">
                    <div class="input-group">
                        <label for="orderAmount">Введите сумму в долларах:</label>
                        <div class="input-wrapper">
                            <input type="text" id="orderAmount" placeholder="0" inputmode="decimal">
                            <span class="currency-label">$</span>
                        </div>
                    </div>
                    <div class="input-group">
                        <label for="orderDuration">Длительность:</label>
                        <div class="duration-buttons">
                            <button class="duration-btn" data-value="1">1 мин</button>
                            <button class="duration-btn" data-value="3">3 мин</button>
                            <button class="duration-btn" data-value="5">5 мин</button>
                            <button class="duration-btn" data-value="15">15 мин</button>
                            <button class="duration-btn" data-value="30">30 мин</button>
                            <button class="duration-btn" data-value="60">1 час</button>
                        </div>
                        <input type="hidden" id="orderDuration" value="1">
                    </div>
                    <button class="submit-order-btn">Подтвердить</button>
                </div>
            </div>
        `;

        // Добавляем стили
        const style = document.createElement('style');
        style.textContent = `
            .order-modal {
                display: none;
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.7);
                z-index: 1000;
                backdrop-filter: blur(4px);
            }

            .order-modal-content {
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                background-color: var(--tg-theme-bg-color);
                padding: 24px;
                border-radius: 20px 20px 0 0;
                max-height: 90vh;
                overflow-y: auto;
                transform: translateY(0);
                transition: transform 0.3s ease;
            }

            @media (min-width: 768px) {
                .order-modal-content {
                    bottom: auto;
                    top: 50%;
                    left: 50%;
                    right: auto;
                    transform: translate(-50%, -50%);
                    width: 400px;
                    border-radius: 20px;
                }
            }

            .order-modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 24px;
            }

            .order-type-title {
                margin: 0;
                font-size: 20px;
                font-weight: 600;
                color: var(--tg-theme-text-color);
            }

            .close-btn {
                background: none;
                border: none;
                padding: 8px;
                cursor: pointer;
                color: var(--tg-theme-hint-color);
                line-height: 0;
            }

            .close-btn svg {
                width: 20px;
                height: 20px;
            }

            .input-group {
                margin-bottom: 24px;
            }

            .input-group label {
                display: block;
                margin-bottom: 12px;
                color: var(--tg-theme-hint-color);
                font-size: 14px;
            }

            .input-wrapper {
                position: relative;
                display: flex;
                align-items: center;
            }

            .input-wrapper input {
                width: 100%;
                padding: 12px 16px;
                border: 2px solid var(--tg-theme-secondary-bg-color);
                border-radius: 12px;
                background: var(--tg-theme-secondary-bg-color);
                color: var(--tg-theme-text-color);
                font-size: 16px;
                font-weight: 500;
                transition: border-color 0.2s ease;
            }

            .input-wrapper input:focus {
                outline: none;
                border-color: var(--tg-theme-button-color);
            }

            .currency-label {
                position: absolute;
                right: 16px;
                color: var(--tg-theme-hint-color);
                font-weight: 500;
            }

            .duration-buttons {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
            }

            .duration-btn {
                padding: 10px;
                border: 2px solid var(--tg-theme-secondary-bg-color);
                border-radius: 10px;
                background: var(--tg-theme-secondary-bg-color);
                color: var(--tg-theme-text-color);
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
            }

            .duration-btn.active {
                border-color: var(--tg-theme-button-color);
                background: var(--tg-theme-button-color);
                color: var(--tg-theme-button-text-color);
            }

            .submit-order-btn {
                width: 100%;
                padding: 16px;
                border: none;
                border-radius: 12px;
                background: var(--tg-theme-button-color);
                color: var(--tg-theme-button-text-color);
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                transition: opacity 0.2s ease;
            }

            .submit-order-btn:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(this.modal);

        // Добавляем обработчики событий
        this.modal.querySelector('.close-btn').addEventListener('click', () => this.hide());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.hide();
        });

        // Обработчики для кнопок длительности
        const durationButtons = this.modal.querySelectorAll('.duration-btn');
        const durationInput = this.modal.querySelector('#orderDuration');

        durationButtons.forEach(btn => {
            if (btn.dataset.value === '1') {
                btn.classList.add('active');
            }
            btn.addEventListener('click', () => {
                durationButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                durationInput.value = btn.dataset.value;
            });
        });

        // Обработчик ввода суммы
        const amountInput = this.modal.querySelector('#orderAmount');
        const submitBtn = this.modal.querySelector('.submit-order-btn');

        amountInput.addEventListener('input', (e) => {
            // Удаляем все нечисловые символы, кроме точки
            let value = e.target.value.replace(/[^\d.]/g, '');
            
            // Обеспечиваем только одну точку
            const parts = value.split('.');
            if (parts.length > 2) {
                value = parts[0] + '.' + parts.slice(1).join('');
            }
            
            // Ограничиваем количество знаков после точки
            if (parts.length === 2 && parts[1].length > 2) {
                value = parts[0] + '.' + parts[1].slice(0, 2);
            }

            // Обновляем значение в поле
            e.target.value = value;

            // Активируем/деактивируем кнопку подтверждения
            const amount = parseFloat(value);
            submitBtn.disabled = !amount || amount <= 0;
        });

        // Фокус на поле ввода при открытии
        amountInput.addEventListener('focus', () => {
            setTimeout(() => {
                amountInput.setSelectionRange(0, amountInput.value.length);
            }, 0);
        });
    }

    async show(type) {
        this.modal.style.display = 'block';
        const title = this.modal.querySelector('.order-type-title');
        const submitBtn = this.modal.querySelector('.submit-order-btn');
        const content = this.modal.querySelector('.order-modal-content');
        const amountInput = this.modal.querySelector('#orderAmount');
        
        // Анимация появления
        setTimeout(() => {
            content.style.transform = 'translateY(0)';
            // Фокусируемся на поле ввода суммы
            amountInput.focus();
        }, 0);
        
        if (type === 'buy') {
            title.textContent = 'Открыть Long позицию';
            submitBtn.style.background = '#26a69a';
        } else {
            title.textContent = 'Открыть Short позицию';
            submitBtn.style.background = '#ef5350';
        }

        // Изначально кнопка подтверждения неактивна
        submitBtn.disabled = true;

        return new Promise((resolve, reject) => {
            const submitHandler = () => {
                const amount = parseFloat(this.modal.querySelector('#orderAmount').value);
                const duration = parseInt(this.modal.querySelector('#orderDuration').value);
                
                if (amount > 0 && duration > 0) {
                    this.hide();
                    resolve({ amount, duration, type });
                } else {
                    reject(new Error('Invalid input'));
                }
            };

            this.modal.querySelector('.submit-order-btn').onclick = submitHandler;
        });
    }

    hide() {
        const content = this.modal.querySelector('.order-modal-content');
        content.style.transform = 'translateY(100%)';
        
        // Очищаем поля и сбрасываем состояние
        setTimeout(() => {
            this.modal.style.display = 'none';
            this.modal.querySelector('#orderAmount').value = '';
            this.modal.querySelector('#orderDuration').value = '1';
            
            // Сбрасываем активную кнопку длительности
            const durationButtons = this.modal.querySelectorAll('.duration-btn');
            durationButtons.forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.value === '1') {
                    btn.classList.add('active');
                }
            });
        }, 300);
    }
}
