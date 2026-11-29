from datetime import datetime

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.bookings.router import lookup_booking
from app.bookings.schemas import BookingLookup
from app.db.models import Base, Booking, Master, Service


def test_lookup_booking_matches_code_and_normalized_phone():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    db = Session(engine)
    master = Master(name="Мастер", is_active=True)
    service = Service(name="Стрижка", price=3000, duration_minutes=60, is_active=True)
    db.add_all([master, service])
    db.flush()
    db.add(
        Booking(
            master_id=master.id,
            service_id=service.id,
            client_name="Клиент",
            phone="+7 (700) 000-00-01",
            starts_at=datetime(2026, 10, 21, 15),
            ends_at=datetime(2026, 10, 21, 16),
            code="BK-LOOKUP01",
            status="confirmed",
        )
    )
    db.commit()

    result = lookup_booking(
        BookingLookup(code=" BK-LOOKUP01 ", phone="77000000001"),
        db,
    )

    assert result["code"] == "BK-LOOKUP01"
    assert result["master_name"] == "Мастер"
    assert result["service_name"] == "Стрижка"


def test_lookup_booking_does_not_reveal_record_with_wrong_phone():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    db = Session(engine)
    master = Master(name="Мастер", is_active=True)
    service = Service(name="Стрижка", price=3000, duration_minutes=60, is_active=True)
    db.add_all([master, service])
    db.flush()
    db.add(
        Booking(
            master_id=master.id,
            service_id=service.id,
            client_name="Клиент",
            phone="77000000001",
            starts_at=datetime(2026, 10, 21, 15),
            ends_at=datetime(2026, 10, 21, 16),
            code="BK-LOOKUP02",
            status="confirmed",
        )
    )
    db.commit()

    with pytest.raises(HTTPException) as error:
        lookup_booking(
            BookingLookup(code="BK-LOOKUP02", phone="77000000002"),
            db,
        )

    assert error.value.status_code == 404
