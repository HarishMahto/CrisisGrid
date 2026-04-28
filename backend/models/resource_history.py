from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class ResourceType(str, enum.Enum):
    food = "food"
    water = "water"
    medicine = "medicine"
    volunteers = "volunteers"
    shelter = "shelter"

class ResourceHistory(Base):
    __tablename__ = "resource_history"

    id = Column(Integer, primary_key=True, index=True)
    resource_type = Column(SAEnum(ResourceType), nullable=False)
    quantity = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    region = Column(String(255), nullable=False)
    recorded_date = Column(Date, nullable=False)
    source = Column(String(100), nullable=True)
    ngo_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    ngo = relationship("User", back_populates="resource_histories")
