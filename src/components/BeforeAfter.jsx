import { useEffect, useRef } from "react";
import before480 from "@pictures/web/closet-before-480.webp";
import before831 from "@pictures/web/closet-before-831.webp";
import after480 from "@pictures/web/closet-after-480.webp";
import after831 from "@pictures/web/closet-after-831.webp";

// Before/after closet slider (zohar-hero-spec.md, adapted to an in-page section).
// p = % from the LEFT where the divider sits: organized photo on the left, mess on the right.
// The timeline runs once when the section first scrolls into view, then rests at REST.
const REST = 40;
const SPARK = "M8 0 9.8 6.2 16 8 9.8 9.8 8 16 6.2 9.8 0 8 6.2 6.2Z";

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

export default function BeforeAfter() {
  const stageRef = useRef(null);
  const rangeRef = useRef(null);
  const knobRef = useRef(null);
  const playRef = useRef(() => {});

  useEffect(() => {
    const stage = stageRef.current;
    const range = rangeRef.current;
    const knob = knobRef.current;
    let raf = 0;

    function setP(p) {
      stage.style.setProperty("--p", p);
      range.value = p;
      stage.classList.toggle("is-sparkling", p > 97);
      stage.classList.toggle("hide-before", p > 94);
      stage.classList.toggle("hide-after", p < 6);
    }

    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      knob.classList.remove("is-hinting");
    }

    function play() {
      stop();
      let start = null;
      const step = (ts) => {
        start ??= ts;
        const t = (ts - start) / 1000;
        let p;
        if (t < 1.0) p = 0;
        else if (t < 3.2) p = 100 * ease(seg(t, 1.0, 3.2));
        else if (t < 4.2) p = 100;
        else p = 100 - (100 - REST) * ease(seg(t, 4.2, 5.4));
        setP(p);
        if (t < 5.4) raf = requestAnimationFrame(step);
        else {
          raf = 0;
          knob.classList.add("is-hinting");
        }
      };
      setP(0);
      raf = requestAnimationFrame(step);
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    playRef.current = reduced ? () => setP(REST) : play;

    const onInput = () => {
      stop();
      setP(Number(range.value));
    };
    range.addEventListener("input", onInput);

    setP(reduced ? REST : 0);
    let observer;
    if (reduced) {
      knob.classList.add("is-hinting");
    } else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            observer.disconnect();
            play();
          }
        },
        { threshold: 0.45 }
      );
      observer.observe(stage);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      range.removeEventListener("input", onInput);
    };
  }, []);

  return (
    <section id="before-after" className="ba" aria-labelledby="ba-title">
      <div className="wrap ba-grid">
        <div className="ba-copy">
          <span className="ba-eyebrow">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d={SPARK} fill="currentColor" />
            </svg>
            סידור ארונות
          </span>
          <h2 id="ba-title">
            מכירים את הארון הזה?
            <br />
            <span className="ba-highlight">ככה הוא נראה אחרי סידור.</span>
          </h2>
          <p className="ba-lead">
            ממיינים, מקפלים ומסדרים לפי סוג ועונה, כך שכל דבר נמצא במקום, והבוקר מתחיל בלי לחפש
            חולצה מתחת לערימה.
          </p>
          <div className="ba-actions">
            <a href="#contact" className="btn btn-primary">
              לתיאום סידור ארון
            </a>
            <button type="button" className="btn btn-secondary" onClick={() => playRef.current()}>
              צפו בקסם שוב
            </button>
          </div>
          <p className="ba-hint">גררו את הידית על התמונה כדי לעבור בין הבלגן לסדר</p>
        </div>

        <div className="ba-stage" ref={stageRef} dir="ltr">
          <img
            className="ba-img"
            src={before480}
            srcSet={`${before480} 480w, ${before831} 831w`}
            sizes="(max-width: 860px) 92vw, 420px"
            alt="ארון בגדים מבולגן לפני הסידור"
            loading="lazy"
            decoding="async"
          />
          <img
            className="ba-img ba-img-after"
            src={after480}
            srcSet={`${after480} 480w, ${after831} 831w`}
            sizes="(max-width: 860px) 92vw, 420px"
            alt="אותו ארון אחרי הסידור, עם ערימות מקופלות ומסודרות"
            loading="lazy"
            decoding="async"
          />

          <div className="ba-sparkles" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 16 16" style={{ top: "18%", left: "16%" }}>
              <path d={SPARK} fill="#ffd166" />
            </svg>
            <svg width="32" height="32" viewBox="0 0 16 16" style={{ top: "52%", left: "62%", animationDelay: ".15s" }}>
              <path d={SPARK} fill="#fff" />
            </svg>
            <svg width="42" height="42" viewBox="0 0 16 16" style={{ bottom: "14%", left: "10%", animationDelay: ".3s" }}>
              <path d={SPARK} fill="#ffd166" />
            </svg>
          </div>

          <div className="ba-divider" aria-hidden="true" />
          <input
            ref={rangeRef}
            className="ba-range"
            type="range"
            min="0"
            max="100"
            step="0.5"
            defaultValue="0"
            aria-label="גררו כדי לראות את הארון לפני ואחרי הסידור"
          />
          <div className="ba-knob" ref={knobRef} aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 7 4 12l5 5M15 7l5 5-5 5"
                stroke="#0f2d5b"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <span className="ba-label ba-label-before" dir="rtl">
            לפני
          </span>
          <span className="ba-label ba-label-after" dir="rtl">
            אחרי
            <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
              <path d={SPARK} fill="#e0a92c" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}
