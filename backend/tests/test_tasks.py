import pytest
from fastapi.testclient import TestClient
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from main import app
import pytest
from middleware.auth import get_current_user
from models.user import User, UserRole

@pytest.fixture(autouse=True)
def override_user():
    def _mock():
        return User(id=1, email="test@test", role=UserRole.ngo, firebase_uid="foo", full_name="bar", is_available=True, is_verified=False, rating=0.0, total_tasks_completed=0, impact_points=0)
    app.dependency_overrides[get_current_user] = _mock
    yield
    app.dependency_overrides.clear()

client = TestClient(app)

def test_create_task_unauthorized():
    app.dependency_overrides[get_current_user] = lambda: User(id=1, email="test@test", role=UserRole.volunteer, firebase_uid="foo", full_name="bar", is_available=True, is_verified=False, rating=0.0, total_tasks_completed=0, impact_points=0)
    response = client.post(
        "/tasks",
        headers={"Authorization": "Bearer valid_volunteer_token"},
        json={
            "title": "Need supplies",
            "description": "Medical kit",
            "task_type": "physical",
            "duration_minutes": 60,
            "max_volunteers": 5,
            "latitude": 0.0,
            "longitude": 0.0
        }
    )
    # The current auth setup handles role-based dependencies
    assert response.status_code in [401, 403]

def test_get_tasks():
    response = client.get("/tasks")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
