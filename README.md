# 🚀 Crypto Trade Bot — Real-Time Trading & Analytics

[![Python](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-success.svg)](https://fastapi.tiangolo.com/)
[![Aiogram](https://img.shields.io/badge/Telegram-Bot-blue.svg)](https://docs.aiogram.dev/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-ORM-orange.svg)](https://www.sqlalchemy.org/)

Полноценный backend и Telegram-бот для криптотрейдинга в реальном времени.  
API на **FastAPI**, бот на **Aiogram**, база на **MySQL** с миграциями через **Alembic**.  
Проект поддерживает работу с котировками, ордерами, балансами, промокодами и уведомлениями.

---

## ✨ Возможности
- 🔑 Авторизация (JWT), профили пользователей
- 📈 Торговые операции: ордера, история, отчёты
- 💰 Баланс, пополнения, выводы
- 🎟 Промокоды и бонусная система
- 🤖 Telegram-бот с командами и уведомлениями
- 📊 Графики и шаблоны страниц (cryptoFront)
- 🛠 Админ-панель (пользователи, статистика, промокоды)
- 📦 Миграции БД через Alembic

---

## 🧱 Стек технологий
- **Python 3.10+**
- **FastAPI** (REST API + OpenAPI)
- **Aiogram 3** (Telegram-бот)
- **SQLAlchemy 2** + **Alembic**
- **MySQL** (или совместимая СУБД)
- **Jinja2** шаблоны (cryptoFront)
- **Pydantic** схемы
- **Uvicorn** (ASGI-сервер)

---

## 📂 Структура проекта
├── api/            # роуты и схемы FastAPI
├── bot/            # Telegram-бот (Aiogram)
├── database/       # модели, DAO, миграции
├── alembic/        # alembic.ini и версии
├── cryptoFront/    # HTML-шаблоны
├── utils/          # интеграции и утилиты
├── main.py         # точка входа FastAPI + bot
├── config.example.py
└── requirements.txt

---

## 📸 Скриншоты
| AdminPanel | Telegram Bot | CryptoFront |
|------------|--------------|-------------|
| ![AdminPanel](docs/screenshots/adminpanel.png) | ![Bot](docs/screenshots/bot.png) | ![Front](docs/screenshots/front.png) |

> Скриншоты добавлены как заглушки. В реальном запуске можно заменить на настоящие.

---

## ⚙️ Установка и запуск
> Проект предназначен для портфолио. Ниже — упрощённая инструкция.

### 1. Клонирование
```bash
git clone https://github.com/<user>/crypto-trade-bot.git
cd crypto-trade-bot

python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp config.example.py config.py