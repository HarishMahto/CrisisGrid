from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.task import Task
from models.user import User
from models.skill import UserSkill
from schemas.misc import MatchSuggestionRequest, MatchResult
from middleware.auth import get_current_user
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), "../../ai"))

router = APIRouter(prefix="/matching", tags=["AI Matching"])

@router.post("/suggest", response_model=List[MatchResult])
async def suggest_volunteers(
    payload: MatchSuggestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == payload.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Get available volunteers with required skill
    query = db.query(User).filter(User.role == "volunteer", User.is_available == True)
    if task.required_skill_id:
        user_ids_with_skill = [us.user_id for us in db.query(UserSkill).filter(
            UserSkill.skill_id == task.required_skill_id
        ).all()]
        query = query.filter(User.id.in_(user_ids_with_skill))
    volunteers = query.all()

    # Call AI matching engine
    try:
        from matching_engine import rank_volunteers
        import os
        from config import settings
        # Provide Gemini key to AI subprocess environment
        if settings.GEMINI_API_KEY:
            os.environ["GEMINI_API_KEY"] = settings.GEMINI_API_KEY
        # Fetch skill name for richer Gemini explanations
        skill_name = None
        if task.required_skill_id:
            from models.skill import Skill
            skill = db.query(Skill).filter(Skill.id == task.required_skill_id).first()
            skill_name = skill.name if skill else None
        task_dict = {
            "required_skill_id": task.required_skill_id,
            "latitude":          task.latitude,
            "longitude":         task.longitude,
            "title":             task.title,
            "skill_name":        skill_name,
        }
        vol_dicts = [{
            "id":        v.id,
            "full_name": v.full_name,
            "skill_ids": [us.skill_id for us in v.skills],
            "latitude":  v.latitude,
            "longitude": v.longitude,
            "rating":    v.rating,
        } for v in volunteers]
        ranked = rank_volunteers(task_dict, vol_dicts)
    except ImportError:
        # Fallback: simple ranking by rating
        ranked = [{"volunteer_id": v.id, "full_name": v.full_name,
                   "skill_score": 1.0, "distance_km": None, "rating": v.rating,
                   "total_score": v.rating} for v in volunteers[:10]]

    return ranked[:10]

@router.get("/tasks-for-me", response_model=List[dict])
async def suggest_tasks_for_volunteer(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Suggest best-matching open tasks for the current volunteer."""
    my_skill_ids = [us.skill_id for us in db.query(UserSkill).filter(UserSkill.user_id == current_user.id).all()]
    q = db.query(Task).filter(Task.status == "created")
    if my_skill_ids:
        # Prefer skill-matched tasks, but also include tasks with no required skill
        from sqlalchemy import or_
        q = q.filter(or_(Task.required_skill_id.in_(my_skill_ids), Task.required_skill_id.is_(None)))
    tasks = q.order_by(Task.priority.desc()).limit(20).all()
    return [{"id": t.id, "title": t.title, "priority": t.priority.value,
             "task_type": t.task_type.value, "location_name": t.location_name} for t in tasks]
