from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum

class CrisisType(str, Enum):
    flood = "flood"
    earthquake = "earthquake"
    fire = "fire"
    shortage = "shortage"
    health = "health"
    other = "other"

class CrisisSeverity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"

class CrisisCreate(BaseModel):
    title: str
    description: Optional[str] = None
    crisis_type: CrisisType = CrisisType.other
    severity: CrisisSeverity = CrisisSeverity.medium
    latitude: float
    longitude: float
    radius_km: float = 5.0
    source: str = "manual"
    source_url: Optional[str] = None

class CrisisOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    crisis_type: CrisisType
    severity: CrisisSeverity
    latitude: float
    longitude: float
    radius_km: float
    source: str
    is_active: bool
    detected_at: datetime
    resolved_at: Optional[datetime]

    class Config:
        from_attributes = True

class HeatmapPoint(BaseModel):
    lat: float
    lng: float
    weight: float
