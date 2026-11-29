from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.service import require_staff
from app.db.database import get_db
from app.db.models import ClosedPeriod
from app.schedule.schemas import (
    ClosedPeriodCreate,
    ClosedPeriodResponse,
    WorkScheduleResponse,
    WorkScheduleSave,
)
from app.schedule.service import (
    create_closed_period,
    delete_closed_period,
    list_closed_periods,
    list_work_schedule,
    save_work_schedule,
)

router = APIRouter(prefix="/schedule", tags=["schedule"])


@router.get("", response_model=list[WorkScheduleResponse])
def read_work_schedule(db: Session = Depends(get_db)):
    return list_work_schedule(db)


@router.put("", response_model=list[WorkScheduleResponse])
def save_schedule(
    items: list[WorkScheduleSave],
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return save_work_schedule(
        db,
        [item.model_dump() for item in items],
    )


@router.get("/closed-periods", response_model=list[ClosedPeriodResponse])
def read_closed_periods(
    period_date: date | None = None,
    db: Session = Depends(get_db),
):
    return list_closed_periods(db, period_date)


@router.post(
    "/closed-periods",
    response_model=ClosedPeriodResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_closed_period(
    payload: ClosedPeriodCreate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return create_closed_period(
        db,
        payload.date,
        payload.start_time,
        payload.end_time,
        payload.all_day,
    )


@router.delete("/closed-periods/{period_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_closed_period(
    period_id: int,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    period = db.query(ClosedPeriod).filter(ClosedPeriod.id == period_id).first()
    if period is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Закрытый период не найден",
        )
    delete_closed_period(db, period)
