# Barber Booking

Веб-приложение для записи в парикмахерскую: клиент выбирает услугу, мастера и время, а сотрудник управляет расписанием и записями. Ножницы пока виртуальные, но структура уже вполне настоящая.

## Стек

- **Frontend:** React, Vite, TypeScript, React Router
- **Backend:** FastAPI, SQLAlchemy
- **База данных:** SQLite
- **Тесты:** pytest

## Запуск

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API будет доступен по адресу `http://localhost:8000`.

### Frontend

В новом терминале:

```bash
cd frontend
npm install
npm run dev
```

Приложение откроется по адресу `http://localhost:5173`.

## Проверка

```bash
cd frontend && npm run build
cd ../backend && pytest
```
## Демо-вход сотрудника

Логин: `gulnur`  
Пароль: `qwerty`

При входе фронтенд обращается к `POST /auth/login`. Токен сохраняется в `localStorage` и защищает страницы панели администратора.