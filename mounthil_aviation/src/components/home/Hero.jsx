import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from "motion/react";
import GlobeCanvas from "../../shared/GlobeCanvas";

const STEPS = ["Europe", "Americas", "Asia"];

function Hero() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  // The track is 620vh but the Fleet section slides over its last 100vh,
  // so the globe story must finish after 420 of the 520 scrollable vh.
  const p = useTransform(scrollYProgress, [0, 420 / 520], [0, 1], {
    clamp: true,
  });

  const textY = useTransform(p, [0, 0.22], [0, -90]);
  const textOpacity = useTransform(p, [0, 0.2], [1, 0]);
  const stepsOpacity = useTransform(p, [0.3, 0.34, 0.9, 0.94], [0, 1, 1, 0]);
  const metaOpacity = useTransform(p, [0.92, 0.96], [0, 1]);

  useMotionValueEvent(p, "change", (v) => {
    const sp = (v - 0.3) / 0.64;
    setStep(sp < 0.3 ? 0 : sp < 0.62 ? 1 : 2);
  });

  return (
    <section
      id="home"
      ref={ref}
      className="relative h-[620vh] bg-[#040814] text-[#e8eefc]"
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#040814]">
        <GlobeCanvas progress={p} />

        <motion.div
          style={{ y: textY, opacity: textOpacity }}
          className="absolute inset-x-0 top-[19vh] px-6 text-center"
        >
          <h1 className="font-display text-[clamp(46px,8vw,112px)] leading-[.98]">
            Every state,
            <br />
            <em className="text-[#8fb0ff]">one sky</em>
          </h1>
          <p className="mx-auto mb-7 mt-6 max-w-md text-base leading-relaxed text-[#7e8db3]">
            Private jet charter, medevac and aircraft support across Nigeria and
            beyond.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="#contact"
              className="rounded-full bg-[#e8eefc] px-7 py-3.5 text-sm font-medium text-[#050b1d]"
            >
              Book a flight
            </Link>
            <Link
              to="#about"
              className="rounded-full border border-[#8fb0ff]/35 px-7 py-3.5 text-sm font-medium transition-colors hover:border-[#8fb0ff]"
            >
              Explore services
            </Link>
          </div>
        </motion.div>

        <motion.ol
          style={{ opacity: stepsOpacity }}
          className="absolute bottom-10 left-5 grid gap-3 text-xs uppercase tracking-[.18em] md:left-10"
        >
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={`flex items-center gap-3.5 transition-colors duration-500 ${i === step ? "text-[#e8eefc]" : "text-[#7e8db3]"}`}
            >
              <span
                className={`h-px bg-current transition-all duration-500 ${i === step ? "w-10" : "w-4"}`}
              />
              {`0${i + 1} ${s}`}
            </li>
          ))}
        </motion.ol>

        <motion.div
          style={{ opacity: metaOpacity }}
          className="absolute bottom-10 right-5 text-right text-xs uppercase tracking-[.18em] text-[#7e8db3] md:right-10"
        >
          <b className="block font-display text-3xl font-normal normal-case tracking-normal text-[#e8eefc] md:text-5xl">
            36 states
          </b>
          3 continents, 1 home
        </motion.div>
      </div>
    </section>
  );
}

export default Hero;
