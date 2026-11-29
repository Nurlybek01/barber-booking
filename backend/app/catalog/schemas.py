from pydantic import BaseModel, Field


class ServiceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    price: float = Field(ge=0)
    duration_minutes: int = Field(gt=0)


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    price: float | None = Field(default=None, ge=0)
    duration_minutes: int | None = Field(default=None, gt=0)
    is_active: bool | None = None


class ServiceResponse(BaseModel):
    id: int
    name: str
    price: float
    duration_minutes: int
    is_active: bool

    model_config = {"from_attributes": True}


class MasterCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)


class MasterUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    is_active: bool | None = None


class MasterResponse(BaseModel):
    id: int
    name: str
    is_active: bool

    model_config = {"from_attributes": True}