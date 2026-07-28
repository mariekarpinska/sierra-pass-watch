export function Hero() {
  return (
    <section className="hero" id="top">
      {/* Sierra Nevada dawn photograph. This is the LCP element, so it loads
          eagerly at high priority (no lazy-loading). width/height declare the
          3:2 aspect ratio up front so the browser reserves space and the layout
          doesn't shift when the image arrives. */}
      <div className="hero-scene" aria-hidden="true">
        <img
          className="hero-photo"
          src="/hero.webp"
          width={1920}
          height={1280}
          fetchPriority="high"
          decoding="async"
          alt=""
        />
        <div className="hero-overlay" />
      </div>

      <div className="hero-copy">
        <span className="eyebrow">Sierra Nevada · route awareness</span>
        <h1>
          Driving through<br />
          the <span className="und">Sierras?</span>
        </h1>
        <p className="lede">
          The Sierra Nevada is California's 400-mile mountain range, home to Yosemite, Lake
          Tahoe, and highway passes above 9,000 feet where weather changes between one town and
          the next. Pick where you enter the mountains and where you're going. You'll get the
          forecast for every waypoint in between, plus the crash history of your exact route in
          weather like yours.
        </p>
        <div className="hero-actions">
          <a href="#plan" className="btn btn-primary">
            Plan your passage <span aria-hidden="true">↓</span>
          </a>
          <a href="#disclaimer" className="btn btn-ghost">About the data</a>
        </div>
      </div>
      <div className="hero-scroll" aria-hidden="true">
        <span>scroll</span>
        <i></i>
      </div>
      <p className="hero-credit">
        Photo by{' '}
        <a href="https://www.pexels.com/@stephen-leonardi-587681991/" target="_blank" rel="noopener noreferrer">
          Stephen Leonardi
        </a>{' '}
        on{' '}
        <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">
          Pexels
        </a>
      </p>
    </section>
  )
}
