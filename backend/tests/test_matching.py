import pytest
from fastapi.testclient import TestClient
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from main import app

client = TestClient(app)

import pytest
from middleware.auth import get_current_user
from models.user import User, UserRole

@pytest.fixture(autouse=True)
def override_user():
    def _mock():
        return User(id=1, email="test@test", role=UserRole.volunteer, firebase_uid="foo", full_name="bar", is_available=True, is_verified=False, rating=0.0, total_tasks_completed=0, impact_points=0)
    app.dependency_overrides[get_current_user] = _mock
    yield
    app.dependency_overrides.clear()

def test_suggest_matching_unauthorized():
    response = client.post(
        "/matching/suggest",
        headers={"Authorization": "Bearer valid_volunteer_token"}, # only NGOs should access
        json={"task_id": 1}
    )
    assert response.status_code in [401, 403, 404]

def test_tasks_for_me():
    response = client.get(
        "/matching/tasks-for-me",
        headers={"Authorization": "Bearer valid_volunteer_token"}
    )
    assert response.status_code in [200, 404] # 404 if no user found in DB
