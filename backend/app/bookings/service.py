import secrets
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.db.models import Booking


def is_cancelled_status(status: str) -> bool:
    normalized = status.strip().casefold().replace("ё", "е")
    return normalized in {
        "cancelled",
        "canceled",
        "отменена",
        "отменено",
        "отменен",
    }


def intervals_overlap(
    first_start: time,
    first_end: time,
    second_start: time,
    second_end: time,
) -> bool:
    return first_start < second_end and second_start < first_end


def normalize_phone(phone: str) -> str:
    return "".join(character for character in phone if character.isdigit())


def generate_booking_code(db: Session) -> str:
    while True:
        code = f"BK-{secrets.token_hex(4).upper()}"
        if db.query(Booking).filter(Booking.code == code).first() is None:
            return code