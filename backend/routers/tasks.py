from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from models.task import Task, TaskStatus, TaskType
from models.user import User
from schemas.task import TaskCreate, TaskUpdate, TaskStatusUpdate, TaskOut
from middleware.auth import get_current_user
from firebase_admin_init import get_firestore
from datetime import datetime

router = APIRouter(prefix="/tasks", tags=["Tasks"])

@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.value not in ["ngo", "admin"]:
        raise HTTPException(status_code=403, detail="Only NGOs can create tasks")
    task = Task(ngo_id=current_user.id, **payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    # Mirror to Firestore
    try:
        fs = get_firestore()
        fs.collection("taskUpdates").document(str(task.id)).set({
            "taskId": task.id, "status": task.status.value, "updatedAt": datetime.utcnow().isoformat()
        })
    except Exception:
        pass
    return task

@router.get("", response_model=List[TaskOut])
async def list_tasks(
    status: Optional[str] = Query(None),
    task_type: Optional[str] = Query(None),
    skill_id: Optional[int] = Query(None),
    ngo_id: Optional[int] = Query(None),
    assigned_to_me: Optional[bool] = Query(False),
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
    radius_km: Optional[float] = Query(50),
    limit: int = Query(50),
    offset: int = Query(0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Task)
    if status:
        q = q.filter(Task.status == status)
    if task_type:
        q = q.filter(Task.task_type == task_type)
    if skill_id:
        q = q.filter(Task.required_skill_id == skill_id)
    if ngo_id:
        q = q.filter(Task.ngo_id == ngo_id)
    if assigned_to_me:
        q = q.filter(Task.assigned_volunteer_id == current_user.id)
    return q.order_by(Task.created_at.desc()).offset(offset).limit(limit).all()

@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.ngo_id != current_user.id and current_user.role.value != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(task, field, value)
    task.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)
    return task

@router.put("/{task_id}/status", response_model=TaskOut)
async def update_task_status(
    task_id: int,
    payload: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if payload.status.value == "completed":
        task.completed_at = datetime.utcnow()
        if task.assigned_volunteer_id:
            volunteer = db.query(User).filter(User.id == task.assigned_volunteer_id).first()
            if volunteer:
                volunteer.total_tasks_completed += 1
                volunteer.impact_points += task.impact_points
    task.status = payload.status
    task.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)
    # Mirror to Firestore
    try:
        fs = get_firestore()
        fs.collection("taskUpdates").document(str(task.id)).set({
            "taskId": task.id, "status": task.status.value, "updatedAt": datetime.utcnow().isoformat()
        })
    except Exception:
        pass
    return task

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.ngo_id != current_user.id and current_user.role.value != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(task)
    db.commit()
