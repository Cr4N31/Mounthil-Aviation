import { memo, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Link } from "react-router-dom";

// Swap in matching photos. Only a11 and b1 are used until you do.
const STEPS = [
  {
    title: "You send your request",
    text: "Tell us where you need to be and when. We coordinate private and business charters across Nigeria.",
    img: "/img/booking.jpg",
  },
  {
    title: "We prepare the aircraft",
    text: "Readiness, scheduling and compliance are handled so the aircraft is prepared for departure.",
    img: "/img/maintenance.jpg",
  },
  {
    title: "We see you through to arrival",
    text: "Your charter is coordinated from the first request to the final arrival.",
    img: "/img/arrivals.jpg",
  },
];

// For smooth scrolling, keep these photos around 900x1125px and under 150 KB.
const SERVICES = [
  {
    title: "Aircraft readiness",
    text: "Scheduling and compliance support for every departure.",
    img: "/img/a11.webp",
  },
  {
    title: "Charter coordination",
    text: "Private and business charters across Nigeria.",
    img: "/img/charter.jpg",
  },
  {
    title: "Medical evacuation",
    text: "Urgent response planning alongside medical teams.",
    img: "/img/medical_evac.jpg",
  },
  {
    title: "Crew and consultancy",
    text: "Crew recruitment and advice for aviation businesses.",
    img: "/img/crew.jpg",
  },
];

const WORDS =
  "Mounthill is a trusted aviation partner for owners, executives and urgent missions.".split(
    " ",
  );

const ease = [0.22, 1, 0.36, 1];

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});
const readTime = () => timeFormat.format(new Date());

function Arrow({ className = "" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-4 w-4 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M2 8h11M9 4l4 4-4 4" />
    </svg>
  );
}

function LagosTime() {
  const [time, setTime] = useState(readTime);
  useEffect(() => {
    const id = setInterval(() => setTime(readTime()), 10000);
    return () => clearInterval(id);
  }, []);
  return <time>{time}</time>;
}

// One headline word that darkens as you scroll past it.
function Word({ children, progress, range, still }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  return (
    <motion.span
      style={{ opacity: still ? 1 : opacity }}
      className={children === "trusted" ? "italic" : undefined}
    >
      {children}{" "}
    </motion.span>
  );
}

function Intro({ still }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "start 0.2"],
  });
  const bodyY = useTransform(scrollYProgress, [0, 1], [80, 0]);

  return (
    <div ref={ref} className="px-5 pb-24 pt-20 md:px-[8vw] md:pb-32">
      <p className="text-sm font-medium text-[#2f7de1]">About Mounthill</p>
      <h2 className="mt-4 max-w-[19ch] font-display text-[clamp(36px,4.6vw,68px)] leading-[1.08]">
        {WORDS.map((w, i) => (
          <Word
            key={i}
            progress={scrollYProgress}
            range={[i / WORDS.length, (i + 1) / WORDS.length]}
            still={still}
          >
            {w}
          </Word>
        ))}
      </h2>

      <motion.div
        style={{ y: still ? 0 : bodyY }}
        className="mt-12 max-w-sm md:ml-[42%]"
      >
        <p className="text-sm leading-7 text-[#0b2552]/70">
          Mounthill Aviation Resource Services combines operational experience,
          discretion and precision to deliver tailored aviation solutions that
          meet global standards.
        </p>
        {/* point this at your real enquiry route */}
        <Link
          to="/contact"
          className="group mt-8 inline-flex items-center gap-4 text-sm font-medium"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#0b2552] text-white transition-transform group-hover:translate-x-1">
            <Arrow />
          </span>
          Request a flight
        </Link>
      </motion.div>
    </div>
  );
}

