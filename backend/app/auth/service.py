import secrets
import hashlib

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import DEMO_STAFF_LOGIN, DEMO_STAFF_PASSWORD
from app.core.config import PASSWORD_HASH_ALGORITHM, PASSWORD_HASH_ITERATIONS
from app.db.database import SessionLocal
from app.db.models import Staff


_bearer = HTTPBearer(auto_error=False)
_active_tokens: set[str] = set()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    password_hash = hashlib.pbkdf2_hmac(
        PASSWORD_HASH_ALGORITHM,
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PASSWORD_HASH_ITERATIONS,
    ).hex()
    return f"pbkdf2_{PASSWORD_HASH_ALGORITHM}${PASSWORD_HASH_ITERATIONS}${salt}${password_hash}"


def verify_password(password: str, password_hash: str) -> bool:
    try:
        scheme, iterations_text, salt, expected_hash = password_hash.split("$", 3)
        if not scheme.startswith("pbkdf2_"):
            return False
        algorithm = scheme.removeprefix("pbkdf2_")
        actual_hash = hashlib.pbkdf2_hmac(
            algorithm,
            password.encode("utf-8"),
            salt.encode("utf-8"),
            int(iterations_text),
        ).hex()
        return secrets.compare_digest(actual_hash, expected_hash)
    except (TypeError, ValueError):
        return False


def verify_credentials(username: str, password: str) -> bool:
    with SessionLocal() as db:
        staff = db.query(Staff).filter(Staff.username == username).first()
    if staff is not None:
        return verify_password(password, staff.password_hash)

    return secrets.compare_digest(username, DEMO_STAFF_LOGIN) and secrets.compare_digest(
        password,
        DEMO_STAFF_PASSWORD,
    )


def create_access_token(subject: str) -> str:
    token = f"demo-{subject}-{secrets.token_urlsafe(24)}"
    _active_tokens.add(token)
    return token


def revoke_access_token(token: str) -> None:
    _active_tokens.discard(token)


def require_staff(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Требуется авторизация",
        )
    if credentials.credentials not in _active_tokens:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Недействительный токен",
        )
    return credentials.credentials
