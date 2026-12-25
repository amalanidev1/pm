from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_static_root():
    response = client.get("/")

    assert response.status_code == 200
    assert "Project Management MVP" in response.text
