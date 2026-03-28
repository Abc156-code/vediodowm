import uuid, os
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.core.config import settings
from app.core.security import oauth2_scheme, decode_token
from app.models.models import User, DownloadRecord
from app.schemas.schemas import ParseRequest, DownloadRequest
from app.services.downloader import parse_video_info, download_video, download_audio
from app.api.routes.auth import get_current_user

router = APIRouter(prefix="/api/video", tags=["video"])


def get_optional_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not token:
        return None
    try:
        payload = decode_token(token)
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        return user
    except Exception:
        return None


@router.post("/parse")
def parse_video(body: ParseRequest):
    """Parse video info — free for all users."""
    try:
        info = parse_video_info(body.url)
        return {"success": True, "data": info}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/download")
def request_download(
    body: DownloadRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """
    - Audio (format=audio): free for everyone
    - Video ≤720p: free for everyone
    - Video >720p: requires paid user or completed pay-per-use order
    """
    is_audio = body.format == "audio"
    is_hd = body.quality > settings.MAX_FREE_QUALITY

    if is_hd and not is_audio:
        # Must be a paid subscriber
        if not current_user or not current_user.is_premium:
            raise HTTPException(
                status_code=402,
                detail={
                    "error": "payment_required",
                    "message": f"HD video ({body.quality}p) requires a paid subscription or pay-per-use.",
                    "pricing": {
                        "monthly": f"${settings.MONTHLY_PRICE_USD}/month",
                        "per_use": f"${settings.PAID_PER_USE_PRICE_USD}/download",
                    },
                },
            )

    task_id = str(uuid.uuid4())
    output_dir = os.path.join(settings.DOWNLOAD_DIR, task_id)

    def run_download():
        record = DownloadRecord(
            user_id=current_user.id if current_user else None,
            url=body.url,
            quality=f"{body.quality}p",
            format=body.format,
            status="processing",
        )
        db.add(record)
        db.commit()

        try:
            if is_audio:
                result = download_audio(body.url, output_dir)
            else:
                result = download_video(body.url, body.quality, output_dir)

            record.status = "done"
            record.title = result["title"]
            record.platform = result["platform"]
            record.file_size_mb = result.get("size_mb")
            record.paid = True
            db.commit()
        except Exception as e:
            record.status = "failed"
            db.commit()

    background_tasks.add_task(run_download)

    return {
        "success": True,
        "task_id": task_id,
        "status": "processing",
        "message": "Download started. Poll /api/video/status/{task_id} for updates.",
    }


@router.get("/status/{task_id}")
def get_download_status(task_id: str, db: Session = Depends(get_db)):
    # In production, use Redis to track task status
    # For now, check download directory
    download_dir = os.path.join(settings.DOWNLOAD_DIR, task_id)
    if os.path.exists(download_dir):
        files = os.listdir(download_dir)
        if files:
            return {"task_id": task_id, "status": "done", "file": files[0]}
    return {"task_id": task_id, "status": "processing"}


@router.get("/file/{task_id}")
def serve_file(task_id: str):
    download_dir = os.path.join(settings.DOWNLOAD_DIR, task_id)
    if not os.path.exists(download_dir):
        raise HTTPException(status_code=404, detail="File not found or expired")
    files = os.listdir(download_dir)
    if not files:
        raise HTTPException(status_code=404, detail="File not ready")
    file_path = os.path.join(download_dir, files[0])
    return FileResponse(
        path=file_path,
        filename=files[0],
        media_type="application/octet-stream",
    )
