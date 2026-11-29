from collections.abc import Generator

from sqlalchemy import inspect, text
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import DATABASE_URL


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def ensure_database_schema() -> None:
    columns = {
        "services": {
            "name": "VARCHAR NOT NULL DEFAULT ''",
            "price": "FLOAT NOT NULL DEFAULT 0",
            "duration_minutes": "INTEGER NOT NULL DEFAULT 0",
            "is_active": "BOOLEAN NOT NULL DEFAULT 1",
        },
        "masters": {
            "name": "VARCHAR NOT NULL DEFAULT ''",
            "is_active": "BOOLEAN NOT NULL DEFAULT 1",
        },
        "work_schedules": {
            "day_of_week": "VARCHAR NOT NULL DEFAULT ''",
            "work_start": "TIME",
            "work_end": "TIME",
            "break_start": "TIME",
            "break_end": "TIME",
            "is_day_off": "BOOLEAN NOT NULL DEFAULT 0",
        },
        "closed_periods": {
            "date": "DATE",
            "start_time": "TIME",
            "end_time": "TIME",
            "all_day": "BOOLEAN NOT NULL DEFAULT 0",
        },
        "bookings": {
            "master_id": "INTEGER",
            "service_id": "INTEGER",
            "client_name": "VARCHAR NOT NULL DEFAULT ''",
            "phone": "VARCHAR NOT NULL DEFAULT ''",
            "starts_at": "DATETIME",
            "ends_at": "DATETIME",
            "code": "VARCHAR",
            "status": "VARCHAR NOT NULL DEFAULT 'new'",
        },
        "staff": {
            "username": "VARCHAR",
            "password_hash": "VARCHAR",
        },
    }

    with engine.begin() as connection:
        inspector = inspect(connection)
        for table_name, table_columns in columns.items():
            existing = {column["name"] for column in inspector.get_columns(table_name)}
            for column_name, definition in table_columns.items():
                if column_name not in existing:
                    connection.execute(
                        text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")
                    )

        connection.execute(
            text("CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_code ON bookings(code)")
        )
        connection.execute(
            text("CREATE UNIQUE INDEX IF NOT EXISTS uq_staff_username ON staff(username)")
        )


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
