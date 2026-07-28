import { describe, expect, it } from 'vitest'
import parks from './national-parks.json'

// The park rings are fetched once from OpenStreetMap and committed (see the
// file's description field), so there is no source of truth in the repo to
// pin them to. This sanity check catches the failure modes an edit or a
// re-fetch could introduce: a park dropped, a ring collapsed by too much
// simplification, or lat/lon swapped.
describe('national-parks.json', () => {
  it('holds a usable ring for each park, inside the southern Sierra', () => {
    expect(parks.parks.length).toBeGreaterThanOrEqual(3)
    for (const park of parks.parks) {
      expect(park.name).toMatch(/National Park$/)
      expect(park.ring.length).toBeGreaterThan(20)
      for (const [lat, lon] of park.ring) {
        expect(lat).toBeGreaterThan(35)
        expect(lat).toBeLessThan(39)
        expect(lon).toBeGreaterThan(-121)
        expect(lon).toBeLessThan(-117)
      }
    }
  })
})
