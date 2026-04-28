import pytest
from fastapi.testclient import TestClient
import sys
import os
from unittest.mock import patch

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from main import app
from database import Base, engine, get_db
from models.user import User

client = TestClient(app)


def test_register_volunteer():
    response = client.post(
        "/auth/register",
        headers={"Authorization": "Bearer valid_volunteer_token"},
        json={
            "firebase_uid": "mock_uid_1",
            "email": "volunteer@test.com",
            "full_name": "Test Vol",
            "role": "volunteer"
        }
    )
    assert response.status_code in [200, 201]
    data = response.json()
    assert data["email"] == "volunteer@test.com"
    assert data["role"] == "volunteer"

def test_get_me():
    response = client.get(
        "/auth/me",
        headers={"Authorization": "Bearer valid_volunteer_token"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == "volunteer@test.com"

def test_invalid_token():
    response = client.get(
        "/auth/me",
        headers={"Authorization": "Bearer invalid_token"}
    )
    assert response.status_code == 401
