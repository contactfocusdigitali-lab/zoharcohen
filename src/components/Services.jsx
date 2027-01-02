import { IronIcon, ClosetIcon, StorageIcon } from "./icons.jsx";
import Reveal from "./Reveal.jsx";
import laundry640 from "@pictures/web/laundry-640.webp";
import laundry1200 from "@pictures/web/laundry-1200.webp";
import closet640 from "@pictures/web/closet-640.webp";
import closet1200 from "@pictures/web/closet-1200.webp";
import storage640 from "@pictures/web/storage-640.webp";
import storage1200 from "@pictures/web/storage-1200.webp";

const services = [
  {
    icon: IronIcon,
    title: "קיפול כביסה וגיהוץ",
    text: "כביסה נכנסת בערימה, יוצאת מקופלת, מגוהצת ומסודרת בארון. כל שבוע, באותו יום קבוע.",
    badge: "הכי מבוקש",
    image: { small: laundry640, large: laundry1200, width: 1200, height: 800, alt: "חולצות ומגבות מקופלות על קרש גיהוץ, לצד מגהץ אדים" },
  },
  {
    icon: ClosetIcon,
    title: "סידורי ארונות",
    text: "מארון הילדים ועד ארון ההורים, בונים סדר לפי קטגוריה ועונה שבאמת נשאר ככה.",
    image: { small: closet640, large: closet1200, width: 1200, height: 1002, alt: "ארון בגדים מסודר עם חולצות תלויות, מגבות מקופלות וסלי קש" },
  },
  {
    icon: StorageIcon,
    title: "סידור מחסנים",
    text: "מחסנים של עסקים וסדנאות: ממיינים כלים וציוד, מסמנים כל קופסה, ומוצאים כל דבר בשנייה.",
    image: { small: storage640, large: storage1200, width: 1200, height: 900, alt: "הדמיה של מחסן מסודר: מדפי מתכת עם קופסאות מסומנות לכלי עבודה, ברגים וציוד, וסולם" },
  },
];

export default function Services() {
  return (
    <section id="services">
      <div className="wrap">
        <h2 className="services-title">מה מקבלים, בלי להתפשר</h2>
        <Reveal className="service-grid">
          {services.map(({ icon: Icon, title, text, badge, image }, index) => (
            <div className={`service-card${index === 0 ? " featured" : ""}`} key={title}>
              <div className="service-media">
                <img
                  src={image.small}
                  srcSet={`${image.small} 640w, ${image.large} 1200w`}
                  sizes={index === 0 ? "(max-width: 900px) calc(100vw - 3rem), 640px" : "(max-width: 900px) calc(100vw - 3rem), 480px"}
                  width={image.width}
                  height={image.height}
                  alt={image.alt}
                  loading="lazy"
                  decoding="async"
                />
                {badge && <span className="badge">{badge}</span>}
              </div>
              <div className="service-icon">
                <Icon />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
