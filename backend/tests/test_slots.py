from datetime import date, datetime, time

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.bookings.slots import get_free_slots, is_interval_available
from app.db.models import Base, ClosedPeriod, Master, Service, WorkSchedule


def session_for_test():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return Session(engine)


def create_catalog(db: Session):
    master = Master(name="Алексей", is_active=True)
    service = Service(name="Стрижка", price=3000, duration_minutes=60, is_active=True)
    schedule = WorkSchedule(
        day_of_week="Среда",
        work_start=time(10),
        work_end=time(12),
        break_start=time(11),
        break_end=time(11, 30),
        is_day_off=False,
    )
    db.add_all([master, service, schedule])
    db.commit()
    db.refresh(master)
    db.refresh(service)
    return master, service


def test_free_slots_exclude_break():
    db = session_for_test()
    master, service = create_catalog(db)

    slots = get_free_slots(db, master.id, service.id, date(2026, 10, 21))

    assert datetime(2026, 10, 21, 10) in slots
    assert datetime(2026, 10, 21, 11) not in slots
    assert datetime(2026, 10, 21, 11, 30) not in slots


def test_closed_period_makes_slot_unavailable():
    db = session_for_test()
    master, _ = create_catalog(db)
    db.add(
        ClosedPeriod(
            date=date(2026, 10, 21),
            start_time=None,
            end_time=None,
            all_day=True,
        )
    )
    db.commit()

    assert not is_interval_available(
        db,
        master.id,
        datetime(2026, 10, 21, 10),
        datetime(2026, 10, 21, 11),
    )


def test_day_off_has_no_slots():
    db = session_for_test()
    master, service = create_catalog(db)
    schedule = db.query(WorkSchedule).first()
    schedule.is_day_off = True
    db.commit()

    assert get_free_slots(db, master.id, service.id, date(2026, 10, 21)) == []
