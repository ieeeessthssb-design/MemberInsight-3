"""Le seul endroit qui sait comment `members.skills` / `members.certifications`
sont stockes.

Les deux colonnes gardent une liste dans un simple VARCHAR, jointe par ';'
(ex. "IEEE-101; PMP"). Ce choix est acte dans
`docs/decisions/ADR-0001-delimited-list-columns.md`, option (a) : on garde le
texte delimite, mais avec UNE seule implementation du parsing au lieu des trois
copies independantes qui existaient (`routers/members.py::_to_list`,
`scoring.py::_parse_list`, `clustering.py::_split`).

Tant que la lecture seule etait la seule chose que faisait l'application, trois
copies etaient juste une redondance. Maintenant qu'un officier peut ecrire dans
ces colonnes, il faut aussi l'operation inverse (serialiser), et la lecture et
l'ecriture doivent obligatoirement s'accorder sur le separateur.
"""
from typing import Iterable

LIST_SEPARATOR = ";"


def parse_list(text: str | None) -> list[str]:
    """Convertit 'IEEE-101; PMP' en ['IEEE-101', 'PMP']; NULL ou '' -> []."""
    if not text or not text.strip():
        return []
    return [item.strip() for item in text.split(LIST_SEPARATOR) if item.strip()]


def serialize_list(items: Iterable[str] | None) -> str | None:
    """Convertit ['IEEE-101', 'PMP'] en 'IEEE-101; PMP'; liste vide -> None.

    Ignore les blancs, et deduplique sans tenir compte de la casse tout en
    gardant l'ordre d'arrivee (la premiere graphie rencontree gagne, donc
    ajouter "python" a une liste qui contient deja "Python" ne cree pas de
    doublon).

    Leve ValueError si un element contient le separateur : sinon un officier
    qui tape "C++; Python" dans le champ competence creerait deux entrees sans
    s'en rendre compte. L'appelant (la couche schemas/routeur) transforme cette
    erreur en 422.
    """
    if not items:
        return None

    result: list[str] = []
    seen: set[str] = set()
    for raw in items:
        item = (raw or "").strip()
        if not item:
            continue
        if LIST_SEPARATOR in item:
            raise ValueError(
                f"'{LIST_SEPARATOR}' is the list separator and cannot appear "
                f"inside an entry: {item!r}"
            )
        key = item.casefold()
        if key in seen:
            continue
        seen.add(key)
        result.append(item)

    return f"{LIST_SEPARATOR} ".join(result) or None


def add_items(text: str | None, new_items: Iterable[str]) -> str | None:
    """Ajoute des elements a la colonne, sans doublon. Renvoie le nouveau texte."""
    return serialize_list([*parse_list(text), *new_items])


def remove_item(text: str | None, item: str) -> str | None:
    """Retire un element (comparaison insensible a la casse)."""
    target = (item or "").strip().casefold()
    return serialize_list(
        [existing for existing in parse_list(text) if existing.casefold() != target]
    )
