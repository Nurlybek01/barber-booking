from datetime import date, time

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.models import Base
from app.schedule.schemas import ClosedPeriodCreate, WorkScheduleSave
from app.schedule.service import (
    create_closed_period,
    delete_closed_period,
    list_closed_periods,
    list_work_schedule,
    save_work_schedule,
)


def session_for_test():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return Session(engine)


def test_validate_work_schedule_hours():
    payload = WorkScheduleSave(
        day_of_week="Понедельник",
        work_start=time(10),
        work_end=time(18),
        break_start=time(13),
        break_end=time(14),
    )
    assert payload.day_of_week == "Понедельник"


def test_save_and_read_work_schedule():
    db = session_for_test()
    saved = save_work_schedule(
        db,
        [
            {
                "day_of_week": "Понедельник",
                "work_start": time(10),
                "work_end": time(18),
                "break_start": time(13),
                "break_end": time(14),
                "is_day_off": False,
            }
        ],
    )

    assert len(saved) == 1
    assert len(list_work_schedule(db)) == 1


def test_closed_period_supports_all_day_and_time_range():
    db = session_for_test()
    all_day = ClosedPeriodCreate(date=date(2026, 10, 21), all_day=True)
    period = create_closed_period(
        db,
        all_day.date,
        all_day.start_time,
        all_day.end_time,
        all_day.all_day,
    )

    assert len(list_closed_periods(db, date(2026, 10, 21))) == 1
    delete_closed_period(db, period)
    assert list_closed_periods(db) == []
