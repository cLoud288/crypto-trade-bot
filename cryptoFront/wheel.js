document.addEventListener("DOMContentLoaded", function() {
    const canvas = document.getElementById("wheelCanvas");
    const ctx = canvas.getContext("2d");
    const spinButton = document.getElementById("spinButton");
    const resultElement = document.getElementById("result");

    // Увеличиваем размер канваса
    canvas.width = 350;  // Было 300
    canvas.height = 350; // Было 300

    // Инициализация с одним спином в день
    let spinsLeft = 0; // Будет установлено из API
    const spinsCountElement = document.querySelector('.spins-count');
    
    function updateSpinsCount(count) {
        if (spinsCountElement) {
            spinsLeft = count;
            spinsCountElement.textContent = `Осталось прокруток: ${spinsLeft}`;
            
            // Отключаем кнопку, если закончились спины
            if (spinsLeft <= 0) {
                spinButton.disabled = true;
                spinButton.style.opacity = "0.5";
                spinButton.style.cursor = "not-allowed";
                
                // Показываем таймер до следующего прокрута
                // Устанавливаем время следующего прокрута на полночь следующего дня
                const now = new Date();
                const tomorrow = new Date(now);
                tomorrow.setDate(tomorrow.getDate() + 1);
                tomorrow.setHours(0, 0, 0, 0);
                
                updateWheelTimer(tomorrow);
            } else {
                spinButton.disabled = false;
                spinButton.style.opacity = "1";
                spinButton.style.cursor = "pointer";
                
                // Скрываем таймер, если есть доступные прокрутки
                const timerContainer = document.getElementById('wheel-timer-container');
                if (timerContainer) {
                    timerContainer.style.display = 'none';
                }
            }
        }
    }

    const prizes = {
        '1000₽': 0.03,  // 3%
        '500₽': 0.05,   // 5%
        '200₽': 0.05,   // 5%
        '150₽': 0.07,   // 7%
        '100₽': 0.07,   // 7%
        '75₽': 0.10,    // 10%
        '50₽': 0.10,    // 10%
        '35₽': 0.15,    // 15%
        '25₽': 0.18,    // 18%
        '10₽': 0.20     // 20%
    };

    const prizeList = Object.keys(prizes);
    const colors = [
        "#2196F3",  // Material Blue
        "#42A5F5",  // Lighter Blue
        "#1E88E5",  // Slightly Darker
        "#64B5F6",  // Sky Blue
        "#2196F3",  // Material Blue again
        "#42A5F5",  // Lighter Blue again
        "#1E88E5",  // Slightly Darker again
        "#64B5F6",  // Sky Blue again
        "#2196F3",  // Material Blue once more
        "#42A5F5"   // Lighter Blue final
    ];

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    const radius = canvas.width / 2 - 10; // Немного уменьшаем радиус для отступа

    let angle = 0;
    let spinning = false;

    function drawWheel() {
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        const numSegments = prizeList.length;
        const anglePerSegment = 360 / numSegments;

        let startAngle = -angle + 270;

        for (let i = 0; i < numSegments; i++) {
            const prize = prizeList[i];
            const color = colors[i % colors.length];
            const endAngle = startAngle + anglePerSegment;

            drawSegment(startAngle, endAngle, color, prize);
            startAngle = endAngle;
        }
    }

    function drawSegment(startAngle, endAngle, color, prize) {
        const startRad = startAngle * Math.PI / 180;
        const endRad = endAngle * Math.PI / 180;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startRad, endRad);
        ctx.closePath();

        // Создаем более современный градиент
        const gradient = ctx.createRadialGradient(
            centerX, centerY, radius * 0.3, // Изменяем начальную точку градиента
            centerX, centerY, radius
        );

        // Делаем градиент более плавным
        gradient.addColorStop(0, lightenColor(color, 15));  // Светлее в центре
        gradient.addColorStop(0.5, color);                  // Основной цвет посередине
        gradient.addColorStop(1, shadeColor(color, -10));   // Немного темнее по краям

        ctx.fillStyle = gradient;
        ctx.strokeStyle = "#FFFFFF33";  // Полупрозрачная белая граница
        ctx.lineWidth = 2;              // Делаем границу чуть толще
        ctx.fill();
        ctx.stroke();

        // Добавляем внутренний круг
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.15, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF33";
        ctx.stroke();

        // Улучшаем стиль текста
        const midAngle = (startAngle + endAngle) / 2;
        const textDistance = radius * 0.65;  // Немного дальше от центра
        const textX = centerX + textDistance * Math.cos(midAngle * Math.PI / 180);
        const textY = centerY + textDistance * Math.sin(midAngle * Math.PI / 180);

        // Добавляем тень для текста
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(prize, textX, textY);

        // Сбрасываем тень
        ctx.shadowColor = "transparent";
    }

    // Добавляем функцию для осветления цвета
    function lightenColor(color, percent) {
        const rgb = hexToRgb(color);
        const amount = Math.round(2.55 * percent);
        const R = Math.min(255, rgb.r + amount);
        const G = Math.min(255, rgb.g + amount);
        const B = Math.min(255, rgb.b + amount);
        return `#${(1 << 24 | R << 16 | G << 8 | B).toString(16).slice(1)}`;
    }

    // Функция для определения яркости цвета
    function getBrightness(hexColor) {
        const rgb = hexToRgb(hexColor);
        return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
    }

    // Функция для затемнения цвета
    function shadeColor(color, percent) {
        const rgb = hexToRgb(color);
        const amount = Math.round(2.55 * percent);
        const R = Math.max(0, Math.min(255, rgb.r + amount));
        const G = Math.max(0, Math.min(255, rgb.g + amount));
        const B = Math.max(0, Math.min(255, rgb.b + amount));
        return `#${(1 << 24 | R << 16 | G << 8 | B).toString(16).slice(1)}`;
    }

    // Вспомогательная функция для преобразования HEX в RGB
    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    // Добавляем функцию для отображения таймера
    function updateWheelTimer(nextSpinTime) {
        const timerElement = document.getElementById('wheel-timer');
        if (!timerElement) {
            // Создаем элемент таймера, если его нет
            const timerContainer = document.createElement('div');
            timerContainer.id = 'wheel-timer-container';
            timerContainer.className = 'wheel-timer-container';
            timerContainer.style.textAlign = 'center';
            timerContainer.style.marginTop = '10px';
            timerContainer.style.fontSize = '14px';
            timerContainer.style.color = 'var(--tg-theme-hint-color)';
            
            const timerEl = document.createElement('div');
            timerEl.id = 'wheel-timer';
            timerEl.className = 'wheel-timer';
            
            timerContainer.appendChild(timerEl);
            
            // Добавляем таймер после кнопки прокрутки
            const spinButton = document.getElementById('spinButton');
            if (spinButton && spinButton.parentNode) {
                spinButton.parentNode.insertBefore(timerContainer, spinButton.nextSibling);
            }
        }
        
        // Обновляем таймер
        const updateTimer = () => {
            const now = new Date();
            const timeLeft = nextSpinTime - now;
            
            if (timeLeft <= 0) {
                // Время вышло, обновляем страницу или просто показываем сообщение
                document.getElementById('wheel-timer').innerHTML = 'Колесо доступно! <a href="javascript:location.reload()">Обновить</a>';
                return;
            }
            
            // Рассчитываем часы, минуты и секунды
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
            
            // Форматируем время
            const formattedTime = 
                `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            // Обновляем текст таймера
            document.getElementById('wheel-timer').textContent = `Следующий прокрут доступен через: ${formattedTime}`;
            
            // Запускаем следующее обновление через секунду
            setTimeout(updateTimer, 1000);
        };
        
        // Запускаем таймер
        updateTimer();
    }

    // Модифицируем функцию spinWheel для работы с API
    function spinWheel(prizeOverride) {
        if (spinning || spinsLeft <= 0) return;
        
        spinning = true;
        
        // Запускаем анимацию вращения колеса
        const startAnimation = () => {
            // Если приз уже определен API, используем его
            let winningPrizeValue;
            if (prizeOverride) {
                // Находим ближайший приз в нашем колесе
                const prizeAmount = parseFloat(prizeOverride);
                let closestPrize = prizeList[0];
                let minDiff = Math.abs(parseFloat(closestPrize) - prizeAmount);
                
                for (const prize of prizeList) {
                    const diff = Math.abs(parseFloat(prize) - prizeAmount);
                    if (diff < minDiff) {
                        minDiff = diff;
                        closestPrize = prize;
                    }
                }
                winningPrizeValue = closestPrize;
            } else {
                // Определяем выигрыш на основе вероятностей
                const random = Math.random();
                let cumulativeProbability = 0;
                
                for (const [prize, probability] of Object.entries(prizes)) {
                    cumulativeProbability += probability;
                    if (random < cumulativeProbability) {
                        winningPrizeValue = prize;
                        break;
                    }
                }
            }

            // Находим индекс выигрышного приза
            const winningPrizeIndex = prizeList.indexOf(winningPrizeValue);
            
            // Вычисляем целевой угол для выигрышного сектора
            const numSegments = prizeList.length;
            const anglePerSegment = 360 / numSegments;
            const baseRotations = 10 + Math.random() * 5;
            const targetSegment = winningPrizeIndex;
            const targetAngle = (360 * baseRotations) + (targetSegment * anglePerSegment);

            const duration = 3000;
            const start = performance.now();
            const initialAngle = angle;

            function animate(currentTime) {
                const timeElapsed = currentTime - start;

                if (timeElapsed < duration) {
                    const t = timeElapsed / duration;
                    const easedT = 1 - (1 - t) ** 3;

                    angle = initialAngle + (targetAngle - initialAngle) * easedT;
                    drawWheel();
                    requestAnimationFrame(animate);
                } else {
                    angle = targetAngle % 360;
                    drawWheel();
                    spinning = false;

                    // Уменьшаем количество прокруток
                    spinsLeft = 0;
                    updateSpinsCount(spinsLeft);

                    resultElement.textContent = `Вы выиграли ${winningPrizeValue}!`;
                    
                    // ДОБАВИТЬ: Принудительно обновляем профиль и баланс после выигрыша
                    setTimeout(() => {
                        if (window.loadProfileAndBalances) {
                            window.loadProfileAndBalances();
                        }
                    }, 1000);
                }
            }

            requestAnimationFrame(animate);
        };
        
        // Если приз уже определен, сразу запускаем анимацию
        if (prizeOverride) {
            startAnimation();
        } else {
            // Иначе сначала запрашиваем приз с сервера
            apiService.spinWheel().then(result => {
                if (result.success) {
                    startAnimation(result.prize);
                } else {
                    spinning = false;
                    const tg = window.Telegram.WebApp;
                    tg.showAlert(result.message || 'Ошибка вращения колеса');
                }
            }).catch(error => {
                console.error('Error spinning wheel:', error);
                spinning = false;
                const tg = window.Telegram.WebApp;
                tg.showAlert('Произошла ошибка при вращении колеса');
            });
        }
    }

    // Экспортируем функцию для использования в profile.js
    window.spinWheel = spinWheel;
    window.updateSpinsCount = updateSpinsCount;

    drawWheel();
    spinButton.addEventListener("click", spinWheel);

    // В конце файла wheel.js добавляем:
    window.updateWheelTimer = updateWheelTimer;
});
