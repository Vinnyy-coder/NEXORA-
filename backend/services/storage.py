import json
import os
from contextlib import contextmanager
from contextvars import ContextVar
from datetime import datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import RLock
from uuid import uuid4

from . import postgres


class StorageError(RuntimeError):
    pass


def timestamp():
    return datetime.now(timezone.utc).isoformat()


class JsonStore:
    """Single-process JSON store with atomic replacement and a replayable lead journal."""

    def __init__(self, directory: Path):
        self.directory = directory
        self.lock = RLock()
        self.database = postgres.DATABASE_URL
        self.connection = ContextVar("connection", default=None)

    @contextmanager
    def transaction(self):
        if not self.database:
            with self.lock:
                yield
            return

        try:
            with postgres.connect(self.database, connect_timeout=5) as connection:
                connection.execute("SELECT pg_advisory_xact_lock(415764390)")
                connection.execute(
                    "CREATE TABLE IF NOT EXISTS nexora_documents "
                    "(namespace text, name text, data jsonb NOT NULL, PRIMARY KEY (namespace, name))"
                )
                token = self.connection.set(connection)
                try:
                    yield
                finally:
                    self.connection.reset(token)
        except postgres.DatabaseError as exc:
            raise StorageError("Database transaction failed") from exc

    def _read(self, name, default):
        if connection := self.connection.get():
            row = connection.execute(
                "SELECT data FROM nexora_documents WHERE namespace = %s AND name = %s",
                (self.directory.name, name),
            ).fetchone()
            return row[0] if row else default
        path = self.directory / name
        try:
            content = path.read_text(encoding="utf-8")
            if not content.strip():
                return default
            data = json.loads(content)
            if not isinstance(data, type(default)):
                raise ValueError("Unexpected record format")
            if isinstance(data, list) and any(not isinstance(row, dict) for row in data):
                raise ValueError("Unexpected row format")
            return data
        except FileNotFoundError:
            return default
        except (OSError, ValueError) as exc:
            raise StorageError(f"Cannot read {name}") from exc

    def _write(self, name, data):
        if connection := self.connection.get():
            connection.execute(
                "INSERT INTO nexora_documents VALUES (%s, %s, %s) "
                "ON CONFLICT (namespace, name) DO UPDATE SET data = EXCLUDED.data",
                (self.directory.name, name, postgres.Jsonb(data)),
            )
            return
        temp_path = None
        try:
            self.directory.mkdir(parents=True, exist_ok=True)
            with NamedTemporaryFile(mode="w", encoding="utf-8", dir=self.directory, delete=False) as temp:
                temp_path = Path(temp.name)
                json.dump(data, temp, ensure_ascii=False, indent=2)
                temp.flush()
                os.fsync(temp.fileno())
            os.replace(temp_path, self.directory / name)
        except OSError as exc:
            raise StorageError(f"Cannot write {name}") from exc
        finally:
            if temp_path is not None:
                try:
                    temp_path.unlink(missing_ok=True)
                except OSError:
                    pass

    def _recover(self):
        pending = self._read(".pending-lead.json", {})
        if not pending:
            return
        try:
            lead, activity = pending["lead"], pending["activity"]
            records = (
                ("leads.json", lead, lead["id"]),
                ("activities.json", activity, activity["id"]),
            )
        except (KeyError, TypeError) as exc:
            raise StorageError("Invalid lead journal") from exc
        for name, record, record_id in records:
            rows = self._read(name, [])
            if not any(row.get("id") == record_id for row in rows):
                self._write(name, [record, *rows])
        if connection := self.connection.get():
            connection.execute(
                "DELETE FROM nexora_documents WHERE namespace = %s AND name = %s",
                (self.directory.name, ".pending-lead.json"),
            )
            return
        try:
            (self.directory / ".pending-lead.json").unlink()
        except OSError as exc:
            raise StorageError("Cannot finish the lead transaction") from exc

    def create_lead(self, values):
        with self.transaction():
            self._recover()
            leads = self._read("leads.json", [])
            self._read("activities.json", [])
            previous = next((lead for lead in leads if lead.get("submission_id") == values["submission_id"]), None)
            if previous:
                return previous, False
            lead = {**values, "id": str(uuid4()), "status": "New", "created_at": timestamp()}
            activity = {"id": str(uuid4()), "lead_id": lead["id"], "kind": "lead_created",
                        "description": f"New inquiry for {lead['service']}", "created_at": lead["created_at"]}
            self._write(".pending-lead.json", {"lead": lead, "activity": activity})
            self._recover()
            return lead, True

    def record_conversation(self, conversation_id):
        with self.transaction():
            rows = self._read("conversations.json", [])
            existing = next((row for row in rows if row.get("id") == conversation_id), None)
            if existing:
                existing["turns"] += 1
                existing["updated_at"] = timestamp()
            else:
                rows.insert(0, {"id": conversation_id, "turns": 1, "updated_at": timestamp()})
            self._write("conversations.json", rows)

    def dashboard(self, query, status):
        with self.transaction():
            self._recover()
            leads = self._read("leads.json", [])
            activities = self._read("activities.json", [])
            conversations = self._read("conversations.json", [])
            matched = [lead for lead in leads if (
                (not status or lead.get("status") == status)
                and (not query or any(query in str(lead.get(field, "")).casefold()
                                     for field in ("id", "name", "email", "company", "service", "phone", "message")))
            )]
            return {"total_leads": len(leads), "recent_leads": leads[:5],
                    "total_conversations": len(conversations), "recent_activities": activities[:10],
                    "leads": matched}

    def update_status(self, lead_id, status):
        with self.transaction():
            self._recover()
            rows = self._read("leads.json", [])
            for row in rows:
                if row.get("id") == lead_id:
                    row["status"] = status
                    self._write("leads.json", rows)
                    return row
            return None
