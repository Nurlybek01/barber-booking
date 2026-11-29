import secrets

from app.core.config import DEMO_STAFF_LOGIN, DEMO_STAFF_PASSWORD


def verify_credentials(username: str, password: str) -> bool:
    return secrets.compare_digest(username, DEMO_STAFF_LOGIN) and secrets.compare_digest(
        password,
        DEMO_STAFF_PASSWORD,
    )


def create_access_token(subject: str) -> str:
    return f"demo-{subject}-{secrets.token_urlsafe(24)}"
