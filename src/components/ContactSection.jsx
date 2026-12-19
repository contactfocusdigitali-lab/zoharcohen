import ContactForm from "./ContactForm.jsx";

// Lead form strip, right under the hero: short heading, then the fields in one row
// (name | phone | service | submit) with the consent notice below them.
export default function ContactSection() {
  return (
    <section id="contact" className="lead-strip" aria-labelledby="contact-title">
      <div className="wrap">
        <div className="lead-strip-head">
          <h2 id="contact-title">מוכנים לקצת רגיעה?</h2>
          <p className="sub">
            משאירים פרטים, ואנחנו חוזרים אליכם עוד היום לתאם שיחת היכרות קצרה, בלי התחייבות.
          </p>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
