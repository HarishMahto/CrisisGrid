import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./smart_resource.db"
    FIREBASE_SERVICE_ACCOUNT: str = "firebase-service-account.json"
    NEWS_API_KEY: str = ""
    GOOGLE_CLOUD_PROJECT: str = ""
    GEMINI_API_KEY: str = ""           # Google Gemini 1.5 Flash API key
    GOOGLE_APPLICATION_CREDENTIALS: str = ""  # Path to GCP service account JSON for Cloud Vision
    CORS_ORIGINS: list = ["http://localhost:5173", "http://localhost:3000"]
    SECRET_KEY: str = "change-this-secret-key"

    class Config:
        env_file = ".env"

settings = Settings()
