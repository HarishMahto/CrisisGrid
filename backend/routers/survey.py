from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.survey import Survey, SurveyStatus
from models.user import User
from schemas.survey import SurveyCreate, SurveyOut
from middleware.auth import get_current_user
from datetime import datetime
import json, sys, os

router = APIRouter(prefix="/survey", tags=["Survey & OCR"])

@router.post("/upload", response_model=SurveyOut, status_code=status.HTTP_201_CREATED)
async def upload_survey(
    payload: SurveyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.value not in ["ngo", "admin"]:
        raise HTTPException(status_code=403, detail="Only NGOs can upload surveys")
    survey = Survey(ngo_id=current_user.id, **payload.model_dump(), status=SurveyStatus.pending)
    db.add(survey)
    db.commit()
    db.refresh(survey)
    return survey

@router.post("/analyze/{survey_id}", response_model=SurveyOut)
async def analyze_survey(survey_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    survey = db.query(Survey).filter(Survey.id == survey_id, Survey.ngo_id == current_user.id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    survey.status = SurveyStatus.processing
    db.commit()
    try:
        sys.path.append(os.path.join(os.path.dirname(__file__), "../../ai"))
        from ocr_clustering import analyze_survey_image
        result = analyze_survey_image(survey.image_url)
        survey.ocr_raw_text = result.get("raw_text", "")
        survey.clusters = json.dumps({
            "clusters":            result.get("clusters", {}),
            "top_needs":           result.get("top_needs", []),
            "urgency_level":       result.get("urgency_level", "medium"),
            "estimated_affected":  result.get("estimated_affected"),
            "key_insights":        result.get("key_insights", ""),
            "recommended_actions": result.get("recommended_actions", []),
            "source":              result.get("source", "keyword_fallback"),
        })
        survey.status = SurveyStatus.completed
        survey.processed_at = datetime.utcnow()
    except Exception as e:
        survey.status = SurveyStatus.failed
        survey.ocr_raw_text = str(e)
    db.commit()
    db.refresh(survey)
    return survey

@router.get("", response_model=List[SurveyOut])
async def list_surveys(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role.value == "admin":
        return db.query(Survey).order_by(Survey.uploaded_at.desc()).all()
    return db.query(Survey).filter(Survey.ngo_id == current_user.id).order_by(Survey.uploaded_at.desc()).all()

@router.get("/{survey_id}", response_model=SurveyOut)
async def get_survey(survey_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    return survey

@router.delete("/{survey_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_survey(survey_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    survey = db.query(Survey).filter(Survey.id == survey_id, Survey.ngo_id == current_user.id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    db.delete(survey)
    db.commit()

@router.get("/{survey_id}/export")
async def export_survey_csv(survey_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from fastapi.responses import StreamingResponse
    import csv, io
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Category", "Percentage"])
    if survey.clusters:
        clusters = json.loads(survey.clusters)
        for k, v in clusters.items():
            writer.writerow([k, v])
    output.seek(0)
    return StreamingResponse(output, media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=survey_{survey_id}.csv"})
