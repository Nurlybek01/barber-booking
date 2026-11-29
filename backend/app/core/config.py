from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]
DATABASE_URL = f"sqlite:///{BASE_DIR / 'barber_booking.db'}"
FRONTEND_URL = "http://localhost:5173"
DEMO_STAFF_LOGIN = "gulnur"
DEMO_STAFF_PASSWORD = "qwerty"
PASSWORD_HASH_ALGORITHM = "sha256"
PASSWORD_HASH_ITERATIONS = 100_000
