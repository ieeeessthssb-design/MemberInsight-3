from pydantic import EmailStr
class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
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