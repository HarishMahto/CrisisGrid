from sqlalchemy import Column, Integer, String, Float, Date, DateTime
from database import Base
from datetime import datetime

class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    resource_type = Column(String(100), nullable=False)
    region = Column(String(255), nullable=False)
    forecast_date = Column(Date, nullable=False)
    predicted_value = Column(Float, nullable=False)
    confidence_lower = Column(Float, nullable=True)
    confidence_upper = Column(Float, nullable=True)
    generated_at = Column(DateTime, default=datetime.utcnow)
