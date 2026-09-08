"""
Refresh token model — just re-export from auth_model to avoid duplication
"""

from features.auth.models.auth_model import (
    save_refresh_token,
    find_refresh_token,
    revoke_refresh_token,
    revoke_all_user_refresh_tokens,
)

__all__ = [
    'save_refresh_token',
    'find_refresh_token',
    'revoke_refresh_token',
    'revoke_all_user_refresh_tokens',
]
