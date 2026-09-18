from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session
from .. import attrition, lists, models, schemas
from ..database import get_db
from ..lists import parse_list as _to_list
from ..scoring import compute_engagement_score
from ..security import require_officer

router = APIRouter(prefix="/members", tags=["members"])


def _get_member_or_404(db: Session, member_id: int) -> models.Member:
    """Charge un membre par son id, archive ou non.

    Les routes d'ecriture doivent pouvoir atteindre un membre archive (c'est
    tout l'interet de POST /restore) ; ce sont les routes de lecture qui
    ajoutent `NOT_ARCHIVED` par-dessus.
    """
    member = db.query(models.Member).filter(
        models.Member.member_id == member_id
    ).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


def _get_visible_member_or_404(db: Session, member_id: int) -> models.Member:
    """Comme ci-dessus, mais un membre archive est traite comme inexistant."""
    member = _get_member_or_404(db, member_id)
    if member.is_archived:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


def _sync_counts(member: models.Member) -> None:
    """Realigne les colonnes compteur sur le texte qu'elles resument.

    `cert_count` et `skills_count` sont ecrites une seule fois au seed et lues
    par aucun endpoint (MemberOut derive la longueur des listes elles-memes).
    Les tenir a jour ici coute une ligne et evite qu'elles derivent un peu plus
    a chaque ecriture — voir docs/data-model.md.
    """
    member.cert_count = len(_to_list(member.certifications))
    member.skills_count = len(_to_list(member.skills))


def _sync_score(member: models.Member) -> None:
    """Recalcule et persiste `engagement_score`/`raw_score` sur la ligne.

    Sans ca, la colonne ne reflete que la valeur seedee : `_member_to_out`
    recalculait deja le score pour l'affichage mais ne l'ecrivait jamais en
    base, donc tout code qui lit `member.engagement_score` directement (les
    rapports) voyait NULL pour un membre cree ou modifie apres le seed.
    """
    result = compute_engagement_score(
        events_attended=member.events_attended,
        committee_roles=member.committee_roles,
        certifications=member.certifications,
        travel_grant_applications=member.travel_grant_applications,
        join_date=member.join_date,
        last_activity_date=member.last_activity_date,
    )
    member.engagement_score = result.final_score
    member.raw_score = result.raw_total


def _member_to_out(member: models.Member) -> schemas.MemberOut:
    """Le stockage garde certifications/skills en texte separe par ';'.
    On les convertit en listes AVANT la validation, sinon Pydantic rejette
    une str la ou MemberOut attend List[str]."""
    data = {col.name: getattr(member, col.name)
            for col in models.Member.__table__.columns}
    data["certifications"] = _to_list(member.certifications)
    data["skills"] = _to_list(member.skills)

    return schemas.MemberOut.model_validate(data)


