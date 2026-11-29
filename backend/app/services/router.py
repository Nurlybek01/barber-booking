from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.service import require_staff
from app.catalog.schemas import ServiceCreate, ServiceResponse, ServiceUpdate
from app.catalog.service import (
    create_service,
    delete_service,
    list_services,
    update_service,
)
from app.db.database import get_db
from app.db.models import Service

router = APIRouter(prefix="/services", tags=["services"])


def get_service(db: Session, service_id: int) -> Service:
    service = db.query(Service).filter(Service.id == service_id).first()
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Услуга не найдена")
    return service


@router.get("", response_model=list[ServiceResponse])
def read_services(
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return list_services(db)


@router.post("", response_model=ServiceResponse, status_code=status.HTTP_201_CREATED)
def add_service(
    payload: ServiceCreate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return create_service(db, payload.name, payload.price, payload.duration_minutes)


@router.patch("/{service_id}", response_model=ServiceResponse)
def edit_service(
    service_id: int,
    payload: ServiceUpdate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return update_service(
        db,
        get_service(db, service_id),
        payload.name,
        payload.price,
        payload.duration_minutes,
        payload.is_active,
    )


@router.delete("/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_service(
    service_id: int,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    delete_service(db, get_service(db, service_id))
