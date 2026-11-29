from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.catalog.schemas import MasterResponse, ServiceResponse
from app.catalog.service import list_active_masters, list_active_services
from app.db.database import get_db

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("/services", response_model=list[ServiceResponse])
def catalog_services(db: Session = Depends(get_db)):
    return list_active_services(db)


@router.get("/masters", response_model=list[MasterResponse])
def catalog_masters(
    db: Session = Depends(get_db),
):
    return list_active_masters(db)
