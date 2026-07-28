# 0014. Ski resorts: waypoints that do not shape the road

2026-07-27

## Context

Ski traffic is the main reason people drive these passes in winter, so resorts
should be pickable destinations (issue #26). But most resort base areas sit a
mile or two off their highway: Palisades Tahoe is up a side road from SR-89,
Northstar off SR-267, Heavenly above South Lake Tahoe. Route polylines are
built by driving through each route's towns in order (ADR-0007), so adding
resorts as ordinary towns would bend each highway's line through the base
area and back.

## Decision

Resorts are a separate list in `pipeline/routes.py` (`RESORTS`): a name, a
coordinate at the base area, and the tracked highway that reaches it. They
join everything a town joins except polyline building:

- an ingestion waypoint per resort (weather history and forecasts),
- the journey picker and town directory (`build_journeys.unique_towns`),
- road membership for journey routing (`_roads_of`),

and route polylines are built from the towns list alone, so highway geometry
and every stored mile position stay untouched. No remeasure is needed; the
new waypoints only need their weather history backfilled once.

## Alternatives considered

- **Add resorts to the towns lists as-is.** One list, no new concept, but
  each polyline detours through the base area, adding side-trip miles to the
  highway's line and shifting mile numbers on everything beyond the turnoff.
- **Add resorts to the towns lists with a "does not shape the polyline"
  flag**, and have build_polylines skip flagged entries. This produces the
  same output as the chosen design; the difference is where the safety
  lives. With a flag, every consumer of the towns list must remember to
  check it, and forgetting once silently bends a polyline - a quiet bug that
  lands in the crash data. With a separate list, build_polylines never sees
  a resort, so that mistake is impossible by construction, and the worst
  failure is a loud one (a resort missing from a directory shows up
  immediately in the picker). Equal output, so the design with the
  impossible bug wins over the one with the quiet bug, at the cost of two
  parallel lists.
- **Place the "resort town" at its highway junction.** Keeps the polyline
  straight without a new concept, but the forecast point and elevation would
  be the junction's, not the base area's, and the drive line would stop at
  the highway instead of the place the driver is actually going.

## Consequences

- Eight resorts become pickable with their own forecast cards. The town
  directory grows to 60 entries, the journey build to 1,770 pairs.
- Resorts within the 2.5 mile on-route buffer also join journeys that pass
  them: Colfax to Truckee now includes a Sugar Bowl stop, and Placerville to
  South Lake Tahoe gained Sierra-at-Tahoe and Heavenly. That adds forecast
  detail at real mountain elevations, and one more forecast fetch per added
  stop on those journeys. Intended.
- A resort within the 2.5 mile on-route buffer anchors its road's forecast
  legs like a town. Dodge Ridge and China Peak sit farther from their roads'
  polylines than that, so their roads' stretches take the journey's fallback
  regime; the resorts still get their own forecast cards.
- June Mountain hangs off SR-158, a single-town spur with no polyline
  (ADR-0007), so its crash record stays at route grain like the spur itself.
- The picker lists resorts alongside towns with no visual distinction. If
  that confuses anyone, a label in the picker is a frontend-only change.
