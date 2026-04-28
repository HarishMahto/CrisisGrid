from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from models.user import User
from models.skill import UserSkill, Skill
from schemas.user import UserOut, UserUpdate, UserLocationUpdate, UserAvailabilityUpdate, UserSkillAdd, UserStatsOut
from schemas.misc import SkillOut
from middleware.auth import get_current_user
from firebase_admin_init import get_firestore
from datetime import datetime

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=UserOut)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserOut)
async def update_my_profile(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(current_user, field, value)
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    return current_user

@router.put("/me/location", response_model=UserOut)
async def update_location(
    payload: UserLocationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    current_user.latitude = payload.latitude
    current_user.longitude = payload.longitude
    if payload.city:
        current_user.city = payload.city
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    # Mirror to Firestore
    try:
        fs = get_firestore()
        fs.collection("volunteerLocations").document(current_user.firebase_uid).set({
            "uid": current_user.firebase_uid,
            "lat": payload.latitude,
            "lng": payload.longitude,
            "isAvailable": current_user.is_available,
            "updatedAt": datetime.utcnow().isoformat()
        })
    except Exception:
        pass
    return current_user

@router.put("/me/availability", response_model=UserOut)
async def update_availability(
    payload: UserAvailabilityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    current_user.is_available = payload.is_available
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/me/stats", response_model=UserStatsOut)
async def get_my_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from models.assignment import Assignment, AssignmentStatus
    completed = db.query(Assignment).filter(
        Assignment.volunteer_id == current_user.id,
        Assignment.status == AssignmentStatus.completed
    ).count()
    skills_count = db.query(UserSkill).filter(UserSkill.user_id == current_user.id).count()
    return UserStatsOut(
        total_tasks_completed=current_user.total_tasks_completed,
        rating=current_user.rating,
        impact_points=current_user.impact_points,
        skills_count=skills_count,
        assignments_completed=completed
    )

@router.post("/me/skills", status_code=status.HTTP_201_CREATED)
async def add_skill(
    payload: UserSkillAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(UserSkill).filter(
        UserSkill.user_id == current_user.id,
        UserSkill.skill_id == payload.skill_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Skill already added")
    skill = db.query(Skill).filter(Skill.id == payload.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    us = UserSkill(
        user_id=current_user.id,
        skill_id=payload.skill_id,
        proficiency_level=payload.proficiency_level,
        years_experience=payload.years_experience
    )
    db.add(us)
    db.commit()
    return {"message": "Skill added successfully"}

@router.delete("/me/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    us = db.query(UserSkill).filter(
        UserSkill.user_id == current_user.id,
        UserSkill.skill_id == skill_id
    ).first()
    if not us:
        raise HTTPException(status_code=404, detail="Skill not found")
    db.delete(us)
    db.commit()

@router.post("/me/skills/{skill_id}/certificate")
async def add_certificate(
    skill_id: int,
    certificate_url: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    us = db.query(UserSkill).filter(
        UserSkill.user_id == current_user.id,
        UserSkill.skill_id == skill_id
    ).first()
    if not us:
        raise HTTPException(status_code=404, detail="Skill not found")
    us.certificate_url = certificate_url
    db.commit()
    return {"message": "Certificate added"}

@router.get("/leaderboard")
async def get_leaderboard(
    limit: int = Query(10),
    db: Session = Depends(get_db)
):
    volunteers = db.query(User).filter(
        User.role == "volunteer"
    ).order_by(User.impact_points.desc()).limit(limit).all()
    return [{"id": v.id, "full_name": v.full_name, "impact_points": v.impact_points, 
             "total_tasks_completed": v.total_tasks_completed, "rating": v.rating} for v in volunteers]
