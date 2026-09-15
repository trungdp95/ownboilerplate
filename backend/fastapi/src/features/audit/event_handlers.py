from core.events.domain_events import on_domain_event
from features.audit.services.audit_service import log_event


def register_audit_event_handlers() -> None:
    async def record(event: dict) -> None:
        await log_event(event["actor_id"], event["action"], event["db"], **event["details"])

    on_domain_event("audit.recorded", record)
