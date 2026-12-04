import argparse
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

parser = argparse.ArgumentParser()
parser.add_argument("--live", action="store_true", help="Send one question to the configured AI provider")
args = parser.parse_args()

with TemporaryDirectory() as directory:
    data = Path(directory)
    os.environ.update(DATA_DIR=directory, ADMIN_PASSWORD="local-smoke-only", APP_ENV="development")
    from backend.main import app
    from backend.routes.api import store
    from backend.services.storage import StorageError

    with TestClient(app) as client:
        def login():
            return client.post("/api/admin/login", json={"password": "local-smoke-only"}, headers=headers)

        headers = {"X-Nexora-Action": "1"}
        assert client.get("/").status_code == 200
        assert client.get("/assistant").status_code == 200
        assert client.get("/admin").status_code == 200
        assert client.get("/api/admin/dashboard").status_code == 401
        assert client.post("/api/admin/login", json={"password": "local-smoke-only"}).status_code == 403
        payload = {"submission_id": str(uuid4()), "name": "Fictional Lead", "email": "lead@example.com",
                   "company": "Example Company", "phone": "+91 98765 43210",
                   "service": "Workflow automation", "message": "Help with follow-up."}
        assert client.post("/api/leads", json={**payload, "email": "broken"}).status_code == 422
        first = client.post("/api/leads", json=payload)
        assert first.status_code == 201
        lead_id = first.json()["id"]
        retry = client.post("/api/leads", json=payload)
        assert retry.status_code == 200 and retry.json() == first.json()
        assert len(json.loads((data / "leads.json").read_text())) == 1
        assert json.loads((data / "activities.json").read_text())[0]["lead_id"] == lead_id
        assert login().status_code == 200
        assert client.get("/api/admin/dashboard?q=example").json()["leads"][0]["id"] == lead_id
        assert client.get(f"/api/admin/dashboard?q={lead_id}").json()["leads"][0]["id"] == lead_id
        assert client.get("/api/admin/dashboard?q=follow-up").json()["leads"][0]["id"] == lead_id
        assert client.get("/api/admin/dashboard?q=missing").json()["leads"] == []
        assert client.patch(f"/api/admin/leads/{lead_id}", json={"status": "Contacted"}, headers=headers).status_code == 200
        assert len(client.get("/api/admin/dashboard?status=Contacted").json()["leads"]) == 1
        assert client.get("/api/admin/dashboard?status=New").json()["leads"] == []

        write = store._write
        def fail_activity(name, document):
            if name == "activities.json":
                raise StorageError("Simulated mid-transaction failure")
            return write(name, document)

        second = {**payload, "submission_id": str(uuid4()), "name": "Recovery Test"}
        with patch.object(store, "_write", side_effect=fail_activity):
            assert client.post("/api/leads", json=second).status_code == 503
        assert client.post("/api/leads", json=second).status_code == 200
        assert len(json.loads((data / "activities.json").read_text())) == 2
        assert not (data / ".pending-lead.json").exists()

        chat = {"conversation_id": str(uuid4()), "message": "What is business automation?"}
        if args.live:
            result = client.post("/api/chat", json=chat)
            assert result.status_code == 200, result.status_code
            assert len(result.json()["answer"]) > 20
        else:
            with patch("backend.routes.api.reply", return_value="Test provider response"):
                assert client.post("/api/chat", json=chat).json()["answer"] == "Test provider response"
        assert client.get("/api/admin/dashboard").json()["total_conversations"] == 1
        assert client.post("/api/admin/logout", headers=headers).status_code == 200
        assert client.get("/api/admin/dashboard").status_code == 401

        (data / "leads.json").write_text("malformed")
        assert client.post("/api/leads", json=payload).status_code == 503
        assert (data / "leads.json").read_text() == "malformed"

print("Nexora smoke checks passed" + (" with a live AI response." if args.live else "."))
