import { useEffect, useRef } from "react";

// Photos live in public/hero with fixed names, so index.html can preload them before
// any JavaScript runs. They are cached for a year: when replacing a photo, bump the
// "-v1" here and in index.html. "phone" is the centre 2:3 strip of the same photo,
// which is all a phone screen shows.
const PHONE = "(max-aspect-ratio: 2/3)";
const photo = (name, size) => `/hero/closet-${name}-${size}-v1.webp`;
const photoSet = (name) => `${photo(name, 960)} 960w, ${photo(name, 1600)} 1600w`;

// Hero: "from mess to order" (zohar-hero-spec.md).
// Full-bleed before/after photo with a draggable divider. p = % from the LEFT where the
// divider sits: organized photo on the left, mess on the right. The timeline runs on load
// and rests at REST; dragging stops it; "צפו בקסם שוב" replays it.
const REST = 40;
const SPARK = "M8 0 9.8 6.2 16 8 9.8 9.8 8 16 6.2 9.8 0 8 6.2 6.2Z";

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

export default function Hero() {
  const stageRef = useRef(null);
  const rangeRef = useRef(null);
  const knobRef = useRef(null);
  const afterRef = useRef(null);
  const playRef = useRef(() => {});

  useEffect(() => {
    const stage = stageRef.current;
    const range = rangeRef.current;
    const knob = knobRef.current;
    const after = afterRef.current;
    let raf = 0;
    let cancelled = false;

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

    let touched = false; // already dragged: do not start the reveal over it
    const onInput = () => {
      touched = true;
      stop();
      setP(Number(range.value));
    };
    range.addEventListener("input", onInput);

    if (reduced) {
      setP(REST);
      knob.classList.add("is-hinting");
    } else {
      // Start the reveal once the tidy photo is ready (or after 4s on a very slow connection).
      setP(0);
      const giveUp = new Promise((resolve) => setTimeout(resolve, 4000));
      Promise.race([after.decode().catch(() => {}), giveUp]).then(() => {
        if (!cancelled && !touched && !raf) play();
      });
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      range.removeEventListener("input", onInput);
    };
  }, []);

  return (
    <section className="hero-ba" aria-label="לפני ואחרי סידור ארון">
      <div className="ba-stage" ref={stageRef} dir="ltr">
        <picture>
          <source media={PHONE} srcSet={photo("before", "phone")} />
          <img
            className="ba-img"
            srcSet={photoSet("before")}
            sizes="100vw"
            src={photo("before", 1600)}
            width="1600"
            height="1200"
            alt="ארון מבולגן לפני הסידור"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <picture>
          <source media={PHONE} srcSet={photo("after", "phone")} />
          <img
            ref={afterRef}
            className="ba-img ba-img-after"
            srcSet={photoSet("after")}
            sizes="100vw"
            src={photo("after", 1600)}
            width="1600"
            height="1200"
            alt="אותו ארון אחרי הסידור"
            fetchPriority="low"
            decoding="async"
          />
        </picture>
        <div className="ba-scrim" aria-hidden="true" />

        <div className="ba-sparkles" aria-hidden="true">
          <svg width="72" height="72" viewBox="0 0 16 16" style={{ top: "24%", left: "14%" }}>
            <path d={SPARK} fill="#ffd166" />
          </svg>
          <svg width="40" height="40" viewBox="0 0 16 16" style={{ top: "58%", left: "34%", animationDelay: ".15s" }}>
            <path d={SPARK} fill="#fff" />
          </svg>
          <svg width="52" height="52" viewBox="0 0 16 16" style={{ bottom: "16%", left: "8%", animationDelay: ".3s" }}>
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
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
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
        </span>
      </div>

      <div className="hero-ba-content">
        <div className="wrap hero-ba-body">
          <div className="hero-ba-text">
            <span className="hero-ba-eyebrow">
              סידור ארונות
            </span>
            <h1>
              את מכירה את הארון הזה?
              <br />
              <span>תכף הוא ייראה ככה.</span>
            </h1>
            <p className="hero-ba-lead">
              אני מגיעה אלייך הביתה, ממיינת, מקפלת ומסדרת את הארון כך שכל דבר נמצא במקום, והבוקר
              מתחיל בלי לחפש חולצה מתחת לערימה.
            </p>
            <div className="hero-ba-actions">
              <a className="btn btn-primary btn-spark" href="#contact">
                לתיאום סידור ארון
              </a>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => playRef.current()}
              >
                צפו בקסם שוב
              </button>
            </div>
            <p className="hero-ba-hint">גררו את הידית על התמונה כדי לעבור בין הבלגן לסדר</p>
          </div>
        </div>
      </div>
    </section>
  );
}
