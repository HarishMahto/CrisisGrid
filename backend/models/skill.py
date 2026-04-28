from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class ProficiencyLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    expert = "expert"

class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    category = Column(String(100), nullable=True)
    description = Column(String, nullable=True)

    user_skills = relationship("UserSkill", back_populates="skill")
    tasks = relationship("Task", back_populates="required_skill_obj")

class UserSkill(Base):
    __tablename__ = "user_skills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    proficiency_level = Column(SAEnum(ProficiencyLevel), default=ProficiencyLevel.intermediate)
    years_experience = Column(Integer, default=0)
    is_verified = Column(Boolean, default=False)
    certificate_url = Column(String, nullable=True)
    verified_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime, nullable=True)

    user = relationship("User", foreign_keys=[user_id], back_populates="skills")
    skill = relationship("Skill", back_populates="user_skills")
    verifier = relationship("User", foreign_keys=[verified_by])
