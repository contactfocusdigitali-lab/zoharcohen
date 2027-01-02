import { HouseMark, InstagramIcon } from "./icons.jsx";
import { BUSINESS } from "../legal/business.js";

export default function Footer() {
  return (
    <footer>
      <div className="wrap footer-row">
        <a href="/" className="footer-brand" aria-label="זוהר לבית, לדף הבית">
          <HouseMark size={24} />
          <span className="brand-text">
            <span className="brand-en">Zohar Cohen</span>
            <span className="brand-he">זוהר לבית</span>
          </span>
        </a>
        <span className="fine">קצת אור, קצת סדר, קצת שקט לבית שלכם.</span>
        <a
          className="footer-social"
          href={BUSINESS.instagramHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="אינסטגרם של זוהר לבית (נפתח בחלון חדש)"
        >
          <InstagramIcon />
          אינסטגרם
        </a>
        <nav className="footer-links" aria-label="מידע משפטי">
          <a href="/privacy">מדיניות פרטיות</a>
          <a href="/accessibility">הצהרת נגישות</a>
        </nav>
        <span className="fine">© 2027 זוהר לבית</span>
      </div>
    </footer>
  );
}
