from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class BookingCreate(BaseModel):
    master_id: int = Field(gt=0)
    service_id: int = Field(gt=0)
    client_name: str = Field(min_length=2, max_length=200)
    phone: str = Field(min_length=5, max_length=30)
    starts_at: datetime

    @field_validator("client_name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Имя должно содержать минимум 2 символа")
        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        digits = "".join(character for character in value if character.isdigit())
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Некорректный номер телефона")
        return digits


class BookingUpdate(BaseModel):
    master_id: int | None = Field(default=None, gt=0)
    service_id: int | None = Field(default=None, gt=0)
    client_name: str | None = Field(default=None, min_length=2, max_length=200)
    phone: str | None = Field(default=None, min_length=5, max_length=30)
    starts_at: datetime | None = None
    status: str | None = None

    @field_validator("client_name")
    @classmethod
    def validate_update_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Имя должно содержать минимум 2 символа")
        return value

    @field_validator("phone")
    @classmethod
    def validate_update_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = "".join(character for character in value if character.isdigit())
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Некорректный номер телефона")
        return digits


class BookingCancel(BaseModel):
    phone: str = Field(min_length=5, max_length=30)


class BookingLookup(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    phone: str = Field(min_length=5, max_length=30)


class BookingResponse(BaseModel):
    id: int
    code: str
    master_id: int
    service_id: int
    client_name: str
    phone: str
    starts_at: datetime
    ends_at: datetime
    status: str

    model_config = {"from_attributes": True}


class BookingLookupResponse(BaseModel):
    id: int
    code: str
    client_name: str
    phone: str
    master_name: str
    service_name: str
    starts_at: datetime
    ends_at: datetime
    status: str