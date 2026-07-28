from __future__ import annotations

import pytest

from pipeline.routes import (
    RESORTS,
    ROUTE_BY_ID,
    ROUTES,
    SEGMENTS,
    TOWN_ELEVATIONS_FT,
    in_sierra,
    parse_direction,
    parse_route,
    sierra_bbox,
    town_slug,
)


def test_catalogue_covers_the_full_sierra() -> None:
    assert len(ROUTES) == 24
    assert len(SEGMENTS) == sum(len(r["towns"]) for r in ROUTES) + len(RESORTS)


def test_every_resort_hangs_off_a_catalogue_route() -> None:
    for resort in RESORTS:
        assert resort["route_id"] in ROUTE_BY_ID, resort["name"]


def test_every_resort_has_an_elevation() -> None:
    for resort in RESORTS:
        assert town_slug(resort["name"]) in TOWN_ELEVATIONS_FT, resort["name"]


def test_resort_slugs_do_not_collide_with_town_slugs() -> None:
    # unique_towns keeps the first entry per slug, so a resort whose slug
    # matched a town's would silently vanish from the picker. Keep the two
    # namespaces disjoint so that loss is a loud failure instead.
    town_slugs = {town_slug(name) for route in ROUTES for name, _, _ in route["towns"]}
    resort_slugs = [town_slug(resort["name"]) for resort in RESORTS]
    assert len(resort_slugs) == len(set(resort_slugs)), "duplicate resort slug"
    assert not town_slugs & set(resort_slugs)


def test_resorts_become_ingestion_waypoints() -> None:
    ids = {segment["segment_id"] for segment in SEGMENTS}
    assert "SR-89:palisades-tahoe" in ids
    assert "SR-158:june-mountain" in ids


def test_segment_ids_are_unique_and_contract_shaped() -> None:
    ids = [s["segment_id"] for s in SEGMENTS]
    assert len(ids) == len(set(ids))
    # Same convention the frontend contract uses: "{route}:{town-slug}".
    assert "I-80:donner-summit" in ids
    assert "US-50:south-lake-tahoe" in ids


def test_town_slug_matches_frontend_convention() -> None:
    assert town_slug("Donner Summit") == "donner-summit"
    assert town_slug("Tahoe ↔ Monitor Pass") == "tahoe-monitor-pass"


@pytest.mark.parametrize(
    ("primary_road", "lon", "expected"),
    [
        ("I-80 EASTBOUND", None, "I-80"),
        ("INTERSTATE I 80 WB", None, "I-80"),
        ("US-50 WESTBOUND AT ECHO SUMMIT", None, "US-50"),
        ("HWY 395 NB", None, "US-395"),
        ("SR-120 EASTBOUND", None, "SR-120"),
        ("STATE ROUTE 88", None, "SR-88"),
        ("SR-168", -118.5, "SR-168E"),
        ("SR-168", -119.3, "SR-168W"),
        ("SR-168", None, "SR-168W"),
        ("MAIN STREET", None, None),
        # A bare number must not match — an address, not a route. US-395 now
        # requires a prefix too (a bare "395" previously matched it wrongly).
        ("120 OAK AVE", None, None),
        ("395 PINE ST", None, None),
        ("US 395 SB", None, "US-395"),
        (None, None, None),
    ],
)
def test_parse_route(primary_road, lon, expected) -> None:
    assert parse_route(primary_road, lon) == expected


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("I-80 EASTBOUND", "EB"),
        ("US-50 WESTBOUND", "WB"),
        ("SR-89 N/B", "NB"),
        ("SR-89 SB", "SB"),
        ("SR-89", None),
        (None, None),
    ],
)
def test_parse_direction(text, expected) -> None:
    assert parse_direction(text) == expected


# Forecast waypoints may extend past the range into gateway towns; crash
# filtering (which uses the polygon) simply won't attribute crashes there.
# Ridgecrest sits in the Mojave at SR-178's desert end — the one known case.
WAYPOINTS_OUTSIDE_RANGE = {"SR-178:ridgecrest"}


def test_waypoints_sit_inside_the_range_polygon_except_known_gateways() -> None:
    outside = {
        s["segment_id"] for s in SEGMENTS if not in_sierra(s["lat"], s["lon"])
    }
    assert outside == WAYPOINTS_OUTSIDE_RANGE


def test_far_away_points_are_outside() -> None:
    assert not in_sierra(37.7749, -122.4194)  # San Francisco
    assert not in_sierra(34.0522, -118.2437)  # Los Angeles


def test_bbox_contains_all_waypoints() -> None:
    min_lon, max_lon, min_lat, max_lat = sierra_bbox()
    for segment in SEGMENTS:
        assert min_lat <= segment["lat"] <= max_lat
        assert min_lon <= segment["lon"] <= max_lon
