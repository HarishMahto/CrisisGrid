from sqlalchemy.orm import Session
from models.notification import Notification, NotificationType
from firebase_admin_init import get_messaging
from datetime import datetime

async def send_notification(
    db: Session,
    user_id: int,
    title: str,
    body: str,
    notif_type: str = "system",
    related_id: int = None,
    fcm_token: str = None
):
    """Create notification in DB and optionally send FCM push."""
    notif = Notification(
        user_id=user_id,
        title=title,
        body=body,
        type=NotificationType(notif_type) if notif_type in [e.value for e in NotificationType] else NotificationType.system,
        related_id=related_id,
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)

    # FCM push
    if fcm_token:
        try:
            messaging = get_messaging()
            message = messaging.Message(
                notification=messaging.Notification(title=title, body=body),
                token=fcm_token,
                data={"type": notif_type, "related_id": str(related_id or "")}
            )
            messaging.send(message)
            notif.sent_via_fcm = True
        except Exception as e:
            pass  # FCM failure is non-fatal

    db.commit()
    return notif
