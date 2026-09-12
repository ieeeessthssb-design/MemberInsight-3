from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field

MIN_PASSWORD_LENGTH = 8
# bcrypt only considers the first 72 bytes of a password and silently ignores the
# rest, so cap the input rather than let two different long passwords collide.
MAX_PASSWORD_LENGTH = 72


def _normalize_email(value: str) -> str:
    """Emails are case-insensitive in practice; store and compare one canonical form."""
    return value.strip().lower()


NormalizedEmail = Annotated[EmailStr, AfterValidator(_normalize_email)]


class UserCreate(BaseModel):
    email: NormalizedEmail
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)


class UserLogin(BaseModel):
    # No length bounds here: login must accept whatever was previously set and
    # simply fail authentication, rather than leak the current password policy.
    email: NormalizedEmail
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    role: str
    position: str | None = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
