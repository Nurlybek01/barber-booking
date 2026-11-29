from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.service import require_staff
from app.bookings.schemas import (
    BookingCancel,
    BookingCreate,
    BookingLookup,
    BookingLookupResponse,
    BookingResponse,
    BookingUpdate,
)
from app.bookings.service import generate_booking_code, is_cancelled_status, normalize_phone
from app.bookings.slots import get_free_slots, is_interval_available
from app.db.database import get_db
from app.db.models import Booking, Master, Service


router = APIRouter(prefix="/bookings", tags=["bookings"])


def normalize_datetime(value: datetime) -> datetime:
    return value.replace(tzinfo=None)


def get_booking(db: Session, booking_id: int) -> Booking:
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Запись не найдена")
    return booking


@router.get("/slots")
def read_slots(
    target_date: date,
    master_id: int = Query(gt=0),
    service_id: int = Query(gt=0),
    db: Session = Depends(get_db),
):
    return {
        "slots": [
            slot.isoformat()
            for slot in get_free_slots(db, master_id, service_id, target_date)
        ]
    }


@router.post("/lookup", response_model=BookingLookupResponse)
def lookup_booking(payload: BookingLookup, db: Session = Depends(get_db)):
    result = (
        db.query(Booking, Master.name, Service.name)
        .join(Master, Booking.master_id == Master.id)
        .join(Service, Booking.service_id == Service.id)
        .filter(Booking.code == payload.code.strip())
        .first()
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Запись не найдена")

    booking, master_name, service_name = result
    if normalize_phone(booking.phone) != normalize_phone(payload.phone):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Запись не найдена")

    return {
        "id": booking.id,
        "code": booking.code,
        "client_name": booking.client_name,
        "phone": booking.phone,
        "master_name": master_name,
        "service_name": service_name,
        "starts_at": booking.starts_at,
        "ends_at": booking.ends_at,
        "status": booking.status,
    }


@router.post("", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, db: Session = Depends(get_db)):
    master = db.query(Master).filter(Master.id == payload.master_id).first()
    if master is None or not master.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Мастер не найден")

    service = db.query(Service).filter(Service.id == payload.service_id).first()
    if service is None or not service.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Услуга не найдена")

    starts_at = normalize_datetime(payload.starts_at)
    ends_at = starts_at + timedelta(minutes=service.duration_minutes)
    if not is_interval_available(db, master.id, starts_at, ends_at):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Выбранное время недоступно",
        )

    booking = Booking(
        master_id=master.id,
        service_id=service.id,
        client_name=payload.client_name,
        phone=payload.phone,
        starts_at=starts_at,
        ends_at=ends_at,
        code=generate_booking_code(db),
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/{code}/cancel", response_model=BookingResponse)
def cancel_booking_by_code(
    code: str,
    payload: BookingCancel,
    db: Session = Depends(get_db),
):
    phone = normalize_phone(payload.phone)
    booking = db.query(Booking).filter(Booking.code == code).first()
    if booking is None or normalize_phone(booking.phone) != phone:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Запись не найдена")
    if is_cancelled_status(booking.status):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Запись уже отменена")
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking


@router.get("", response_model=list[BookingResponse])
def list_bookings(
    target_date: date | None = None,
    master_id: int | None = None,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    query = db.query(Booking)
    if target_date is not None:
        day_start = datetime.combine(target_date, datetime.min.time())
        day_end = datetime.combine(target_date + timedelta(days=1), datetime.min.time())
        query = query.filter(
            Booking.starts_at >= day_start,
            Booking.starts_at < day_end,
        )
    if master_id is not None:
        query = query.filter(Booking.master_id == master_id)
    return query.order_by(Booking.starts_at).all()


@router.post("/staff", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def staff_create_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return create_booking(payload, db)


@router.patch("/{booking_id}", response_model=BookingResponse)
def update_booking(
    booking_id: int,
    payload: BookingUpdate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    booking = get_booking(db, booking_id)
    if is_cancelled_status(booking.status):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Нельзя перенести отменённую запись",
        )
    master_id = payload.master_id if payload.master_id is not None else booking.master_id
    service_id = payload.service_id if payload.service_id is not None else booking.service_id

    master = db.query(Master).filter(Master.id == master_id).first()
    service = db.query(Service).filter(Service.id == service_id).first()
    if master is None or not master.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Мастер не найден")
    if service is None or not service.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Услуга не найдена")

    starts_at = (
        normalize_datetime(payload.starts_at)
        if payload.starts_at is not None
        else booking.starts_at
    )
    ends_at = starts_at + timedelta(minutes=service.duration_minutes)
    if not is_interval_available(
        db,
        master_id,
        starts_at,
        ends_at,
        exclude_booking_id=booking.id,
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Выбранное время недоступно",
        )

    if payload.client_name is not None:
        booking.client_name = payload.client_name.strip()
    if payload.phone is not None:
        booking.phone = normalize_phone(payload.phone)
    booking.master_id = master_id
    booking.service_id = service_id
    booking.starts_at = starts_at
    booking.ends_at = ends_at
    if payload.status is not None:
        if payload.status not in {"confirmed", "cancelled"}:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Недопустимый статус")
        booking.status = payload.status
    db.commit()
    db.refresh(booking)
    return booking


@router.delete("/{booking_id}", response_model=BookingResponse)
def staff_cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    booking = get_booking(db, booking_id)
    if is_cancelled_status(booking.status):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Запись уже отменена")
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking
