# Barber Booking

Веб-приложение для онлайн-записи в парикмахерскую.

## Стек

- **Frontend:** React, Vite, TypeScript, React Router
- **Backend:** FastAPI, SQLAlchemy
- **База данных:** SQLite
- **Тесты:** pytest

## Возможности

- Клиент выбирает услугу, мастера и свободный слот на ближайшие 3 недели.
- Поиск и отмена записи по коду и телефону.
- Сотрудник управляет услугами, мастерами, расписанием и закрытым временем.
- Сотрудник просматривает, создаёт, переносит и отменяет записи.
- Занятость слотов проверяется backend; отменённые записи не блокируют время.

## Запуск

### Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API: `http://localhost:8000`; документация: `http://localhost:8000/docs`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Приложение: `http://localhost:5173`.

## Проверка

```bash
cd frontend && npm run build
cd ../backend && .venv/bin/python -m pytest
```

## Демо-вход сотрудника

Логин: `gulnur`, пароль: `qwerty`.