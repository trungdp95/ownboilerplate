import unittest
from datetime import datetime, timezone

from shared.helpers.pagination import decode_cursor, encode_item_cursor, parse_paging


class PaginationTest(unittest.TestCase):
    def test_clamps_offset_paging_and_matches_js_parse_int_behavior(self):
        self.assertEqual(
            parse_paging({"page": " 3items", "limit": "999"}),
            {"page": 3, "limit": 50, "offset": 100},
        )

    def test_cursor_round_trip_preserves_millisecond_utc_timestamp(self):
        cursor = encode_item_cursor({
            "id": "item_1",
            "created_at": datetime(2026, 1, 2, 3, 4, 5, 678900, tzinfo=timezone.utc),
        })
        self.assertEqual(
            decode_cursor(cursor),
            {"timestamp": "2026-01-02T03:04:05.678Z", "id": "item_1"},
        )
