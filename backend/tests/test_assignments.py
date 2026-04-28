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
        # Populate required fields to bypass any pydantic validations
        return User(id=1, email="test@test", role=UserRole.volunteer, firebase_uid="foo", full_name="bar", is_available=True, is_verified=False, rating=0.0, total_tasks_completed=0, impact_points=0)
    app.dependency_overrides[get_current_user] = _mock
    yield
    app.dependency_overrides.clear()

def test_self_assign_invalid_task():
    response = client.post(
        "/assignments/self",
        headers={"Authorization": "Bearer valid_volunteer_token"},
        json={"task_id": 9999}
    )
    # Should fail if task not found
    assert response.status_code in [404, 400]

def test_get_assignments():
    response = client.get(
        "/assignments",
        headers={"Authorization": "Bearer valid_volunteer_token"}
    )
    assert response.status_code == 200
    assert isinstance(response.json(), list)
