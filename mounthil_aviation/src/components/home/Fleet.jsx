import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import About from "./About";

// One page per aircraft. `gallery` = 3 photos (falls back to `img` with different crops).
const AIRCRAFT = [
  {
    maker: "Bombardier",
    model: "Challenger 604",
    plan: "cl604",
    img: "/img/a11.webp",
    body: "An intercontinental business jet with spacious cabin comfort, strong mission range and seating for up to 12 passengers.",
    details: [
      ["Passengers", "Up to 12"],
      ["Endurance", "8 h"],
      ["Range", "3,800 nm"],
      ["Speed", "Mach 0.85"],
      ["Baggage", "114 ft³"],
    ],
  },
  {
    maker: "Bombardier",
    model: "Learjet 45",
    plan: "lj45",
    img: "/img/b1.webp",
    body: "A high-performance executive jet with an 8-passenger cabin and Honeywell Primus 1000 avionics.",
    details: [
      ["Passengers", "Up to 8"],
      ["Year", "2000"],
      ["Avionics", "Honeywell Primus 1000"],
      ["Profile", "Fast missions"],
      ["Service", "Charter ready"],
    ],
  },
];

/* ---------- the drawings (shared coordinates: nose at y=6, tail at y=444, centre line x=50) ---------- */

const HULL =
  "M22 110C22 50 40 6 50 6S78 50 78 110V360C78 385 70 400 62 402H38C30 400 22 385 22 360Z";
const COCKPIT = "M31 60Q50 38 69 60M31 60L34 74Q50 62 66 74L69 60M50 49V68";

// Right-hand side only; mirrored for the left.
const SIDE = [
  "M78 176L232 260Q240 265 237 274L233 281L158 256L78 250", // wing
  "M237 274L247 296", // winglet
  "M86 236L214 270M132 252L128 222", // control surfaces
  "M88 284H96Q102 286 102 296V338L98 346H86L82 338V296Q82 286 88 284ZM82 296H102M78 308H82M78 326H82", // engine
  "M62 392L130 428L128 440L60 418", // tailplane
];
const TAIL = "M38 402Q42 428 50 444Q58 428 62 402M50 366V436";

const seats = [158, 192, 226, 260].flatMap((y) => [
  [27, y, 14, 17, 3.5],
  [59, y, 14, 17, 3.5],
  [45, y + 3, 10, 11, 1.5],
]);
const CABIN = [
  [31, 76, 14, 18, 3],
  [55, 76, 14, 18, 3],
  [27, 112, 16, 26, 2],
  [57, 112, 16, 30, 2],
  ...seats,
  [27, 296, 12, 34, 2],
  [56, 292, 17, 52, 3],
  [28, 360, 44, 30, 4],
  [52, 368, 14, 14, 2],
];

/*
  Learjet 45 plan view, proportioned from published figures (not a manufacturer drawing):
  length 17.68 m, span 14.57 m, cabin about 6 m x 1.55 m. 1 m is roughly 24.8 units.
*/
const LJ45_HULL =
  "M28 130C29 70 43 10 50 6C57 10 71 70 72 130V345C72 372 62 405 54 422H46C38 405 28 372 28 345Z";
const LJ45_COCKPIT =
  "M36 66Q50 50 64 66M36 66L33 84Q50 72 67 84L64 66M50 58V77";

const LJ45_SIDE = [
  "M72 200L222 247L223 274L108 268L72 272", // wing
  "M222 247L230 267L231 285L223 274", // canted winglet
  "M82 255L108 258V268M108 258L200 265V272M165 262V270", // flap, aileron
  "M78 285H94Q99 287 99 296L97 338L93 347H83L79 338L77 296Q77 287 78 285ZM77 296H99M72 305H77M72 330H78", // engine + pylon
  "M54 386L114 424L115 440L54 421", // T-tail stabiliser
  "M67 369L77 404L62 397", // delta fin
];
const LJ45_TAIL = "M50 368Q55 379 54 398V421L50 433L46 421V398Q45 379 50 368Z";

