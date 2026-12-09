
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAuthenticated, logout } from "../services/auth";
import { getDestinations } from "../services/destinationService";
import "../styles/Home.css";

const packages = [
  {
    name: "Tropical Bali Escape",
    duration: "5 Days / 4 Nights",
    price: "$599",
    image:
      "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=700",
  },
  {
    name: "Greek Island Discovery",
    duration: "7 Days / 6 Nights",
    price: "$899",
    image:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=700",
  },
  {
    name: "Swiss Mountain Adventure",
    duration: "6 Days / 5 Nights",
    price: "$1,099",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=700",
  },
];

function Home() {
  const navigate = useNavigate();
  const authenticated = isAuthenticated();
  const [destinations, setDestinations] = useState([]);
  const [destinationsLoading, setDestinationsLoading] = useState(true);
  const [destinationsError, setDestinationsError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    getDestinations()
      .then((results) => {
        if (isCurrent) {
          setDestinations(results.slice(0, 3));
        }
      })
      .catch(() => {
        if (isCurrent) {
          setDestinationsError("Unable to load popular destinations.");
        }
      })
      .finally(() => {
        if (isCurrent) {
          setDestinationsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("destination").trim();
    navigate(`/destinations?${new URLSearchParams({ name }).toString()}`);
  };

  return (
    <div className="travel-home">
      <header className="navbar">
        <a href="/" className="brand">
          <span className="brand-icon" aria-hidden="true">✦</span>
          TravelDesk
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#home">Home</a>
          <Link to="/destinations">Destinations</Link>
          <Link to="/packages">Packages</Link>
          <a href="#services">Services</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">
          {authenticated ? (
            <button
              type="button"
              className="nav-button logout-button"
              onClick={() => logout(navigate)}
            >
              Log out
            </button>
          ) : (
            <>
              <Link to="/login" className="login-link">Log in</Link>
              <Link to="/register" className="nav-button">Sign up</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">DISCOVER THE WORLD WITH US</span>
            <h1>
              Explore beyond
              <br />
              <span>the ordinary.</span>
            </h1>
            <p>
              Discover incredible destinations, plan unforgettable
              journeys and make every trip a story worth telling.
            </p>

            <form className="search-panel" onSubmit={handleSearch}>
              <div className="search-field">
                <label htmlFor="destination">Destination</label>
                <input
                  id="destination"
                  name="destination"
                  autoComplete="off"
                  type="text"
                  placeholder="Where do you want to go?"
                  required
                />
              </div>

              <div className="search-field">
                <label htmlFor="travel-date">Travel date</label>
                <input
                  id="travel-date"
                  name="travelDate"
                  type="date"
                  required
                />
              </div>

              <div className="search-field">
                <label htmlFor="travellers">Travellers</label>
                <select id="travellers" name="travellers">
                  <option>1 Traveller</option>
                  <option>2 Travellers</option>
                  <option>3 Travellers</option>
                  <option>4+ Travellers</option>
                </select>
              </div>

              <button type="submit" className="search-button">
                Search Trips
              </button>
            </form>
          </div>

          <div className="hero-bottom">
            <span>YOUR JOURNEY. YOUR STORY.</span>
            <span>01 — DISCOVER · 02 — EXPLORE · 03 — EXPERIENCE</span>
          </div>
        </section>

        <section className="section destinations-section" id="destinations">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HANDPICKED FOR YOU</span>
              <h2>Popular destinations</h2>
              <p>Places that deserve a place on your bucket list.</p>
            </div>
            <Link to="/destinations" className="text-link">View all destinations ↗</Link>
          </div>

          <div className="destination-grid">
            {destinationsLoading ? (
              <p role="status">Loading destinations...</p>
            ) : destinationsError ? (
              <p role="alert">{destinationsError}</p>
            ) : destinations.length === 0 ? (
              <p>No destinations are available yet.</p>
            ) : destinations.map((destination) => (
              <article className="destination-card" key={destination.id}>
                {destination.imageUrl ? (
                  <img
                    src={destination.imageUrl}
                    alt={destination.name}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div
                    className="destination-image-placeholder"
                    role="img"
                    aria-label="No destination image available"
                  >
                    <span>TravelDesk</span>
                  </div>
                )}
                <div className="destination-overlay">
                  <span>{[destination.city, destination.country].filter(Boolean).join(", ")}</span>
                  <h3>{destination.name}</h3>
                  {destination.description && <p>{destination.description}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section packages-section" id="packages">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TRAVEL MADE SIMPLE</span>
              <h2>Featured travel packages</h2>
              <p>Thoughtfully planned journeys for every kind of traveller.</p>
            </div>
          </div>

          <div className="package-grid">
            {packages.map((item) => (
              <article className="package-card" key={item.name}>
                <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                <div className="package-info">
                  <span className="package-duration">{item.duration}</span>
                  <h3>{item.name}</h3>
                  <div className="package-footer">
                    <span>Starting from</span>
                    <strong>{item.price}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="section">
            <span className="eyebrow">WHY TRAVELDESK</span>
            <h2>Every detail, taken care of.</h2>

            <div className="service-grid">
              <article aria-label="Curated journeys service">
                <span>01</span>
                <h3>Curated journeys</h3>
                <p>Travel experiences thoughtfully selected around your interests.</p>
              </article>
              <article aria-label="Easy bookings service">
                <span>02</span>
                <h3>Easy bookings</h3>
                <p>Plan your travel and manage your bookings in one place.</p>
              </article>
              <article aria-label="Travel support service">
                <span>03</span>
                <h3>Travel support</h3>
                <p>Get assistance when you need help with your journey.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="about-section" id="about" aria-label="About TravelDesk">
          <span className="eyebrow">LET'S MAKE MEMORIES</span>
          <h2>The world is waiting. Where will you go?</h2>
          <p>Start planning your next unforgettable journey with TravelDesk.</p>
          <a href="#home" className="nav-button">Start exploring ↗</a>
        </section>
      </main>

      <footer className="footer">
        <Link to="/" className="brand">
          <span className="brand-icon" aria-hidden="true">✦</span>
          TravelDesk
        </Link>
        <p aria-label="TravelDesk tagline">Explore. Discover. Experience.</p>
        <small>© 2026 TravelDesk. All rights reserved.</small>
      </footer>
    </div>
  );
}

export default Home;
