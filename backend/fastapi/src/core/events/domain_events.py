"""Small async event dispatcher wired by the application composition root."""

from collections import defaultdict
from collections.abc import Awaitable, Callable

_handlers: dict[str, list[Callable[[dict], Awaitable[None]]]] = defaultdict(list)


def on_domain_event(name: str, handler: Callable[[dict], Awaitable[None]]) -> None:
    _handlers[name].append(handler)


async def emit_domain_event(name: str, payload: dict) -> None:
    """Run adapters without allowing their failures to undo the domain action."""
    for handler in _handlers[name]:
        try:
            await handler(payload)
        except Exception as err:  # noqa: BLE001
            print(f"[events] {name} handler failed: {err}")
