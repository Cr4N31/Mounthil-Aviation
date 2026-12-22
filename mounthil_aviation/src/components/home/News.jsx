import { useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import Video from "../../../public/assets/mounthill_tv.mp4";
import VideoThumbnail from "/assets/mouthilltvimage1.webp";

const TAGS = [
  "stillclimbing",
  "aocanniversary",
  "mounthillaviation",
  "nextlevel",
];

// A headline line that rises out of a mask as you scroll.
function Line({ children, progress, range, still, className = "" }) {
  const y = useTransform(progress, range, ["105%", "0%"]);
  return (
    <span className="block overflow-hidden pb-[0.14em]">
      <motion.span
        style={{ y: still ? "0%" : y }}
        className={`block ${className}`}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Header({ still }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "start 0.3"],
  });

  return (
    <div
      ref={ref}
      className="px-5 pb-16 pt-24 text-center md:px-[8vw] md:pb-24 md:pt-40"
    >
      <p className="text-sm uppercase text-[#0b2552]/60">
        Mounthill Aviation news
      </p>

      <h2 className="mt-8 uppercase text-balance font-display text-[clamp(20px,3vw,100px)] leading-[1] tracking-[-0.02em]">
        <Line progress={scrollYProgress} range={[0, 0.6]} still={still}>
          Two years of taking flight,
        </Line>
        <Line
          progress={scrollYProgress}
          range={[0.2, 0.8]}
          still={still}
          className="text-[#0b2552]/65"
        >
          no turbulence.
        </Line>
      </h2>

      <motion.span
        aria-hidden="true"
        style={{ scaleY: still ? 1 : scrollYProgress }}
        className="mx-auto mt-10 block h-16 w-px origin-top bg-[#0b2552]/30"
      />

      <p className="mx-auto mt-10 max-w-md text-balance text-base leading-8 text-[#0b2552]/75">
        Shoutout to our staff and everyone who came through - you made it
        special. More wins. More growth. More altitude.
      </p>

      <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-xs text-[#0b2552]/65">
        {TAGS.map((t) => (
          <li key={t}>#{t}</li>
        ))}
      </ul>
    </div>
  );
}

function News() {
  const videoRef = useRef(null);
  const frameRef = useRef(null);
  const [started, setStarted] = useState(false);
  const still = useReducedMotion();

  // Same widening move as the story image in About.
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "start 0.15"],
  });
  const clipPath = useTransform(
    scrollYProgress,
    [0, 1],
    ["inset(0% 7% 0% 7% round 12px)", "inset(0% 0% 0% 0% round 0px)"],
  );
  const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1]);

  const play = () => {
    setStarted(true);
    videoRef.current?.play();
    videoRef.current?.focus();
  };

  return (
    <section className="relative z-10 bg-[#fcfcfe] pb-24 text-[#0b2552]">
      <Header still={still} />

      <div ref={frameRef}>
        <motion.div
          style={{ clipPath: still ? "none" : clipPath }}
          className="relative aspect-video max-h-[100svh] w-full overflow-hidden bg-black"
        >
          <video
            ref={videoRef}
            src={Video}
            className="h-full w-full object-contain"
            controls={started}
            tabIndex={started ? 0 : -1}
            preload="metadata"
            onEnded={() => setStarted(false)}
            playsInline
          />

          {!started && (
            <button
              type="button"
              onClick={play}
              aria-label="Play video"
              className="group absolute inset-0 cursor-pointer overflow-hidden text-left text-white"
            >
              <motion.img
                src={VideoThumbnail}
                alt=""
                style={{ scale: still ? 1 : scale }}
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent to-50%" />
              <span className="absolute bottom-5 left-5 flex items-center gap-4 text-sm font-medium md:bottom-10 md:left-[8vw]">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#0b2552] transition-transform group-hover:scale-110">
                  <svg
                    className="ml-0.5 h-5 w-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                Watch the video
              </span>
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
}

export default News;
