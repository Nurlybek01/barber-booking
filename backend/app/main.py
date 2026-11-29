from contextlib import asynccontextmanager
from datetime import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.bookings.router import router as bookings_router
from app.auth.router import router as auth_router
from app.catalog.router import router as catalog_router
from app.clients.router import router as clients_router
from app.core.config import FRONTEND_URL
from app.db.database import SessionLocal, engine, ensure_database_schema
from app.db.models import Base, Master, Service, Staff, WorkSchedule
from app.auth.service import hash_password
from app.core.config import DEMO_STAFF_LOGIN, DEMO_STAFF_PASSWORD
from app.masters.router import router as masters_router
from app.schedule.router import router as schedule_router
from app.services.router import router as services_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_database_schema()
    with SessionLocal() as db:
        staff = db.query(Staff).filter(Staff.username == DEMO_STAFF_LOGIN).first()
        if staff is None:
            db.add(
                Staff(
                    username=DEMO_STAFF_LOGIN,
                    password_hash=hash_password(DEMO_STAFF_PASSWORD),
                )
            )
            db.commit()
        if db.query(WorkSchedule).count() == 0:
            db.add_all(
                [
                    WorkSchedule(
                        day_of_week=day,
                        work_start=None if day == "Вторник" else time(10),
                        work_end=None if day == "Вторник" else time(18),
                        break_start=None if day == "Вторник" else time(13, 20),
                        break_end=None if day == "Вторник" else time(14),
                        is_day_off=day == "Вторник",
                    )
                    for day in (
                        "Понедельник",
                        "Вторник",
                        "Среда",
                        "Четверг",
                        "Пятница",
                        "Суббота",
                        "Воскресенье",
                    )
                ]
            )
            db.commit()
        if db.query(Master).count() == 0:
            db.add_all(
                [
                    Master(name="Алексей", is_active=True),
                    Master(name="Алия", is_active=True),
                ]
            )
            db.commit()
        if db.query(Service).count() == 0:
            db.add_all(
                [
                    Service(name="Мужская стрижка", price=3000, duration_minutes=60, is_active=True),
                    Service(name="Стрижка машинкой", price=2000, duration_minutes=30, is_active=True),
                    Service(name="Стрижка и оформление бороды", price=5000, duration_minutes=90, is_active=True),
                    Service(name="Женская стрижка", price=5000, duration_minutes=60, is_active=True),
                    Service(name="Стрижка и укладка", price=7000, duration_minutes=90, is_active=True),
                    Service(name="Укладка волос", price=4000, duration_minutes=45, is_active=True),
                ]
            )
            db.commit()
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(services_router)
app.include_router(masters_router)
app.include_router(clients_router)
app.include_router(bookings_router)
app.include_router(schedule_router)
app.include_router(auth_router)
app.include_router(catalog_router)
