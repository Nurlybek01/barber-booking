from datetime import datetime

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.catalog.service import (
    create_master,
    create_service,
    delete_master,
    delete_service,
    list_active_masters,
    list_active_services,
)
from app.db.models import Base, Booking, Master, Service


def session_for_test():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return Session(engine)


def test_catalog_lists_only_active_entities():
    db = session_for_test()
    active_service = create_service(db, "Стрижка", 3000, 60)
    inactive_service = create_service(db, "Старая услуга", 1000, 30)
    inactive_service.is_active = False
    active_master = create_master(db, "Алексей")
    inactive_master = create_master(db, "Старый мастер")
    inactive_master.is_active = False
    db.commit()

    assert [item.id for item in list_active_services(db)] == [active_service.id]
    assert [item.id for item in list_active_masters(db)] == [active_master.id]


def test_delete_entity_with_booking_deactivates_it():
    db = session_for_test()
    master = create_master(db, "Алексей")
    service = create_service(db, "Стрижка", 3000, 60)
    db.add(
        Booking(
            master_id=master.id,
            service_id=service.id,
            client_name="Клиент",
            phone="+77000000000",
            starts_at=datetime(2026, 10, 21, 10),
            ends_at=datetime(2026, 10, 21, 11),
            code="BK-TEST",
            status="confirmed",
        )
    )
    db.commit()

    assert delete_master(db, master) is False
    assert delete_service(db, service) is False
    assert db.get(Master, master.id).is_active is False
    assert db.get(Service, service.id).is_active is False


def test_delete_unused_entity_removes_it():
    db = session_for_test()
    master = create_master(db, "Алексей")
    service = create_service(db, "Стрижка", 3000, 60)

    assert delete_master(db, master) is True
    assert delete_service(db, service) is True
    assert db.get(Master, master.id) is None
    assert db.get(Service, service.id) is None
