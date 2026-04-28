from pydantic import BaseModel
from typing import Optional, Dict
from datetime import datetime
from enum import Enum

class SurveyStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"

class SurveyCreate(BaseModel):
    title: Optional[str] = None
    image_url: str
    location: Optional[str] = None

class SurveyOut(BaseModel):
    id: int
    ngo_id: int
    title: Optional[str]
    image_url: Optional[str]
    ocr_raw_text: Optional[str]
    clusters: Optional[str]  # JSON string
    location: Optional[str]
    status: SurveyStatus
    uploaded_at: datetime
    processed_at: Optional[datetime]

    class Config:
        from_attributes = True
