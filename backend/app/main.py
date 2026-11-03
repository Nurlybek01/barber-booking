from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.bookings.router import router as bookings_router
from app.auth.router import router as auth_router
from app.catalog.router import router as catalog_router
from app.clients.router import router as clients_router
from app.core.config import FRONTEND_URL
from app.db.database import engine
from app.db.models import Base
from app.masters.router import router as masters_router
from app.schedule.router import router as schedule_router
from app.services.router import router as services_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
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
