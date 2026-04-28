from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from models.user import User
from models.task import Task, TaskStatus
from models.assignment import Assignment
from models.resource_history import ResourceHistory
from models.prediction import Prediction
from schemas.misc import ResourceHistoryCreate, ResourceHistoryOut, PredictionOut
from middleware.auth import get_current_user
from datetime import datetime
import json

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/ngo")
async def ngo_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    my_tasks = db.query(Task).filter(Task.ngo_id == current_user.id).all()
    total = len(my_tasks)
    active = len([t for t in my_tasks if t.status.value in ["created","assigned","in_progress"]])
    completed = len([t for t in my_tasks if t.status.value == "completed"])
    emergency = len([t for t in my_tasks if t.priority.value == "emergency"])
    assigned_vols = set(t.assigned_volunteer_id for t in my_tasks if t.assigned_volunteer_id)
    return {"total_tasks": total, "active_tasks": active, "completed_tasks": completed,
            "emergency_tasks": emergency, "volunteers_engaged": len(assigned_vols)}

@router.get("/volunteer")
async def volunteer_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {
        "total_tasks_completed": current_user.total_tasks_completed,
        "rating": current_user.rating,
        "impact_points": current_user.impact_points,
        "skills_count": len(current_user.skills),
    }

@router.get("/admin")
async def admin_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role.value != "admin":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Admin only")
    total_users = db.query(User).count()
    total_tasks = db.query(Task).count()
    completed_tasks = db.query(Task).filter(Task.status == "completed").count()
    total_volunteers = db.query(User).filter(User.role == "volunteer").count()
    total_ngos = db.query(User).filter(User.role == "ngo").count()
    return {
        "total_users": total_users, "total_tasks": total_tasks,
        "completed_tasks": completed_tasks, "total_volunteers": total_volunteers,
        "total_ngos": total_ngos
    }

@router.post("/resource-history", response_model=ResourceHistoryOut, status_code=201)
async def add_resource_history(
    payload: ResourceHistoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rh = ResourceHistory(**payload.model_dump(), ngo_id=current_user.id)
    db.add(rh)
    db.commit()
    db.refresh(rh)
    return rh

@router.get("/resource-history", response_model=List[ResourceHistoryOut])
async def get_resource_history(
    region: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(ResourceHistory)
    if region:
        q = q.filter(ResourceHistory.region.ilike(f"%{region}%"))
    if resource_type:
        q = q.filter(ResourceHistory.resource_type == resource_type)
    return q.order_by(ResourceHistory.recorded_date.desc()).all()

@router.post("/predict/run")
async def run_prediction(
    resource_type: str = Query("food"),
    region: str = Query("default"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    history = db.query(ResourceHistory).filter(
        ResourceHistory.resource_type == resource_type,
        ResourceHistory.region == region
    ).order_by(ResourceHistory.recorded_date).all()
    
    if len(history) < 2:
        return {"error": "Not enough historical data (need at least 2 records)"}
    
    try:
        import sys, os
        sys.path.append(os.path.join(os.path.dirname(__file__), "../../ai"))
        from prediction_model import run_forecast
        data = [{"ds": str(h.recorded_date), "y": h.quantity} for h in history]
        forecast = run_forecast(data, periods=30)
        
        # Save predictions
        db.query(Prediction).filter(Prediction.resource_type == resource_type, Prediction.region == region).delete()
        for row in forecast:
            p = Prediction(
                resource_type=resource_type, region=region,
                forecast_date=row["ds"], predicted_value=row["yhat"],
                confidence_lower=row.get("yhat_lower"), confidence_upper=row.get("yhat_upper")
            )
            db.add(p)
        db.commit()
        return {"message": f"Forecast generated: {len(forecast)} predictions"}
    except Exception as e:
        return {"error": str(e)}

@router.get("/predict", response_model=List[PredictionOut])
async def get_predictions(
    resource_type: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Prediction)
    if resource_type:
        q = q.filter(Prediction.resource_type == resource_type)
    if region:
        q = q.filter(Prediction.region == region)
    return q.order_by(Prediction.forecast_date).all()
