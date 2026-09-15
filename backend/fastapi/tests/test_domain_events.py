import unittest

from core.events.domain_events import emit_domain_event, on_domain_event


class DomainEventsTest(unittest.IsolatedAsyncioTestCase):
    async def test_delivers_event_to_registered_adapter(self):
        received = []

        async def receive(payload):
            received.append(payload)

        on_domain_event("test.delivered", receive)
        await emit_domain_event("test.delivered", {"id": "evt_1"})

        self.assertEqual(received, [{"id": "evt_1"}])

    async def test_isolates_failing_adapter(self):
        delivered = False

        async def fail(_payload):
            raise RuntimeError("expected adapter failure")

        async def receive(_payload):
            nonlocal delivered
            delivered = True

        on_domain_event("test.resilient", fail)
        on_domain_event("test.resilient", receive)
        await emit_domain_event("test.resilient", {})

        self.assertTrue(delivered)
