"""Prediction d'attrition : a quel point un membre actif ressemble aux membres
devenus inactifs.

Ce n'est PAS une prevision dans le temps. La base n'a aucun historique date par
membre (seulement des compteurs cumules + join_date / last_activity_date, et
`activity_log` est vide), donc impossible de calculer des features "a une date
de coupure" et un label "apres". On entraine a la place une regression
logistique sur qui est inactif aujourd'hui, avec uniquement des features qui ne
contiennent pas le label, puis on l'applique aux membres encore actifs.
Voir docs/analytics/attrition.md.
"""
import datetime
from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from .lists import parse_list
from .scoring import INACTIVITY_THRESHOLD_DAYS, REFERENCE_DATE

# Seuils inventes (aucun document ne les fixe) : voir docs/constants.md.
RISK_BANDS = [("high", 0.66), ("medium", 0.33), ("low", 0.0)]
CV_FOLDS = 5
# StratifiedKFold exige au moins CV_FOLDS exemples dans chaque classe.
MIN_PER_CLASS = CV_FOLDS
MIN_TRAIN_MEMBERS = 10
WEAK_AUC = 0.6
TOP_FACTORS = 3
RANDOM_STATE = 42

NUMERIC_FEATURES = [
    "events_attended",
    "committee_roles",
    "n_certifications",
    "n_skills",
    "travel_grant_applications",
    "tenure_days",
]
CATEGORICAL_FEATURES = ["year", "specialty"]


@dataclass
class ModelQuality:
    n_train: int
    n_inactive: int
    cv_roc_auc: float
    cv_accuracy: float
    majority_baseline_accuracy: float


@dataclass
class Factor:
    feature: str
    contribution: float
    direction: str | None  # "above_average" / "below_average" ; None si categoriel


@dataclass
class AttritionResult:
    status: str
    reference_date: datetime.date
    risk_probability: float | None = None
    risk_level: str | None = None
    top_factors: list[Factor] = field(default_factory=list)
    model: ModelQuality | None = None
    warning: str | None = None


def is_inactive(member, ref=REFERENCE_DATE) -> bool:
    # Meme regle que /stats/overview : une date absente compte comme inactif
    # (en SQL, NULL >= cutoff est faux).
    if member.last_activity_date is None:
        return True
    return (ref - member.last_activity_date).days > INACTIVITY_THRESHOLD_DAYS


def is_eligible(member, ref=REFERENCE_DATE) -> bool:
    # Un membre arrive depuis moins de 90 jours ne PEUT pas etre inactif selon
    # la regle ci-dessus : le garder apprendrait au modele "nouveau = sur".
    if member.join_date is None or member.join_date > ref:
        return False
    return (ref - member.join_date).days >= INACTIVITY_THRESHOLD_DAYS


def build_features(members, ref=REFERENCE_DATE) -> pd.DataFrame:
    # Ne lit JAMAIS last_activity_date, engagement_score, raw_score ni
    # is_inactive : les trois derniers contiennent la penalite d'inactivite,
    # donc le label lui-meme (fuite de cible).
    rows = [
        {
            "events_attended": m.events_attended or 0,
            "committee_roles": m.committee_roles or 0,
            "n_certifications": len(parse_list(m.certifications)),
            "n_skills": len(parse_list(m.skills)),
            "travel_grant_applications": m.travel_grant_applications or 0,
            "tenure_days": (ref - m.join_date).days,
            "year": m.year or "Unknown",
            "specialty": m.specialty or "Unknown",
        }
        for m in members
    ]
    return pd.DataFrame(rows, columns=NUMERIC_FEATURES + CATEGORICAL_FEATURES)


