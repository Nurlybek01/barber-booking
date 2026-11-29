from sqlalchemy.orm import Session

from app.db.models import Booking, Master, Service


def list_active_services(db: Session) -> list[Service]:
    return db.query(Service).filter(Service.is_active.is_(True)).order_by(Service.id).all()


def list_active_masters(db: Session) -> list[Master]:
    return db.query(Master).filter(Master.is_active.is_(True)).order_by(Master.id).all()


def list_services(db: Session) -> list[Service]:
    return db.query(Service).order_by(Service.id).all()


def list_masters(db: Session) -> list[Master]:
    return db.query(Master).order_by(Master.id).all()


def create_service(db: Session, name: str, price: float, duration_minutes: int) -> Service:
    service = Service(name=name.strip(), price=price, duration_minutes=duration_minutes)
    db.add(service)
    db.commit()
    db.refresh(service)
    return service


def update_service(
    db: Session,
    service: Service,
    name: str | None,
    price: float | None,
    duration_minutes: int | None,
    is_active: bool | None,
) -> Service:
    if name is not None:
        service.name = name.strip()
    if price is not None:
        service.price = price
    if duration_minutes is not None:
        service.duration_minutes = duration_minutes
    if is_active is not None:
        service.is_active = is_active
    db.commit()
    db.refresh(service)
    return service


def delete_service(db: Session, service: Service) -> bool:
    has_bookings = db.query(Booking).filter(Booking.service_id == service.id).first() is not None
    if has_bookings:
        service.is_active = False
        db.commit()
        db.refresh(service)
        return False
    db.delete(service)
    db.commit()
    return True


def create_master(db: Session, name: str) -> Master:
    master = Master(name=name.strip())
    db.add(master)
    db.commit()
    db.refresh(master)
    return master


def update_master(db: Session, master: Master, name: str | None, is_active: bool | None) -> Master:
    if name is not None:
        master.name = name.strip()
    if is_active is not None:
        master.is_active = is_active
    db.commit()
    db.refresh(master)
    return master


def delete_master(db: Session, master: Master) -> bool:
    has_bookings = db.query(Booking).filter(Booking.master_id == master.id).first() is not None
    if has_bookings:
        master.is_active = False
        db.commit()
        db.refresh(master)
        return False
    db.delete(master)
    db.commit()
    return True