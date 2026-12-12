"""Tiny additive migration: `create_all` makes new tables but never alters existing
ones, so columns added to `forms` after a database was first created are added here."""
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

# table -> {column: DDL type}
_ADDED_COLUMNS: dict[str, dict[str, str]] = {
    "forms": {
        "ref": "VARCHAR(40)",
        "workspace_id": "VARCHAR(40) REFERENCES workspaces(id) ON DELETE CASCADE",
        "content": "JSON",
        "views": "INTEGER NOT NULL DEFAULT 0",
    },
    "questions": {"field_id": "VARCHAR(40) NOT NULL DEFAULT ''", "page_id": "VARCHAR(40) NOT NULL DEFAULT ''"},
    "question_options": {"key": "VARCHAR(40) NOT NULL DEFAULT ''"},
}
_INDEXES = [
    ("ix_forms_ref", "forms", "ref", True),
    ("ix_forms_workspace_id", "forms", "workspace_id", False),
]


def run(engine: Engine) -> None:
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, cols in _ADDED_COLUMNS.items():
            if not insp.has_table(table):
                continue
            have = {c["name"] for c in insp.get_columns(table)}
            for name, ddl in cols.items():
                if name not in have:
                    conn.execute(text(f'ALTER TABLE {table} ADD COLUMN {name} {ddl}'))
        existing = {i["name"] for t in {x[1] for x in _INDEXES} if insp.has_table(t) for i in insp.get_indexes(t)}
        for name, table, col, unique in _INDEXES:
            if insp.has_table(table) and name not in existing:
                conn.execute(text(f'CREATE {"UNIQUE " if unique else ""}INDEX IF NOT EXISTS {name} ON {table} ({col})'))
