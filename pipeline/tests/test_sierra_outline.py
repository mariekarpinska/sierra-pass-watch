"""frontend/src/data/sierra-outline.json is a copy of the buffered Sierra
Nevada outline (pipeline.routes.sierra_outline), in [lat, lon] order for
Leaflet. Like the other committed exports (test_route_catalogue.py,
test_warehouse_seeds.py), this pins the copy to the code it came from, so a
reviewer never has to trust that someone re-ran the export.
"""
from __future__ import annotations

import json
from pathlib import Path

from pipeline.routes import sierra_outline

_OUTLINE = (
    Path(__file__).resolve().parents[2]
    / "frontend" / "src" / "data" / "sierra-outline.json"
)


def test_frontend_outline_matches_the_route_code() -> None:
    committed = json.loads(_OUTLINE.read_text(encoding="utf-8"))
    expected = [[round(lat, 4), round(lon, 4)] for lon, lat in sierra_outline()]
    assert committed == expected, "sierra-outline.json drifted from pipeline/routes.py"