def make_pipeline() -> Pipeline:
    preprocess = ColumnTransformer(
        [
            ("num", StandardScaler(), NUMERIC_FEATURES),
            (
                "cat",
                OneHotEncoder(
                    handle_unknown="ignore",
                    feature_name_combiner=lambda feat, cat: f"{feat}={cat}",
                ),
                CATEGORICAL_FEATURES,
            ),
        ],
        verbose_feature_names_out=False,
        sparse_threshold=0,
    )
    model = LogisticRegression(
        class_weight="balanced", max_iter=1000, random_state=RANDOM_STATE
    )
    return Pipeline([("preprocess", preprocess), ("model", model)])


def evaluate(X: pd.DataFrame, y: np.ndarray) -> ModelQuality:
    cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_STATE)
    proba = cross_val_predict(make_pipeline(), X, y, cv=cv, method="predict_proba")[:, 1]
    n_inactive = int(y.sum())
    return ModelQuality(
        n_train=len(y),
        n_inactive=n_inactive,
        cv_roc_auc=float(roc_auc_score(y, proba)),
        cv_accuracy=float(accuracy_score(y, proba >= 0.5)),
        majority_baseline_accuracy=max(n_inactive, len(y) - n_inactive) / len(y),
    )


def risk_level(probability: float) -> str:
    return next(level for level, floor in RISK_BANDS if probability >= floor)


def _top_factors(pipeline: Pipeline, x_row: pd.DataFrame) -> list[Factor]:
    preprocess = pipeline.named_steps["preprocess"]
    coefs = pipeline.named_steps["model"].coef_[0]
    values = preprocess.transform(x_row)[0]
    names = preprocess.get_feature_names_out()

    factors = []
    for name, coef, value in zip(names, coefs, values):
        contribution = float(coef * value)
        # On ne garde que ce qui pousse VERS l'inactivite : c'est la question
        # que se pose l'officier ("pourquoi ce membre est-il a risque ?").
        if contribution <= 0:
            continue
        if name in NUMERIC_FEATURES:
            direction = "above_average" if value > 0 else "below_average"
        else:
            direction = None
        factors.append(Factor(name, contribution, direction))
    factors.sort(key=lambda f: f.contribution, reverse=True)
    return factors[:TOP_FACTORS]


def predict_member(members, target, ref=REFERENCE_DATE) -> AttritionResult:
    if is_inactive(target, ref):
        return AttritionResult(status="already_inactive", reference_date=ref)
    if not is_eligible(target, ref):
        return AttritionResult(status="insufficient_history", reference_date=ref)

    eligible = [m for m in members if is_eligible(m, ref)]
    # Leave-one-out : le membre n'est jamais note par un modele qui l'a vu.
    train = [m for m in eligible if m.member_id != target.member_id]
    y_train = np.array([is_inactive(m, ref) for m in train], dtype=int)
    n_inactive = int(y_train.sum())
    if (
        len(train) < MIN_TRAIN_MEMBERS
        or n_inactive < MIN_PER_CLASS
        or len(train) - n_inactive < MIN_PER_CLASS
    ):
        return AttritionResult(status="insufficient_data", reference_date=ref)

    X_train = build_features(train, ref)
    quality = evaluate(X_train, y_train)

    pipeline = make_pipeline().fit(X_train, y_train)
    x_target = build_features([target], ref)
    probability = float(pipeline.predict_proba(x_target)[0, 1])

    # Seule l'AUC declenche l'alerte : avec class_weight="balanced", l'accuracy
    # passe presque toujours sous la baseline majoritaire (le modele echange de
    # l'accuracy contre la detection de la classe minoritaire). Elle reste
    # affichee a cote de la baseline, mais n'est pas un critere.
    warning = None
    if quality.cv_roc_auc < WEAK_AUC:
        warning = (
            "The model barely beats guessing on this data "
            f"(cross-validated AUC {quality.cv_roc_auc:.2f}, where 0.50 is chance). "
            "Treat this as a weak hint."
        )

    return AttritionResult(
        status="predicted",
        reference_date=ref,
        risk_probability=probability,
        risk_level=risk_level(probability),
        top_factors=_top_factors(pipeline, x_target),
        model=quality,
        warning=warning,
    )