// eight seats in double club
const LJ45_CABIN = [
  [34, 87, 13, 17, 3], // flight deck
  [53, 87, 13, 17, 3],
  [30, 112, 12, 18, 2], // galley
  ...[134, 176, 204, 246].flatMap((y) => [
    [31, y, 13, 18, 3.5],
    [56, y, 13, 18, 3.5],
  ]),
  ...[157, 227].flatMap((y) => [
    [30, y, 9, 14, 1.5], // fold-out tables
    [61, y, 9, 14, 1.5],
  ]),
  [32, 270, 36, 27, 4], // lavatory
  [34, 305, 32, 30, 3], // baggage
];

const PLANS = {
  cl604: {
    hull: HULL,
    cockpit: COCKPIT,
    side: SIDE,
    tail: TAIL,
    floor: "M28 106H72M28 352H72",
    cabin: CABIN,
    round: [40, 375, 4],
  },
  lj45: {
    hull: LJ45_HULL,
    cockpit: LJ45_COCKPIT,
    side: LJ45_SIDE,
    tail: LJ45_TAIL,
    floor: "M31 108H69M30 301H70",
    cabin: LJ45_CABIN,
    round: [60, 283, 5],
  },
};

const ACCENT = "#a8854f";

const clamp = (v) => Math.min(1, Math.max(0, v));
// eased 0 to 1 while v travels from a to b
const span = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/*
  Scroll story, all scrubbed (so scrolling back plays it in exact reverse):
    sliding in   close-up of the nose, scanned into view
    0.00 - 0.42  camera pulls back, the whole airframe is scanned in, headline parts
    0.44 - 0.66  wings and tail open away, the cabin is scanned inside the hull
    0.62 - 0.82  name, details and photos arrive
*/
function Airframe({ plan, progress, enter, stage }) {
  const {
    hull,
    cockpit,
    side,
    tail,
    floor,
    cabin: interior,
    round,
  } = PLANS[plan];
  const uid = useId().replace(/:/g, "");
  const world = useRef(null);
  const outer = useRef(null);
  const left = useRef(null);
  const right = useRef(null);
  const hullClip = useRef(null);
  const cabinClip = useRef(null);
  const scan = useRef(null);
  const fade = useRef(null);

  const paint = useCallback(() => {
    if (!stage.current || !world.current) return;
    const { clientWidth: W, clientHeight: H } = stage.current;
    const p = progress.get();
    const q = enter.get();
    const back = span(p, 0, 0.42);
    const cabin = span(p, 0.44, 0.66);

    // camera: zoom factor and where the nose tip sits on screen
    const phone = W < 768;
    const full = Math.min((0.74 * H) / 440, (0.92 * W) / 390);
    const close = full * (phone ? 2.2 : 3.4);
    const inside = ((phone ? 0.52 : 0.7) * H) / 396;
    const x = mix(W / 2, phone ? W * 0.8 : W / 2, cabin); // on phones the cabin sits beside the text
    const k = mix(close * Math.pow(full / close, back), inside, cabin);
    const nose = mix(
      mix(H * 0.24, H / 2 - 219 * full, back),
      H * (phone ? 0.24 : 0.15),
      cabin,
    );

    world.current.setAttribute(
      "transform",
      `translate(${x - 50 * k} ${nose - 6 * k}) scale(${k})`,
    );
    world.current.setAttribute("stroke-width", 1.15 / k); // hairline at every zoom

    // wings, tail and engines
    outer.current.setAttribute("opacity", 1 - cabin);
    left.current.setAttribute("transform", `translate(${-70 * cabin} 0)`);
    right.current.setAttribute("transform", `translate(${70 * cabin} 0)`);

    // scans, nose to tail
    const hullY = mix(mix(0, 125, span(q, 0.35, 1)), 452, span(p, 0, 0.36));
    const cabinY = mix(60, 410, span(p, 0.45, 0.68));
    hullClip.current.setAttribute("height", hullY + 10);
    cabinClip.current.setAttribute("height", p > 0.45 ? cabinY + 10 : 0);

    const inCabin = p > 0.45;
    const y = inCabin ? cabinY : hullY;
    const live = inCabin ? p < 0.68 : q > 0.35 && p < 0.36;
    const reach = inCabin ? 60 : 210;
    scan.current.setAttribute("x1", 50 - reach);
    scan.current.setAttribute("x2", 50 + reach);
    fade.current.setAttribute("x1", 50 - reach);
    fade.current.setAttribute("x2", 50 + reach);
    scan.current.setAttribute("y1", y);
    scan.current.setAttribute("y2", y);
    scan.current.setAttribute("opacity", live ? 1 : 0);
  }, [progress, enter, stage]);

  useMotionValueEvent(progress, "change", paint);
  useMotionValueEvent(enter, "change", paint);
  useLayoutEffect(paint, [paint]);
  useEffect(() => {
    const ro = new ResizeObserver(paint);
    ro.observe(stage.current);
    return () => ro.disconnect();
  }, [paint, stage]);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
    >
      <defs>
        <clipPath id={`${uid}h`}>
          <rect ref={hullClip} x="-250" y="-10" width="600" height="0" />
        </clipPath>
        <clipPath id={`${uid}c`}>
          <rect ref={cabinClip} x="-250" y="-10" width="600" height="0" />
        </clipPath>
        <linearGradient
          ref={fade}
          id={`${uid}s`}
          gradientUnits="userSpaceOnUse"
          y1="0"
          y2="0"
        >
          <stop offset="0" stopColor={ACCENT} stopOpacity="0" />
          <stop offset=".5" stopColor={ACCENT} />
          <stop offset="1" stopColor={ACCENT} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g ref={world} fill="none" stroke="currentColor" strokeLinejoin="round">
        <g clipPath={`url(#${uid}h)`}>
          <path d={hull} />
          <path d={cockpit} />
          <g ref={outer}>
            <path d={tail} />
            <g ref={right}>
              {side.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            <g ref={left}>
              <g transform="translate(100 0) scale(-1 1)">
                {side.map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
            </g>
          </g>
        </g>
        <g clipPath={`url(#${uid}c)`} opacity="0.75">
          <path d={floor} />
          {interior.map(([x, y, width, height, rx]) => (
            <rect key={`${x}-${y}`} {...{ x, y, width, height, rx }} />
          ))}
          <circle cx={round[0]} cy={round[1]} r={round[2]} />
        </g>
        <line ref={scan} stroke={`url(#${uid}s)`} />
      </g>
    </svg>
  );
}

/* ---------- aircraft information ---------- */

const ease = [0.22, 1, 0.36, 1];
const swap = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.25 } },
};

