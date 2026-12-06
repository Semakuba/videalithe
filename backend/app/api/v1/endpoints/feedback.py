"""Endpoint de réception des feedbacks utilisateurs."""

import json
import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/feedback", tags=["Feedback"])

FEEDBACK_DIR = Path(__file__).resolve().parent.parent.parent.parent.parent / "storage" / "feedback"
FEEDBACK_DIR.mkdir(parents=True, exist_ok=True)


class FeedbackPayload(BaseModel):
    type: str = Field(..., pattern="^(bug|feature|praise|other)$")
    message: str = Field(..., min_length=1, max_length=2000)
    sentiment: str | None = Field(None, pattern="^(positive|negative)$")
    context: dict | None = None
    user_agent: str | None = None


@router.post("", status_code=201)
async def submit_feedback(payload: FeedbackPayload) -> dict:
    feedback_id = str(uuid.uuid4())
    timestamp = datetime.now(timezone.utc).isoformat()

    record = {
        "id": feedback_id,
        "timestamp": timestamp,
        "type": payload.type,
        "message": payload.message,
        "sentiment": payload.sentiment,
        "context": payload.context,
        "user_agent": payload.user_agent,
    }

    filepath = FEEDBACK_DIR / f"{timestamp.replace(':', '-')}_{feedback_id[:8]}.json"
    try:
        filepath.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception as exc:
        logger.error(f"Erreur écriture feedback : {exc}")
        raise HTTPException(status_code=500, detail="Impossible d'enregistrer le feedback.")

    logger.info(f"Feedback reçu : {feedback_id} ({payload.type})")
    return {"id": feedback_id, "received_at": timestamp}
