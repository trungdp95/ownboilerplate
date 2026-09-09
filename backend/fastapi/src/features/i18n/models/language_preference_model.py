"""Language preference model — DB ops thuần. Mirror languagePreferenceModel.js."""

from typing import Optional


async def fetch_user_language(user_id: int, db) -> Optional[str]:
    row = await db.fetchrow(
        "SELECT language FROM user_profiles WHERE user_id = $1", user_id
    )
    return row["language"] if row else None


async def update_user_language(user_id: int, language: str, db) -> Optional[str]:
    row = await db.fetchrow(
        "UPDATE user_profiles SET language = $1 WHERE user_id = $2 RETURNING language",
        language,
        user_id,
    )
    return row["language"] if row else None
