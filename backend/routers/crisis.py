from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.crisis_event import CrisisEvent, CrisisType, CrisisSeverity
from models.user import User
from schemas.crisis import CrisisCreate, CrisisOut, HeatmapPoint
from middleware.auth import get_current_user
from firebase_admin_init import get_firestore
from datetime import datetime

router = APIRouter(prefix="/crisis", tags=["Crisis"])

@router.get("/events", response_model=List[CrisisOut])
async def get_crisis_events(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(CrisisEvent).filter(CrisisEvent.is_active == True).order_by(CrisisEvent.detected_at.desc()).all()

@router.post("/events", response_model=CrisisOut, status_code=status.HTTP_201_CREATED)
async def report_crisis(
    payload: CrisisCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    event = CrisisEvent(**payload.model_dump(), created_by=current_user.id)
    db.add(event)
    db.commit()
    db.refresh(event)
    # Mirror to Firestore
    try:
        fs = get_firestore()
        fs.collection("crisisEvents").document(str(event.id)).set({
            "id": event.id, "type": event.crisis_type.value, "severity": event.severity.value,
            "lat": event.latitude, "lng": event.longitude, "title": event.title, "isActive": True
        })
    except Exception:
        pass
    return event

@router.put("/events/{event_id}/resolve", response_model=CrisisOut)
async def resolve_crisis(event_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    event = db.query(CrisisEvent).filter(CrisisEvent.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Crisis event not found")
    event.is_active = False
    event.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(event)
    try:
        fs = get_firestore()
        fs.collection("crisisEvents").document(str(event.id)).update({"isActive": False})
    except Exception:
        pass
    return event

@router.get("/heatmap", response_model=List[HeatmapPoint])
async def get_heatmap(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    severity_weights = {"low": 0.25, "medium": 0.5, "high": 0.75, "critical": 1.0}
    events = db.query(CrisisEvent).filter(CrisisEvent.is_active == True).all()
    return [HeatmapPoint(lat=e.latitude, lng=e.longitude, weight=severity_weights.get(e.severity.value, 0.5)) for e in events]

@router.post("/detect")
async def detect_from_news(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Trigger AI NLP on news feed to auto-detect crises."""
    try:
        import sys, os
        sys.path.append(os.path.join(os.path.dirname(__file__), "../../ai"))
        from crisis_nlp import detect_crises_from_news
        from config import settings
        results = detect_crises_from_news(api_key=getattr(settings, 'NEWS_API_KEY', None))
        created = []
        for r in results:
            if r.get("confidence", 0) > 0.6:
                event = CrisisEvent(
                    title=r["title"],
                    description=r.get("description", ""),
                    crisis_type=CrisisType(r.get("crisis_type", "other")),
                    severity=CrisisSeverity(r.get("severity", "medium")),
                    latitude=r.get("latitude", 0),
                    longitude=r.get("longitude", 0),
                    source="news_api",
                    source_url=r.get("url", "")
                )
                db.add(event)
                created.append(r["title"])
        db.commit()
        return {"detected": len(created), "events": created}
    except Exception as e:
        return {"detected": 0, "error": str(e)}
