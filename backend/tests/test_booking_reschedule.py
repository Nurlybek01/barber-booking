from datetime import datetime, time

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.bookings.router import update_booking
from app.bookings.schemas import BookingUpdate
from app.bookings.slots import is_interval_available
from app.db.models import Base, Booking, Master, Service, WorkSchedule


def test_admin_reschedule_moves_booking_and_preserves_it_on_conflict():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    db = Session(engine)

    master = Master(name="Мастер", is_active=True)
    service = Service(
        name="Стрижка",
        price=3000,
        duration_minutes=60,
        is_active=True,
    )
    schedule = WorkSchedule(
        day_of_week="Среда",
        work_start=time(10),
        work_end=time(18),
        break_start=time(13),
        break_end=time(14),
        is_day_off=False,
    )
    db.add_all([master, service, schedule])
    db.flush()

    booking = Booking(
        master_id=master.id,
        service_id=service.id,
        client_name="Клиент 1",
        phone="77000000001",
        starts_at=datetime(2026, 10, 21, 15),
        ends_at=datetime(2026, 10, 21, 16),
        code="BK-MOVE01",
        status="confirmed",
    )
    occupied_booking = Booking(
        master_id=master.id,
        service_id=service.id,
        client_name="Клиент 2",
        phone="77000000002",
        starts_at=datetime(2026, 10, 21, 11),
        ends_at=datetime(2026, 10, 21, 12),
        code="BK-OCCUP01",
        status="confirmed",
    )
    db.add_all([booking, occupied_booking])
    db.commit()

    moved = update_booking(
        booking.id,
        BookingUpdate(starts_at=datetime(2026, 10, 21, 16)),
        db,
        _staff="staff",
    )
    assert moved.starts_at == datetime(2026, 10, 21, 16)
    assert is_interval_available(
        db,
        master.id,
        datetime(2026, 10, 21, 15),
        datetime(2026, 10, 21, 16),
    )

    with pytest.raises(HTTPException) as error:
        update_booking(
            booking.id,
            BookingUpdate(starts_at=datetime(2026, 10, 21, 11)),
            db,
            _staff="staff",
        )

    assert error.value.status_code == 409
    assert db.get(Booking, booking.id).starts_at == datetime(2026, 10, 21, 16)


@pytest.mark.parametrize("cancelled_status", ["cancelled", "Отменена"])
def test_cancelled_booking_does_not_block_slot_or_allow_rescheduling(cancelled_status):
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    db = Session(engine)
    master = Master(name="Мастер", is_active=True)
    service = Service(
        name="Стрижка",
        price=3000,
        duration_minutes=60,
        is_active=True,
    )
    schedule = WorkSchedule(
        day_of_week="Среда",
        work_start=time(10),
        work_end=time(18),
        break_start=time(13),
        break_end=time(14),
        is_day_off=False,
    )
    db.add_all([master, service, schedule])
    db.flush()
    cancelled_booking = Booking(
        master_id=master.id,
        service_id=service.id,
        client_name="Отменённый клиент",
        phone="77000000001",
        starts_at=datetime(2026, 10, 21, 11),
        ends_at=datetime(2026, 10, 21, 12),
        code="BK-CANCEL1",
        status=cancelled_status,
    )
    db.add(cancelled_booking)
    db.commit()

    assert is_interval_available(
        db,
        master.id,
        datetime(2026, 10, 21, 11),
        datetime(2026, 10, 21, 12),
    )
    with pytest.raises(HTTPException) as error:
        update_booking(
            cancelled_booking.id,
            BookingUpdate(starts_at=datetime(2026, 10, 21, 16)),
            db,
            _staff="staff",
        )

    assert error.value.status_code == 409
    assert db.get(Booking, cancelled_booking.id).starts_at == datetime(2026, 10, 21, 11)
