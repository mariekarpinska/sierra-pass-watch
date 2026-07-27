# 0013. Full-drive coverage: polylines span the driven road

2026-07-25

## Context

Crash and weather coverage stopped at the anchor-town stretches. A route's
polyline is built through its catalogue towns in order (ADR-0007), so it
starts at the first town and ends at the last, and everything the pipeline
places by mile position along it (crash mile bins, driven ranges, anchor
labels) can only land between those two towns. A journey that uses a road
outside that stretch showed no history there.

Arnold to Wawona made it concrete: a 119-mile drive with crash coverage on
about 37 miles. SR-4's line started at Arnold and ran east toward Ebbetts
Pass, while the drive leaves Arnold heading west, so SR-4 covered one mile.
SR-41's line ended at Wawona coming from Oakhurst, while the drive arrives
from the north. And SR-49, which carries the drive for ~25 miles between SR-4
and SR-120, was not listed as a travelled road at all: the connector filter in
`build_journeys.py` only considered roads with a journey stop within 2.5
miles, and no stop on this journey sits near SR-49.

## Decision

Keep mile position along the route as the one spatial coordinate (ADR-0007)
and make each polyline span what journeys actually drive:

- **Extend the anchor towns** in `pipeline/routes.py` so each affected
  polyline covers its driven length: SR-4 west to Angels Camp, SR-120 west
  to Chinese Camp, SR-41 north to Yosemite Valley, and SR-49 pinned through
  Placerville, Jackson and Angels Camp so its line and weather waypoints
  follow the foothill highway it actually is.
- **Detect connectors by drive proximity, not stop proximity.** The
  candidate filter in `travelled_roads` now asks whether the drive line
  passes near a road's polyline, instead of whether a journey stop does;
  the 5-mile floor still decides what counts as travelled.
- **Add `python -m pipeline.backfill remeasure`**, which re-projects every
  stored crash, incident and alert onto the current polylines.

## Alternatives considered

- **Attach crashes and weather to the drive lines themselves** (per-journey
  coverage instead of per-road). This dissolves the gap by construction, but
  it breaks the warehouse grain: the crash marts key on route and mile bin,
  one row per crash, journey-agnostic. Attaching per journey duplicates
  each crash into every journey that passes it (1,326 journeys).
- **Extend polylines to each road's full legal extent** (for example SR-49
  end to end, SR-4 to the Central Valley). More coverage than any journey
  uses, more geometry to maintain, and crashes on stretches no journey
  drives would join bins nobody can see. Towns are added where journeys
  drive.

## Consequences

- Extending the roads shifted their mile numbering: Arnold now sits at SR-4
  mile 20.2 (it was mile 0), Groveland at SR-120 mile 14.3 (was 0). Stored
  rows keep the mile position they were saved with, so after any polyline
  rebuild those numbers are wrong until `backfill remeasure` recomputes
  them.
- Three new catalogue towns (Angels Camp, Chinese Camp, Yosemite Valley)
  appear in the journey picker and as weather waypoints, and the new
  (route, town) pairs need their weather history backfilled once.
- The journey build grew from 49 towns / 1,176 pairs to 52 towns / 1,326
  pairs. Still a run-rarely, build-time cost (ADR-0009).
- The connector filter is a two-stage geometric test (bounding boxes, then
  thinned-line distance) instead of a per-stop projection. It is
  deliberately wide: a false positive costs build time in `driven_bins`; a
  false negative drops a genuinely driven road.
