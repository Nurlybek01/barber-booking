from datetime import date

from sqlalchemy.orm import Session

from app.db.models import ClosedPeriod, WorkSchedule


def list_work_schedule(db: Session) -> list[WorkSchedule]:
    return db.query(WorkSchedule).order_by(WorkSchedule.id).all()


def save_work_schedule(db: Session, items: list[dict]) -> list[WorkSchedule]:
    saved: list[WorkSchedule] = []
    for item in items:
        row = (
            db.query(WorkSchedule)
            .filter(WorkSchedule.day_of_week == item["day_of_week"])
            .first()
        )
        if row is None:
            row = WorkSchedule(day_of_week=item["day_of_week"])
            db.add(row)

        row.work_start = item["work_start"]
        row.work_end = item["work_end"]
        row.break_start = item["break_start"]
        row.break_end = item["break_end"]
        row.is_day_off = item["is_day_off"]
        saved.append(row)

    db.commit()
    for row in saved:
        db.refresh(row)
    return saved


def list_closed_periods(db: Session, period_date: date | None = None) -> list[ClosedPeriod]:
    query = db.query(ClosedPeriod)
    if period_date is not None:
        query = query.filter(ClosedPeriod.date == period_date)
    return query.order_by(ClosedPeriod.date, ClosedPeriod.start_time).all()


def create_closed_period(
    db: Session,
    period_date: date,
    start_time,
    end_time,
    all_day: bool,
) -> ClosedPeriod:
    period = ClosedPeriod(
        date=period_date,
        start_time=None if all_day else start_time,
        end_time=None if all_day else end_time,
        all_day=all_day,
    )
    db.add(period)
    db.commit()
    db.refresh(period)
    return period


def delete_closed_period(db: Session, period: ClosedPeriod) -> None:
    db.delete(period)
    db.commit()