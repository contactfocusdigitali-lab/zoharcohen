import Reveal from "./Reveal.jsx";

// Real customer reviews, as the customers wrote them (punctuation only).
// Add a review only with the customer's own text and their OK to show their name.
const reviews = [
  {
    name: "ענבל תייר",
    text: "שירות נהדר, זוהר מקצועית מאוד.",
    rating: 5,
  },
  {
    name: "ניר חמו",
    service: "סידור ארונות",
    text: "זוהר הגיעה אלינו לסידור ארונות, לא האמנו למה שראינו. אם אסף גרניט עושה מהפכה במטבח, זוהר עושה מהפכה בארון.",
    rating: 5,
  },
  {
    name: "שני בן ארי",
    text: "כבר משיחת הטלפון הראשונה הרגשתי שאני בידיים טובות. מקצועיות, אדיבות והמון סבלנות.",
    rating: 5,
  },
  {
    name: "דניאלה",
    text: "הגיעה בזמן, תקתקה עבודה והשאירה אחריה סדר מופתי. שירות מעולה ומחיר הוגן.",
  },
];

function Stars({ count }) {
  return (
    <span className="review-stars" role="img" aria-label={`דירוג ${count} מתוך 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" className={i < count ? "on" : ""}>
          <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default function Testimonials() {
  return (
    <section id="reviews" aria-labelledby="reviews-title">
      <div className="wrap">
        <h2 id="reviews-title" className="reviews-title">
          מה אומרים עלינו
        </h2>
        <Reveal className="review-grid">
          {reviews.map(({ name, service, text, rating }) => (
            <figure className="review-card" key={name}>
              {rating && <Stars count={rating} />}
              <blockquote>
                <p>{text}</p>
              </blockquote>
              <figcaption>
                <span className="review-avatar" aria-hidden="true">
                  {name.charAt(0)}
                </span>
                <span>
                  <strong>{name}</strong>
                  {service && <span className="review-service">{service}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </Reveal>
        <div className="reviews-cta">
          <h3>גם הבית שלכם יכול להיראות ככה</h3>
          <a href="#contact" className="btn btn-primary btn-large">
            בואו נדבר
          </a>
        </div>
      </div>
    </section>
  );
}
