from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.assignment import Assignment, AssignmentStatus, AssignmentType
from models.task import Task, TaskStatus
from models.user import User
from schemas.assignment import AssignmentCreate, AssignmentSelf, AssignmentRate, AssignmentOut
from middleware.auth import get_current_user
from services.notification_service import send_notification
from datetime import datetime

router = APIRouter(prefix="/assignments", tags=["Assignments"])

@router.post("", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """NGO manually assigns a volunteer to a task."""
    task = db.query(Task).filter(Task.id == payload.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.ngo_id != current_user.id and current_user.role.value != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    volunteer = db.query(User).filter(User.id == payload.volunteer_id).first()
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    assignment = Assignment(
        task_id=payload.task_id,
        volunteer_id=payload.volunteer_id,
        assigned_by=current_user.id,
        assignment_type=AssignmentType(payload.assignment_type),
    )
    db.add(assignment)
    task.status = TaskStatus.assigned
    task.assigned_volunteer_id = payload.volunteer_id
    db.commit()
    db.refresh(assignment)

    # Notify volunteer
    await send_notification(db, volunteer.id, "New Task Assigned",
        f"You have been assigned to: {task.title}", "task_assigned", task.id, volunteer.fcm_token)
    return assignment

@router.post("/self", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def self_assign(
    payload: AssignmentSelf,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Volunteer self-assigns a micro-task."""
    task = db.query(Task).filter(Task.id == payload.task_id, Task.status == "created").first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not available")
    if task.task_type.value != "micro":
        raise HTTPException(status_code=400, detail="Self-assignment only for micro tasks")
    assignment = Assignment(
        task_id=payload.task_id,
        volunteer_id=current_user.id,
        assignment_type=AssignmentType.self_assigned,
    )
    db.add(assignment)
    task.status = TaskStatus.assigned
    task.assigned_volunteer_id = current_user.id
    db.commit()
    db.refresh(assignment)
    return assignment

@router.get("", response_model=List[AssignmentOut])
async def list_assignments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role.value == "volunteer":
        return db.query(Assignment).filter(Assignment.volunteer_id == current_user.id).all()
    elif current_user.role.value == "ngo":
        task_ids = [t.id for t in db.query(Task).filter(Task.ngo_id == current_user.id).all()]
        return db.query(Assignment).filter(Assignment.task_id.in_(task_ids)).all()
    return db.query(Assignment).all()

@router.put("/{assignment_id}/accept", response_model=AssignmentOut)
async def accept_assignment(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id, Assignment.volunteer_id == current_user.id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    assignment.status = AssignmentStatus.accepted
    assignment.accepted_at = datetime.utcnow()
    task = db.query(Task).filter(Task.id == assignment.task_id).first()
    if task:
        task.status = TaskStatus.in_progress
    db.commit()
    db.refresh(assignment)
    return assignment

@router.put("/{assignment_id}/reject", response_model=AssignmentOut)
async def reject_assignment(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id, Assignment.volunteer_id == current_user.id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    assignment.status = AssignmentStatus.rejected
    db.commit()
    db.refresh(assignment)
    return assignment

@router.put("/{assignment_id}/complete", response_model=AssignmentOut)
async def complete_assignment(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    assignment.status = AssignmentStatus.completed
    assignment.completed_at = datetime.utcnow()
    db.commit()
    db.refresh(assignment)
    return assignment

@router.put("/{assignment_id}/rate", response_model=AssignmentOut)
async def rate_volunteer(
    assignment_id: int,
    payload: AssignmentRate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    task = db.query(Task).filter(Task.id == assignment.task_id).first()
    if task and task.ngo_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    assignment.volunteer_rating = payload.volunteer_rating
    assignment.ngo_feedback = payload.ngo_feedback

    # Update volunteer average rating
    volunteer = db.query(User).filter(User.id == assignment.volunteer_id).first()
    if volunteer:
        all_ratings = db.query(Assignment.volunteer_rating).filter(
            Assignment.volunteer_id == volunteer.id,
            Assignment.volunteer_rating.isnot(None)
        ).all()
        ratings = [r[0] for r in all_ratings]
        volunteer.rating = sum(ratings) / len(ratings) if ratings else 0.0
    db.commit()
    db.refresh(assignment)
    return assignment
