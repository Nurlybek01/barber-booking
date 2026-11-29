from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.service import require_staff
from app.catalog.schemas import MasterCreate, MasterResponse, MasterUpdate
from app.catalog.service import create_master, delete_master, list_masters, update_master
from app.db.database import get_db
from app.db.models import Master

router = APIRouter(prefix="/masters", tags=["masters"])


def get_master(db: Session, master_id: int) -> Master:
    master = db.query(Master).filter(Master.id == master_id).first()
    if master is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Мастер не найден")
    return master


@router.get("", response_model=list[MasterResponse])
def read_masters(
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return list_masters(db)


@router.post("", response_model=MasterResponse, status_code=status.HTTP_201_CREATED)
def add_master(
    payload: MasterCreate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return create_master(db, payload.name)


@router.patch("/{master_id}", response_model=MasterResponse)
def edit_master(
    master_id: int,
    payload: MasterUpdate,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    return update_master(db, get_master(db, master_id), payload.name, payload.is_active)


@router.delete("/{master_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_master(
    master_id: int,
    db: Session = Depends(get_db),
    _staff: str = Depends(require_staff),
):
    delete_master(db, get_master(db, master_id))
