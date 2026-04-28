from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models.user import User, UserRole
from schemas.user import UserCreate, UserOut
from firebase_admin_init import get_auth, get_firestore
from middleware.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register_user(payload: UserCreate, db: Session = Depends(get_db)):
    """Create user in SQLite after Firebase sign-up."""
    existing = db.query(User).filter(
        (User.firebase_uid == payload.firebase_uid) | (User.email == payload.email)
    ).first()
    if existing:
        return existing

    user = User(
        firebase_uid=payload.firebase_uid,
        email=payload.email,
        full_name=payload.full_name,
        role=UserRole(payload.role),
        phone=payload.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Mirror to Firestore
    try:
        fs = get_firestore()
        fs.collection("users").document(payload.firebase_uid).set({
            "uid": payload.firebase_uid,
            "role": payload.role,
            "displayName": payload.full_name,
            "email": payload.email,
            "fcmToken": None,
        })
    except Exception:
        pass  # Non-fatal: Firestore sync is best-effort

    return user

@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get currently authenticated user."""
    return current_user