// Image opens to full screen, pins, then steps through the story.
function Story({ still }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);

  const { scrollYProgress: enter } = useScroll({
    target: ref,
    offset: ["start end", "start start"],
  });
  const { scrollYProgress: pinned } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  // Side covers slide away using transform only, which avoids repainting.
  const cover = useTransform(enter, [0, 0.9], [1, 0]);
  const scale = useTransform(enter, [0, 1], [1.12, 1]);

  useMotionValueEvent(pinned, "change", (p) => {
    const next = Math.floor(p * STEPS.length);
    setActive(Math.max(0, Math.min(STEPS.length - 1, next)));
  });

  return (
    <div ref={ref} style={{ height: `${STEPS.length * 100}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-neutral-800 text-white">
        <motion.div
          style={{ scale: still ? 1 : scale }}
          className="absolute inset-0"
        >
          {STEPS.map(
            (s, i) =>
              // Only fetch up to the next photo.
              i <= active + 1 && (
                <img
                  key={s.title}
                  src={s.img}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                    i === active ? "opacity-100" : "opacity-0"
                  }`}
                />
              ),
          )}
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        <div className="absolute inset-x-5 bottom-10 flex gap-5 md:inset-x-[3vw]">
          <div
            className="flex flex-col justify-center gap-1.5"
            aria-hidden="true"
          >
            {STEPS.map((s, i) => (
              <span
                key={s.title}
                className={`h-6 w-0.5 rounded-full bg-white transition-[transform,opacity] duration-500 ${
                  i === active ? "" : "scale-y-[0.33] opacity-40"
                }`}
              />
            ))}
          </div>
          {/* all steps share one grid cell, so the block never jumps in height */}
          <ol className="grid max-w-sm">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={false}
                animate={{
                  opacity: i === active ? 1 : 0,
                  y: i === active || still ? 0 : 16,
                }}
                transition={{ duration: still ? 0 : 0.5, ease }}
                className="[grid-area:1/1]"
              >
                <h3 className="text-base font-medium">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/80">{s.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>

        {!still &&
          ["left-0 origin-left", "right-0 origin-right"].map((side) => (
            <motion.div
              key={side}
              aria-hidden="true"
              style={{ scaleX: cover }}
              className={`absolute inset-y-0 w-[7%] bg-[#fcfcfe] ${side}`}
            />
          ))}
      </div>
    </div>
  );
}

// No scroll-linked motion here, so scrolling stays light.
const ServiceCard = memo(function ServiceCard({ service }) {
  return (
    <li className="relative aspect-[4/5] w-[78vw] shrink-0 snap-start overflow-hidden rounded-md bg-neutral-300 sm:w-[46vw] lg:w-[31vw]">
      <img
        src={service.img}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent to-50%" />
      <div className="absolute inset-x-5 bottom-5 text-white">
        <h3 className="text-base font-medium">{service.title}</h3>
        <p className="mt-1 text-sm text-white/80">{service.text}</p>
      </div>
    </li>
  );
});

function Services({ still }) {
  const rail = useRef(null);

  const move = (dir) =>
    rail.current.scrollBy({
      left: dir * rail.current.clientWidth * 0.66,
      behavior: still ? "auto" : "smooth",
    });

  return (
    <div className="py-24">
      <div className="flex items-center justify-between px-5 md:px-[2vw]">
        <h2 className="font-display text-4xl">Our services</h2>
        <div className="flex gap-2">
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => move(dir)}
              aria-label={dir < 0 ? "Previous services" : "Next services"}
              className="grid h-10 w-10 place-items-center rounded-full border border-[#0b2552]/15 hover:bg-[#0b2552] hover:text-white"
            >
              <Arrow className={dir < 0 ? "rotate-180" : ""} />
            </button>
          ))}
        </div>
      </div>

      <ul
        ref={rail}
        className="mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none] md:scroll-px-[2vw] md:px-[2vw]"
      >
        {SERVICES.map((s) => (
          <ServiceCard key={s.title} service={s} />
        ))}
      </ul>

      <p className="mt-6 px-5 text-xs text-[#0b2552]/60 md:px-[2vw]">
        Local time in Nigeria is <LagosTime />
      </p>
    </div>
  );
}

function About() {
  const still = useReducedMotion();

  return (
    <section id="about" className="relative z-10 bg-[#fcfcfe] text-[#0b2552]">
      <Intro still={still} />
      <Story still={still} />
      <Services still={still} />
    </section>
  );
}

export default About;
