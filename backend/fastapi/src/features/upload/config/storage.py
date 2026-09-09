"""Cloudinary wrapper — mirror config/storage.js.

cloudinary SDK là dependency thường; nhưng chỉ hoạt động khi
CLOUDINARY_CLOUD_NAME được set (giống nodejs ensureConfigured()).
"""

import os
import re
from typing import Optional

_configured = False


def _ensure_configured():
    global _configured
    if _configured:
        return
    if not os.environ.get("CLOUDINARY_CLOUD_NAME"):
        raise RuntimeError("CLOUDINARY_CLOUD_NAME chưa được cấu hình trong .env")
    import cloudinary

    cloudinary.config(
        cloud_name=os.environ["CLOUDINARY_CLOUD_NAME"],
        api_key=os.environ.get("CLOUDINARY_API_KEY"),
        api_secret=os.environ.get("CLOUDINARY_API_SECRET"),
    )
    _configured = True


def upload_bytes(data: bytes, folder: str = "boilerplate/uploads", public_id: Optional[str] = None) -> dict:
    _ensure_configured()
    import cloudinary.uploader
    import cloudinary.utils

    result = cloudinary.uploader.upload(
        data,
        folder=folder,
        public_id=public_id,
        resource_type="image",
        transformation=[{"quality": "auto:best", "fetch_format": "auto"}],
        overwrite=True,
    )
    thumb, _ = cloudinary.utils.cloudinary_url(
        result["public_id"],
        width=400,
        height=300,
        crop="fill",
        fetch_format="auto",
        quality="auto:best",
    )
    return {"url": result["secure_url"], "thumbnail_url": thumb, "public_id": result["public_id"]}


def delete_asset(public_id: str) -> None:
    _ensure_configured()
    import cloudinary.uploader

    cloudinary.uploader.destroy(public_id, resource_type="image")


def public_id_from_url(url: Optional[str]):
    if not url or not isinstance(url, str):
        return None
    m = re.search(r"/image/upload/v\d+/(.+?)(?:\.\w+)?$", url)
    return m.group(1) if m else None
