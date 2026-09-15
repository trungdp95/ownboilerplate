from core.events.domain_events import on_domain_event
from features.notifications.services.notification_service import create_notification


def register_notification_event_handlers() -> None:
    async def create(event: dict) -> None:
        await create_notification(
            event["user_id"], event["actor_id"], event["type"], event["reference_id"],
            event["content"], event["db"], skip_push=event.get("skip_push", False),
        )

    on_domain_event("notification.requested", create)
