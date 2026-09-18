import datetime
from typing import Annotated, List, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field

from .lists import LIST_SEPARATOR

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
    # Shared officer signup code; checked in the /auth/signup route, not here,
    # so a missing/wrong code is a 403 rather than a 422 that would reveal the
    # field even exists.
    signup_code: str = ""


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


class MemberOut(BaseModel):
    """Response shape for GET /members and GET /members/{id}."""
    model_config = ConfigDict(from_attributes=True)

    member_id: int
    name: str
    join_date: datetime.date
    year: str | None
    specialty: str | None
    events_attended: int
    committee_roles: int
    certifications: List[str]
    travel_grant_applications: int
    last_activity_date: datetime.date | None
    skills: List[str]
    engagement_score: float
    is_archived: bool = False


def _no_separator(items: List[str]) -> List[str]:
    """Refuse un element qui contient le separateur de liste.

    Sans ce garde-fou, un officier qui tape "C++; Python" dans le champ
    competence creerait deux entrees sans le voir. Valider ici plutot que dans
    le routeur donne un 422 avec le nom du champ fautif, comme n'importe quelle
    autre erreur de validation.
    """
    for item in items:
        if LIST_SEPARATOR in item:
            raise ValueError(
                f"'{LIST_SEPARATOR}' separates entries and cannot appear inside one"
            )
    return items


ItemList = Annotated[List[str], AfterValidator(_no_separator)]

# Les largeurs correspondent aux colonnes de `members` (voir models.py) : un
# nom de 200 caracteres serait sinon tronque ou rejete par Postgres, avec une
# erreur 500 au lieu d'un 422 lisible.
MemberName = Annotated[str, Field(min_length=1, max_length=100)]
MemberYear = Annotated[str, Field(max_length=20)]
MemberSpecialty = Annotated[str, Field(max_length=50)]


class MemberCreate(BaseModel):
    """Corps de POST /members. `member_id` n'est jamais accepte : il vient de
    la sequence Postgres (voir app/migrations.py)."""
    name: MemberName
    join_date: datetime.date
    year: MemberYear | None = None
    specialty: MemberSpecialty | None = None
    events_attended: int = Field(0, ge=0)
    committee_roles: int = Field(0, ge=0)
    travel_grant_applications: int = Field(0, ge=0)
    last_activity_date: datetime.date | None = None
    certifications: ItemList = []
    skills: ItemList = []


class MemberUpdate(BaseModel):
    """Corps de PATCH /members/{id}. Tout est optionnel : le routeur applique
    `model_dump(exclude_unset=True)`, donc un champ absent n'est pas touche —
    ce qui n'est pas la meme chose qu'un champ envoye a null, qui l'efface."""
    name: MemberName | None = None
    join_date: datetime.date | None = None
    year: MemberYear | None = None
    specialty: MemberSpecialty | None = None
    events_attended: int | None = Field(None, ge=0)
    committee_roles: int | None = Field(None, ge=0)
    travel_grant_applications: int | None = Field(None, ge=0)
    last_activity_date: datetime.date | None = None
    certifications: ItemList | None = None
    skills: ItemList | None = None


class MemberListItemsIn(BaseModel):
    """Corps des ajouts de competences / certifications."""
    items: ItemList = Field(min_length=1)


# Les trois valeurs que `ActivityLogEntry.activity_type` a toujours documentees
# en commentaire sans jamais les valider. Le Literal les rend obligatoires.
ActivityType = Literal["event", "certification", "grant_application"]


class ActivityCreate(BaseModel):
    activity_type: ActivityType
    name: str = Field(min_length=1, max_length=200)
    date: datetime.date
    status: str | None = Field(None, max_length=20)


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    activity_type: str
    name: str
    date: datetime.date
    status: str | None = None


class PasswordChange(BaseModel):
    # Pas de bornes sur l'actuel : il doit accepter ce qui a ete defini avant,
    # et se contenter d'echouer — meme raisonnement que UserLogin.
    current_password: str
    new_password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)


class ScoreBreakdown(BaseModel):
    events_points: float
    committee_points: float
    certification_points: float
    travel_grant_points: float
    seniority_points: float
    inactivity_penalty: float
    raw_total: float
    final_score: float


class MemberScoreOut(BaseModel):
    member_id: int
    score: float
    breakdown: ScoreBreakdown

class AttritionFactor(BaseModel):
    feature: str
    contribution: float
    direction: Literal["above_average", "below_average"] | None


class AttritionModelQuality(BaseModel):
    n_train: int
    n_inactive: int
    cv_roc_auc: float
    cv_accuracy: float
    majority_baseline_accuracy: float


class MemberAttritionOut(BaseModel):
    member_id: int
    status: Literal["predicted", "already_inactive", "insufficient_history", "insufficient_data"]
    risk_probability: float | None
    risk_level: Literal["low", "medium", "high"] | None
    top_factors: list[AttritionFactor]
    model: AttritionModelQuality | None
    reference_date: datetime.date
    warning: str | None
