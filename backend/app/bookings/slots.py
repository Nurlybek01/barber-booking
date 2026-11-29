from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from app.bookings.service import is_cancelled_status
from app.db.models import Booking, ClosedPeriod, Master, Service, WorkSchedule


DAYS_RU = (
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
    "Воскресенье",
)


def intervals_overlap(
    first_start,
    first_end,
    second_start,
    second_end,
) -> bool:
    return first_start < second_end and second_start < first_end


def get_free_slots(
    db: Session,
    master_id: int,
    service_id: int,
    target_date: date,
) -> list[datetime]:
    master = db.query(Master).filter(Master.id == master_id).first()
    service = db.query(Service).filter(Service.id == service_id).first()
    if (
        master is None
        or not master.is_active
        or service is None
        or not service.is_active
    ):
        return []

    schedule = (
        db.query(WorkSchedule)
        .filter(WorkSchedule.day_of_week == DAYS_RU[target_date.weekday()])
        .first()
    )
    if (
        schedule is None
        or schedule.is_day_off
        or schedule.work_start is None
        or schedule.work_end is None
    ):
        return []

    day_start = datetime.combine(target_date, schedule.work_start)
    day_end = datetime.combine(target_date, schedule.work_end)
    cursor = day_start
    slots: list[datetime] = []

    while cursor + timedelta(minutes=service.duration_minutes) <= day_end:
        slot_end = cursor + timedelta(minutes=service.duration_minutes)
        if is_interval_available(db, master_id, cursor, slot_end):
            slots.append(cursor)
        cursor += timedelta(minutes=30)

    return slots


def is_interval_available(
    db: Session,
    master_id: int,
    starts_at: datetime,
    ends_at: datetime,
    exclude_booking_id: int | None = None,
) -> bool:
    if starts_at >= ends_at:
        return False

    master = db.query(Master).filter(Master.id == master_id).first()
    if master is None or not master.is_active:
        return False

    target_date = starts_at.date()
    schedule = (
        db.query(WorkSchedule)
        .filter(WorkSchedule.day_of_week == DAYS_RU[target_date.weekday()])
        .first()
    )
    if (
        schedule is None
        or schedule.is_day_off
        or schedule.work_start is None
        or schedule.work_end is None
    ):
        return False

    day_start = datetime.combine(target_date, schedule.work_start)
    day_end = datetime.combine(target_date, schedule.work_end)
    if starts_at < day_start or ends_at > day_end:
        return False

    if schedule.break_start is not None and schedule.break_end is not None:
        break_start = datetime.combine(target_date, schedule.break_start)
        break_end = datetime.combine(target_date, schedule.break_end)
        if intervals_overlap(starts_at, ends_at, break_start, break_end):
            return False

    closed_periods = (
        db.query(ClosedPeriod)
        .filter(ClosedPeriod.date == target_date)
        .all()
    )
    for period in closed_periods:
        if period.all_day:
            return False
        if period.start_time is not None and period.end_time is not None:
            closed_start = datetime.combine(target_date, period.start_time)
            closed_end = datetime.combine(target_date, period.end_time)
            if intervals_overlap(starts_at, ends_at, closed_start, closed_end):
                return False

    query = db.query(Booking).filter(
        Booking.master_id == master_id,
        Booking.starts_at < ends_at,
        Booking.ends_at > starts_at,
    )
    if exclude_booking_id is not None:
        query = query.filter(Booking.id != exclude_booking_id)
    return not any(not is_cancelled_status(booking.status) for booking in query.all())
