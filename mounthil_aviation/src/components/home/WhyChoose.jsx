import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Link } from "react-router-dom";

// Swap in a matching photo for each service.
const SERVICES = [
  {
    title: "Aircraft charter",
    lead: "Luxury. Flexibility. Safety.",
    text: "Fly where you want, when you want. Our charter services provide access to a premium fleet designed for privacy, comfort, and convenience. Whether it’s a corporate trip, family vacation, or urgent mission, we’ll take you there with class.",
    img: "/img/charter.jpg",
    cta: "Book your charter flight",
    href: "/contact",
  },
  {
    title: "Aircraft management",
    lead: "We manage. You fly.",
    text: "Experience the freedom of ownership without operational stress. Our team handles maintenance coordination, regulatory compliance, flight scheduling, and crew operations, so your aircraft is safe, cost-efficient, and mission-ready.",
    img: "/img/crew.jpg",
    cta: "Talk to our management team",
    href: "/contact",
  },
  {
    title: "Medical evacuation",
    lead: "When every second counts.",
    text: "Rapid air transport for emergencies, with medical professionals on board and advanced in-flight equipment for safe and efficient transfers.",
    img: "/img/medical_evac.jpg",
    cta: "Call for emergency support",
    href: "tel:+2348034033790",
  },
];

const ease = [0.22, 1, 0.36, 1];

function Plane() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.500-1 3.500 1v-1.500L13 19v-5.500z" />
    </svg>
  );
}

function CallToAction({ service }) {
  const external = service.href.startsWith("tel:");
  const Tag = external ? "a" : Link;
  const target = external ? { href: service.href } : { to: service.href };

  return (
    <Tag
      {...target}
      className="group inline-flex items-center gap-1 text-sm font-medium"
    >
      <span className="rounded-full bg-white px-5 py-3 shadow-[0_12px_32px_rgba(11,37,82,0.12)]">
        {service.cta}
      </span>
      <span className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-[0_12px_32px_rgba(11,37,82,0.12)] transition-colors group-hover:bg-[#0b2552] group-hover:text-white">
        <span className="rotate-90">
          <Plane />
        </span>
      </span>
    </Tag>
  );
}

function WhyChoose() {
  const [open, setOpen] = useState(0);
  const imageRef = useRef(null);
  const still = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: imageRef,
    offset: ["start end", "end start"],
  });
  const clipPath = useTransform(
    scrollYProgress,
    [0, 0.4],
    ["inset(18% 0% 0% 0%)", "inset(0% 0% 0% 0%)"],
  );
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  return (
    <section className="bg-[#fcfcfe] px-5 py-20 text-[#0b2552] md:px-[6.7vw] md:py-28">
      <div className="grid gap-12 md:grid-cols-2 md:gap-3">
        <div className="flex flex-col border-t border-[#0b2552]/10 pt-4">
          <h2 className="text-xs font-semibold uppercase">
            Why choose our aviation services
          </h2>

          <ul className="mt-12 flex max-w-sm flex-1 flex-col">
            {SERVICES.map((s, i) => {
              const active = i === open;
              return (
                <li
                  key={s.title}
                  className="border-t border-[#0b2552]/10 last:border-b"
                >
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpen(i)}
                      aria-expanded={active}
                      aria-controls={`why-${i}`}
                      className="flex w-full items-center justify-between py-4 text-left font-display text-2xl"
                    >
                      {s.title}
                      <span aria-hidden="true">{active ? "−" : "+"}</span>
                    </button>
                  </h3>
                  <div
                    id={`why-${i}`}
                    className={`grid transition-all duration-700 motion-reduce:transition-none ${
                      active
                        ? "visible grid-rows-[1fr] opacity-100"
                        : "invisible grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <p className="max-w-xs pb-6 pt-1 text-sm leading-6 text-[#0b2552]/75">
                        <strong className="font-semibold text-[#0b2552]">
                          {s.lead}
                        </strong>{" "}
                        {s.text}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 md:self-end md:pr-2">
            <CallToAction service={SERVICES[open]} />
          </div>
        </div>

        <motion.div
          ref={imageRef}
          style={{ clipPath: still ? "none" : clipPath }}
          className="relative aspect-[4/5] overflow-hidden bg-neutral-200 md:aspect-auto md:min-h-[640px]"
        >
          <motion.div
            style={{ y: still ? 0 : y, scale: 1.14 }}
            className="absolute inset-0"
          >
            <AnimatePresence initial={false}>
              <motion.img
                key={open}
                src={SERVICES[open].img}
                alt=""
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: still ? 0 : 0.7, ease }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export default WhyChoose;
