import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import asyncio
from pathlib import Path
from typing import Optional

from core.exceptions import AppException
from features.auth.config import get_config


async def send_otp_email(to_email: str, otp: str, name: str):
    """Send OTP email using configured SMTP settings."""
    config = get_config()
    
    smtp_user = config.smtp_user
    smtp_password = config.smtp_password
    
    if not smtp_user or not smtp_password:
        raise AppException(
            code="SMTP_NOT_CONFIGURED",
            message="Chưa cấu hình SMTP gửi email (SMTP_USER/SMTP_PASSWORD trong config)",
            status_code=503,
        )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Mã xác nhận đặt lại mật khẩu"
    msg["From"]    = f"{config.email_from_name} <{smtp_user}>"
    msg["To"]      = to_email

    html = _get_otp_html_template(otp, name, config)

    msg.attach(MIMEText(html, "html"))

    loop = asyncio.get_event_loop()
    await loop.run_in_executor(
        None, 
        _smtp_send, 
        smtp_user, 
        smtp_password, 
        to_email, 
        msg,
        config.smtp_host,
        config.smtp_port
    )


def _get_otp_html_template(otp: str, name: str, config) -> str:
    """Get OTP HTML template - either custom or default."""
    if config.email_template_path:
        return _load_custom_template(otp, name, config.email_template_path)
    
    # Default template
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;
                background:#0D0F18;border-radius:12px;border:1px solid #2A2D3A">
      <h2 style="color:#E2E4ED;margin:0 0 8px">Đặt lại mật khẩu</h2>
      <p style="color:#8B8FA8;margin:0 0 24px">Xin chào <b style="color:#C5C8D8">{name}</b>,</p>
      <p style="color:#8B8FA8;margin:0 0 16px">Mã OTP của bạn là:</p>
      <div style="background:#141620;border-radius:8px;padding:20px;text-align:center;
                  font-size:36px;font-weight:700;letter-spacing:12px;color:#378ADD">
        {otp}
      </div>
      <p style="color:#6B6F85;font-size:12px;margin:16px 0 0">
        Mã có hiệu lực trong <b>{config.otp_expire_minutes} phút</b>. Không chia sẻ mã này với bất kỳ ai.
      </p>
    </div>
    """


def _load_custom_template(otp: str, name: str, template_path: str) -> str:
    """Load custom HTML template from file."""
    try:
        template_file = Path(template_path)
        if not template_file.exists():
            raise FileNotFoundError(f"Template file not found: {template_path}")
        
        html = template_file.read_text(encoding='utf-8')
        # Replace placeholders
        html = html.replace('{{otp}}', otp)
        html = html.replace('{{name}}', name)
        return html
    except Exception as e:
        # Fallback to default template if custom fails
        return _get_otp_html_template(otp, name, get_config())


def _smtp_send(user: str, password: str, to: str, msg, host: str, port: int):
    """Send email via SMTP."""
    with smtplib.SMTP_SSL(host, port) as server:
        server.login(user, password)
        server.sendmail(user, to, msg.as_string())