@router.get("", response_model=list[schemas.MemberOut])
def list_members(
    include_archived: bool = Query(
        False,
        description="Include soft-deleted members, so the UI can list and restore them.",
    ),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """List all members. Archived members are hidden unless asked for."""
    query = db.query(models.Member)
    if not include_archived:
        query = query.filter(models.NOT_ARCHIVED)
    return [_member_to_out(m) for m in query.all()]


@router.get("/{member_id}", response_model=schemas.MemberOut)
def get_member(member_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    member = _get_visible_member_or_404(db, member_id)
    return _member_to_out(member)


@router.get("/{member_id}/score", response_model=schemas.MemberScoreOut)
def get_member_score(member_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    member = _get_visible_member_or_404(db, member_id)

    result = compute_engagement_score(
        events_attended=member.events_attended,
        committee_roles=member.committee_roles,
        certifications=member.certifications,
        travel_grant_applications=member.travel_grant_applications,
        join_date=member.join_date,
        last_activity_date=member.last_activity_date,
    )
    return schemas.MemberScoreOut(
        member_id=member.member_id,
        score=result.final_score,
        breakdown=schemas.ScoreBreakdown(
            events_points=result.events_points,
            committee_points=result.committee_points,
            certification_points=result.certification_points,
            travel_grant_points=result.travel_grant_points,
            seniority_points=result.seniority_points,
            inactivity_penalty=result.inactivity_penalty,
            raw_total=result.raw_total,
            final_score=result.final_score,
        ),
    )


@router.get("/{member_id}/attrition-risk", response_model=schemas.MemberAttritionOut)
def get_member_attrition_risk(member_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_officer)):
    member = _get_visible_member_or_404(db, member_id)
    roster = db.query(models.Member).filter(models.NOT_ARCHIVED).all()
    result = attrition.predict_member(roster, member)

    # Arrondi ICI seulement, a la frontiere de l'API, jamais dans le modele.
    return schemas.MemberAttritionOut(
        member_id=member.member_id,
        status=result.status,
        risk_probability=None if result.risk_probability is None else round(result.risk_probability, 3),
        risk_level=result.risk_level,
        top_factors=[
            schemas.AttritionFactor(
                feature=f.feature,
                contribution=round(f.contribution, 3),
                direction=f.direction,
            )
            for f in result.top_factors
        ],
        model=None if result.model is None else schemas.AttritionModelQuality(
            n_train=result.model.n_train,
            n_inactive=result.model.n_inactive,
            cv_roc_auc=round(result.model.cv_roc_auc, 3),
            cv_accuracy=round(result.model.cv_accuracy, 3),
            majority_baseline_accuracy=round(result.model.majority_baseline_accuracy, 3),
        ),
        reference_date=result.reference_date,
        warning=result.warning,
    )


# ---------------------------------------------------------------------------
# Ecriture : gestion du roster par un officier.
# ---------------------------------------------------------------------------


@router.post("", response_model=schemas.MemberOut, status_code=status.HTTP_201_CREATED)
def create_member(
    payload: schemas.MemberCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Ajoute un membre au roster.

    `member_id` vient de la sequence Postgres, jamais du client. Cette sequence
    est recalee au demarrage parce que le seed insere des identifiants
    explicites sans la faire avancer — voir app/migrations.py.
    """
    member = models.Member(
        **payload.model_dump(exclude={"certifications", "skills"}),
        certifications=lists.serialize_list(payload.certifications),
        skills=lists.serialize_list(payload.skills),
    )
    _sync_counts(member)
    _sync_score(member)
    db.add(member)
    db.commit()
    db.refresh(member)
    return _member_to_out(member)


@router.patch("/{member_id}", response_model=schemas.MemberOut)
def update_member(
    member_id: int,
    payload: schemas.MemberUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Modifie les informations d'un membre. Seuls les champs envoyes changent."""
    member = _get_visible_member_or_404(db, member_id)

    changes = payload.model_dump(exclude_unset=True)
    for field in ("certifications", "skills"):
        if field in changes:
            changes[field] = lists.serialize_list(changes[field])
    for field, value in changes.items():
        setattr(member, field, value)

    _sync_counts(member)
    _sync_score(member)
    db.commit()
    db.refresh(member)
    return _member_to_out(member)


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Retire un membre du roster (suppression douce, reversible par /restore).

    La ligne et son historique d'activites sont conserves : un retrait par
    erreur doit pouvoir etre annule. Idempotent — rearchiver ne change rien.
    """
    member = _get_member_or_404(db, member_id)
    member.is_archived = True
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{member_id}/restore", response_model=schemas.MemberOut)
def restore_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Remet dans le roster un membre archive."""
    member = _get_member_or_404(db, member_id)
    member.is_archived = False
    db.commit()
    db.refresh(member)
    return _member_to_out(member)


def _add_to_column(
    db: Session, member_id: int, column: str, items: list[str]
) -> schemas.MemberOut:
    member = _get_visible_member_or_404(db, member_id)
    setattr(member, column, lists.add_items(getattr(member, column), items))
    _sync_counts(member)
    _sync_score(member)
    db.commit()
    db.refresh(member)
    return _member_to_out(member)


def _remove_from_column(
    db: Session, member_id: int, column: str, item: str
) -> schemas.MemberOut:
    member = _get_visible_member_or_404(db, member_id)
    setattr(member, column, lists.remove_item(getattr(member, column), item))
    _sync_counts(member)
    _sync_score(member)
    db.commit()
    db.refresh(member)
    return _member_to_out(member)


@router.post("/{member_id}/skills", response_model=schemas.MemberOut)
def add_member_skills(
    member_id: int,
    payload: schemas.MemberListItemsIn,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Ajoute des competences. Un doublon (meme a la casse pres) est ignore."""
    return _add_to_column(db, member_id, "skills", payload.items)


@router.delete("/{member_id}/skills/{skill}", response_model=schemas.MemberOut)
def remove_member_skill(
    member_id: int,
    skill: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    return _remove_from_column(db, member_id, "skills", skill)


@router.post("/{member_id}/certifications", response_model=schemas.MemberOut)
def add_member_certifications(
    member_id: int,
    payload: schemas.MemberListItemsIn,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Ajoute des certifications. Elles comptent dans le score d'engagement."""
    return _add_to_column(db, member_id, "certifications", payload.items)


@router.delete("/{member_id}/certifications/{certification}", response_model=schemas.MemberOut)
def remove_member_certification(
    member_id: int,
    certification: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    return _remove_from_column(db, member_id, "certifications", certification)


# ---------------------------------------------------------------------------
# Activites : premieres routes a lire et ecrire `activity_log`.
# ---------------------------------------------------------------------------

# Ce que chaque type d'activite fait avancer sur la fiche du membre.
# "certification" n'est pas ici : elle ajoute une entree a la colonne texte
# `certifications` plutot que d'incrementer un compteur.
_ACTIVITY_COUNTERS = {
    "event": "events_attended",
    "grant_application": "travel_grant_applications",
}


@router.get("/{member_id}/activities", response_model=list[schemas.ActivityOut])
def list_member_activities(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Historique d'activites d'un membre, la plus recente en premier."""
    _get_visible_member_or_404(db, member_id)
    return (
        db.query(models.ActivityLogEntry)
        .filter(models.ActivityLogEntry.member_id == member_id)
        .order_by(models.ActivityLogEntry.date.desc(), models.ActivityLogEntry.id.desc())
        .all()
    )


@router.post(
    "/{member_id}/activities",
    response_model=schemas.ActivityOut,
    status_code=status.HTTP_201_CREATED,
)
def add_member_activity(
    member_id: int,
    payload: schemas.ActivityCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Enregistre une activite et repercute son effet sur la fiche du membre.

    C'est le premier chemin d'ecriture de `last_activity_date` dans
    l'application : jusqu'ici la colonne etait figee au seed alors que c'est
    elle qui declenche la penalite d'inactivite du score.

    On incremente le compteur, on ne le recalcule PAS depuis `activity_log`.
    Les compteurs seedes n'ont aucune ligne correspondante dans cette table :
    recompter ferait tomber a 1 un membre qui avait 11 evenements a son actif.
    """
    member = _get_visible_member_or_404(db, member_id)

    entry = models.ActivityLogEntry(member_id=member_id, **payload.model_dump())
    db.add(entry)

    counter = _ACTIVITY_COUNTERS.get(payload.activity_type)
    if counter:
        setattr(member, counter, (getattr(member, counter) or 0) + 1)
    elif payload.activity_type == "certification":
        member.certifications = lists.add_items(member.certifications, [payload.name])
        _sync_counts(member)

    # Une activite ancienne ne doit pas faire reculer la derniere date connue.
    if member.last_activity_date is None or payload.date > member.last_activity_date:
        member.last_activity_date = payload.date

    _sync_score(member)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{member_id}/activities/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member_activity(
    member_id: int,
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_officer),
):
    """Supprime une activite mal saisie et annule son effet sur le compteur.

    `last_activity_date` n'est pas recalculee : la valeur seedee ne vient pas
    d'`activity_log`, donc la reconstruire depuis cette table ecraserait une
    date legitime par celle de la derniere activite saisie a la main.
    """
    member = _get_visible_member_or_404(db, member_id)
    entry = (
        db.query(models.ActivityLogEntry)
        .filter(
            models.ActivityLogEntry.id == activity_id,
            models.ActivityLogEntry.member_id == member_id,
        )
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Activity not found")

    counter = _ACTIVITY_COUNTERS.get(entry.activity_type)
    if counter:
        # Plancher a 0 : les compteurs seedes et les lignes d'activite ne sont
        # pas issus de la meme source, donc rien ne garantit que le compteur
        # soit assez grand pour absorber chaque suppression.
        setattr(member, counter, max(0, (getattr(member, counter) or 0) - 1))
    elif entry.activity_type == "certification":
        member.certifications = lists.remove_item(member.certifications, entry.name)
        _sync_counts(member)

    _sync_score(member)
    db.delete(entry)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
