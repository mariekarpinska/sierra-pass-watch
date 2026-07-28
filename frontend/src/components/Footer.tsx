import { BackendStatus } from './BackendStatus'

export function Footer() {
  return (
    <footer className="footer" id="disclaimer">
      <div className="footer-top">
        <div className="footer-brand">
          <span className="brand-word big">Sierra Pass Watch</span>
          <p>Weather and crash history for the major roads of California's Sierra Nevada mountain range.</p>
        </div>
        <div className="disclaimer-box">
          <h4>Educational tool. Not driving advice.</h4>
          <p>
            Sierra Pass Watch shows live weather and historical crash records to help you prepare
            for a drive through the Sierra Nevada. It is not a live safety feed, a road-condition
            report, or a recommendation to travel or not travel.
          </p>
          <p className="disclaimer-scope">
            Coverage is limited to the listed major California state routes inside the range.
            Roads and local streets may be closed or carry incidents this tool cannot see, and
            Nevada-side roads have no California crash data.
          </p>
          <p>
            Before any trip, check official sources (
            <a href="https://quickmap.dot.ca.gov" target="_blank" rel="noopener noreferrer">
              Caltrans QuickMap
            </a>
            , NWS forecasts, and current chain controls) and use your own judgement. Conditions in
            the mountains change faster than any map.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Sierra Pass Watch</span>
        <BackendStatus />
        <span>Research &amp; awareness tool · not for navigation</span>
      </div>
    </footer>
  )
}

export function DisclaimerPill() {
  return (
    <div className="disclaimer-pill">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8 v0.5 M12 11 v5" strokeLinecap="round" />
      </svg>
      <span>Awareness tool — not driving advice.</span>
      <a href="#disclaimer">More</a>
    </div>
  )
}
