"""Migrations idempotentes jouees au demarrage du backend.

Ce projet n'utilise pas Alembic. Le schema vient de deux endroits :
`db/init/01_schema.sql`, que Postgres ne joue QUE sur un volume vide, et
`Base.metadata.create_all()`, qui cree les tables manquantes mais ne modifie
JAMAIS une table existante. Resultat : ajouter une colonne a `members` sur une
base deja seedee ne se fait par aucun des deux chemins.

Ce module comble ce trou avec une courte liste d'instructions DDL ecrites pour
etre rejouables a chaque demarrage sans rien casser. C'est le meme esprit que
`create_all()` + `seed_members()` dans `main.py` : du travail idempotent fait a
l'import, plutot qu'un outil de migration complet pour deux instructions.

Ajouter une migration = ajouter une instruction ci-dessous, ecrite de facon
idempotente (`IF NOT EXISTS`, ou une operation naturellement rejouable).
"""
from sqlalchemy import text

MIGRATIONS: list[tuple[str, str]] = [
    (
        "members.is_archived",
        # Suppression douce des membres — voir models.Member.is_archived.
        "ALTER TABLE members "
        "ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE",
    ),
]

# `seed.py` insere ses lignes avec un member_id EXPLICITE et ne resynchronise
# pas la sequence derriere lui (contrairement a `scripts/load_members.py`). Sur
# une base seedee normalement, la sequence est donc restee a 1, et le tout
# premier POST /members echouerait sur une violation de cle primaire.
#
# Doit tourner APRES seed_members(), pas avec les DDL ci-dessus : sur une base
# vide, recaler la sequence avant le seed ne servirait a rien puisque le seed
# reinsere ensuite ses propres identifiants par-dessus.
_SYNC_MEMBER_ID_SEQUENCE = (
    "SELECT setval(pg_get_serial_sequence('members', 'member_id'), "
    "COALESCE((SELECT MAX(member_id) FROM members), 1))"
)


def _execute(label: str, statement: str, engine) -> None:
    """Joue une instruction dans sa propre transaction.

    Un echec est signale sans empecher le demarrage : le backend doit pouvoir
    servir les routes de lecture meme si une DDL a ete refusee (droits
    insuffisants sur un Postgres gere, par exemple).
    """
    try:
        with engine.begin() as connection:
            connection.execute(text(statement))
    except Exception as error:  # noqa: BLE001 - on veut rapporter, pas planter
        print(f"[migrations] {label} failed: {error}")


def run_startup_migrations(engine) -> None:
    """Aligne le schema d'une base existante sur les modeles. A jouer avant le seed."""
    for label, statement in MIGRATIONS:
        _execute(label, statement, engine)


def sync_member_id_sequence(engine) -> None:
    """Recale la sequence de member_id. A jouer APRES le seed, a chaque demarrage."""
    _execute("members.member_id sequence", _SYNC_MEMBER_ID_SEQUENCE, engine)


def backfill_engagement_scores(session_factory) -> None:
    """Calcule `engagement_score`/`raw_score` pour les membres qui n'en ont pas.

    Avant la persistence du score a l'ecriture (voir routers/members.py), tout
    membre cree ou modifie via l'API gardait ces deux colonnes a NULL pour
    toujours. Ce backfill rattrape les lignes existantes ; a chaque redemarrage
    suivant, le filtre `IS NULL` en fait un no-op.
    """
    from .models import Member
    from .routers.members import _sync_score

    session = session_factory()
    try:
        members = session.query(Member).filter(Member.engagement_score.is_(None)).all()
        for member in members:
            _sync_score(member)
        if members:
            session.commit()
    except Exception as error:  # noqa: BLE001 - on veut rapporter, pas planter
        session.rollback()
        print(f"[migrations] engagement_score backfill failed: {error}")
    finally:
        session.close()
