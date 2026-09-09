"""Quản lý buffer file tạm trên disk — mirror phần buffer của asyncUploadService.js."""

import os
import socket

TMP_DIR = os.environ.get("TEMP_UPLOAD_DIR") or os.path.join(
    os.environ.get("TMPDIR", "/tmp"), "boilerplate-uploads"
)

INSTANCE_ID = os.environ.get("INSTANCE_ID") or socket.gethostname()


def get_tmp_dir() -> str:
    os.makedirs(TMP_DIR, exist_ok=True)
    return TMP_DIR


def buffer_path(id_: str) -> str:
    return os.path.join(TMP_DIR, f"{id_}.bin")


def save_buffer(id_: str, data: bytes) -> None:
    os.makedirs(TMP_DIR, exist_ok=True)
    with open(buffer_path(id_), "wb") as f:
        f.write(data)


def get_buffer(id_: str):
    try:
        with open(buffer_path(id_), "rb") as f:
            return f.read()
    except OSError as err:
        print(f"[upload] Failed to read buffer for id={id_}: {err}")
        return None


def delete_buffer(id_: str) -> None:
    try:
        os.unlink(buffer_path(id_))
    except OSError:
        pass
