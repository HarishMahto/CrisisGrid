from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.user import User, UserRole
from models.task import Task
from models.skill import Skill, UserSkill
from schemas.user import UserOut
from schemas.misc import SkillCreate, SkillOut
from middleware.auth import require_role, get_current_user

router = APIRouter(prefix="/admin", tags=["Admin"])

@router.get("/users", response_model=List[UserOut])
async def list_all_users(
    role: str = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    return q.all()

@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: int, role: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = UserRole(role)
    db.commit()
    return {"message": f"Role updated to {role}"}

@router.put("/users/{user_id}/deactivate")
async def deactivate_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_available = False
    db.commit()
    return {"message": "User deactivated"}

@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()

@router.put("/skills/{user_skill_id}/verify")
async def verify_skill(
    user_skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    from datetime import datetime
    us = db.query(UserSkill).filter(UserSkill.id == user_skill_id).first()
    if not us:
        raise HTTPException(status_code=404, detail="UserSkill not found")
    us.is_verified = True
    us.verified_by = current_user.id
    us.verified_at = datetime.utcnow()
    db.commit()
    return {"message": "Skill verified"}

@router.get("/tasks")
async def all_tasks(db: Session = Depends(get_db), current_user: User = Depends(require_role("admin"))):
    return db.query(Task).order_by(Task.created_at.desc()).all()

# Skills registry
skills_router = APIRouter(prefix="/skills", tags=["Skills"])

@skills_router.get("", response_model=List[SkillOut])
async def list_skills(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Skill).all()

@skills_router.post("", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
async def create_skill(
    payload: SkillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    existing = db.query(Skill).filter(Skill.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Skill already exists")
    skill = Skill(**payload.model_dump())
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill

@skills_router.put("/{skill_id}", response_model=SkillOut)
async def update_skill(
    skill_id: int, payload: SkillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(skill, k, v)
    db.commit()
    db.refresh(skill)
    return skill

@skills_router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    db.delete(skill)
    db.commit()
