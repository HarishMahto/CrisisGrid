import pytest
from unittest.mock import patch
from database import Base, engine

@pytest.fixture(scope="session", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture(autouse=True)
def mock_firebase_auth():
    with patch("middleware.auth.get_auth") as mock_get_auth_middleware, \
         patch("routers.auth.get_auth") as mock_get_auth_router:
        def side_effect(token):
            if token == "valid_volunteer_token":
                return {"uid": "mock_uid_1", "email": "volunteer@test.com", "name": "Test Vol"}
            elif token == "valid_ngo_token":
                return {"uid": "mock_uid_2", "email": "ngo@test.com", "name": "Test NGO"}
            elif str(token).startswith("Bearer"):
                return {"uid": "mock_uid_3", "email": "test@test.com", "name": "Test"}
            raise Exception("Invalid token")
            
        mock_get_auth_middleware.return_value.verify_id_token.side_effect = side_effect
        mock_get_auth_router.return_value.verify_id_token.side_effect = side_effect
        yield
