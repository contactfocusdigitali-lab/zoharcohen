import { useEffect, useRef, useState } from "react";
import { HouseMark } from "./icons.jsx";

export default function Header() {
  const headerRef = useRef(null);
  const [overHero, setOverHero] = useState(false);

  // On the home page the header floats transparently over the full-screen hero photo,
  // and turns into the regular light header as soon as the visitor starts to scroll,
  // so the hero text never runs through the logo.
  useEffect(() => {
    const header = headerRef.current;
    const hero = document.querySelector(".hero-ba");
    const root = document.documentElement;
    const syncHeight = () => root.style.setProperty("--header-h", `${header.offsetHeight}px`);
    syncHeight();
    if (!hero) return undefined;

    const update = () => setOverHero(window.scrollY < 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", syncHeight);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", syncHeight);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <header ref={headerRef} className={`site-header${overHero ? " is-over-hero" : ""}`}>
      <div className="wrap header-row">
        <a href="/" className="brand" aria-label="זוהר לבית, לדף הבית">
          <HouseMark size={34} />
          <span className="brand-text">
            <span className="brand-en">Zohar Cohen</span>
            <span className="brand-he">זוהר לבית</span>
          </span>
        </a>
        <nav className="primary-nav" aria-label="ניווט ראשי">
          <div className="nav-links">
            <a href="/#services">השירותים</a>
            <a href="/#how">איך זה עובד</a>
            <a href="/#contact">יצירת קשר</a>
          </div>
          <a href="/#contact" className="btn btn-primary btn-small btn-spark">
            בואו נדבר
          </a>
        </nav>
      </div>
    </header>
  );
}