function Swap({ id, children }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={id} {...swap}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// opacity + lift, scrubbed between two scroll points
function useArrive(progress, from, to) {
  const opacity = useTransform(progress, (v) => span(v, from, to));
  const y = useTransform(progress, (v) => 28 * (1 - span(v, from, to)));
  return { opacity, y };
}

function Arrow({ dir, show, onClick }) {
  const left = dir < 0;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!show}
      aria-label={left ? "Previous aircraft" : "Next aircraft"}
      className={`absolute z-[4] grid h-11 w-11 place-items-center rounded-full border border-neutral-950/30 bg-white/70 backdrop-blur transition duration-500 hover:bg-neutral-950 hover:text-white disabled:pointer-events-none disabled:opacity-0 max-md:bottom-6 md:top-1/2 md:-mt-[22px] ${left ? "left-3 md:left-[2vw]" : "right-3 md:right-[2vw]"}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={left ? "rotate-180" : ""}
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}

const SPRING = { stiffness: 140, damping: 32, mass: 0.4, restDelta: 0.0005 };

function Fleet() {
  const track = useRef(null);
  const stage = useRef(null);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const n = AIRCRAFT.length;
  const a = AIRCRAFT[i];
  const photos = a.gallery ?? [a.img, a.img, a.img];
  const pos = ["20% 50%", "50% 50%", "80% 50%"];

  const { scrollYProgress: pinned } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  });
  const { scrollYProgress: entering } = useScroll({
    target: track,
    offset: ["start end", "start start"],
  });
  const smoothP = useSpring(pinned, SPRING);
  const smoothQ = useSpring(entering, SPRING);
  const p = useTransform(smoothP, (v) => (reduced ? 1 : v));
  const q = useTransform(smoothQ, (v) => (reduced ? 1 : v));

  useMotionValueEvent(p, "change", (v) => setReady(v > 0.75));

  const go = (d) => setI((c) => Math.min(n - 1, Math.max(0, c + d)));

  const intro = useTransform(p, (v) => 1 - span(v, 0.04, 0.26));
  const lx = useTransform(p, (v) => -90 * span(v, 0.04, 0.3));
  const rx = useTransform(p, (v) => 90 * span(v, 0.04, 0.3));
  const sky = useTransform(p, (v) => 1 - span(v, 0.5, 0.85));
  const name = useArrive(p, 0.62, 0.74);
  const details = useArrive(p, 0.68, 0.82);
  const wipe = useTransform(
    p,
    (v) => `inset(${100 - 100 * span(v, 0.62, 0.82)}% 0 0 0)`,
  );

  return (
    <MotionConfig reducedMotion="user">
      {/* -mt-[100vh]: slides up over the last 100vh of the Hero track, so keep it with Hero's 620vh */}
      <section
        id="fleet"
        ref={track}
        className="relative z-10 -mt-[100vh] h-[340vh] bg-white text-neutral-950"
      >
        <motion.div
          ref={stage}
          className="sticky top-0 h-screen touch-pan-y overflow-hidden"
          aria-roledescription="carousel"
          aria-label="Fleet"
          onPanEnd={(_, { offset }) => {
            if (
              ready &&
              Math.abs(offset.x) > 70 &&
              Math.abs(offset.x) > Math.abs(offset.y)
            )
              go(offset.x < 0 ? 1 : -1);
          }}
        >
          <motion.div
            style={{ opacity: sky }}
            className="absolute inset-0 bg-gradient-to-b from-white to-[#efe8dc]"
          />

          <motion.h2
            style={{ x: lx, opacity: intro }}
            className="absolute left-[7vw] top-[42%] font-display text-[clamp(44px,8.6vw,130px)] leading-none max-md:top-[20%]"
          >
            Arrive
          </motion.h2>
          <motion.h2
            style={{ x: rx, opacity: intro }}
            className="absolute right-[7vw] top-[42%] font-display text-[clamp(44px,8.6vw,130px)] italic leading-none max-md:top-[28%]"
          >
            rested
          </motion.h2>
          <motion.p
            style={{ opacity: intro }}
            className="absolute left-[7vw] top-[calc(42%+10vw)] max-w-[230px] text-xl font-medium max-md:hidden"
          >
            Built around
            <br />
            your time.
          </motion.p>

          <Airframe plan={a.plan} progress={p} enter={q} stage={stage} />

          <motion.div
            style={{ clipPath: wipe }}
            className="absolute right-[7vw] top-[14vh] hidden h-[62vh] w-[min(440px,32vw)] md:block"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={a.model}
                {...swap}
                className="grid h-full grid-cols-3 grid-rows-5 gap-2.5"
              >
                {photos.map((src, k) => (
                  <img
                    key={k}
                    src={src}
                    alt={`${a.model} ${k + 1}`}
                    style={{ objectPosition: pos[k] }}
                    className={`h-full w-full rounded-sm bg-neutral-200 object-cover ${k === 1 ? "row-span-3" : "row-span-5"}`}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <motion.div
            style={name}
            className="absolute left-[7vw] top-[13vh] max-w-[36vw]"
          >
            <Swap id={a.model}>
              <small className="block text-[22px] text-neutral-500">
                {a.maker}
              </small>
              <h3 className="font-display text-[clamp(40px,6vw,88px)] leading-none">
                {a.model}
              </h3>
              <p className="mt-5 hidden max-w-[300px] text-sm leading-6 text-neutral-600 lg:block">
                {a.body}
              </p>
            </Swap>
          </motion.div>

          <motion.div
            style={details}
            className="absolute bottom-[8vh] left-[7vw] w-[min(360px,36vw)] max-md:w-[56vw]"
          >
            <Swap id={a.model}>
              <dl className="grid grid-cols-2 gap-x-3.5 gap-y-4 border-t border-neutral-300 pt-5">
                {a.details.map(([k, v]) => (
                  <div key={k}>
                    <dt className="mb-0.5 text-[11px] text-neutral-500">{k}</dt>
                    <dd className="text-[13px] font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </Swap>
          </motion.div>

          <Arrow dir={-1} show={ready && i > 0} onClick={() => go(-1)} />
          <Arrow dir={1} show={ready && i < n - 1} onClick={() => go(1)} />
          <motion.span
            style={{ opacity: details.opacity }}
            aria-live="polite"
            className="absolute bottom-[4vh] left-1/2 -translate-x-1/2 text-xs text-neutral-500"
          >
            {i + 1} of {n}
          </motion.span>
        </motion.div>
      </section>
      <About />
    </MotionConfig>
  );
}

export default Fleet;
