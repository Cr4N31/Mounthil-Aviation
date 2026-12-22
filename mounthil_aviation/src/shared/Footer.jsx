import { useEffect, useRef, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";
import { Link } from "react-router-dom";
import HeaderImg from "/img/mounthill_logo.webp";
import { services } from "../data/aviation";

const WHATSAPP = "https://wa.me/2348028440266";
const serif = { fontFamily: "'Libre Caslon Display', Georgia, serif" };
const socials = [
  { label: "WhatsApp", href: WHATSAPP, Icon: FaWhatsapp },
  {
    label: "Instagram",
    href: "https://www.instagram.com/mounthillaviation",
    Icon: FaInstagram,
  },
  { label: "LinkedIn", href: "https://www.linkedin.com", Icon: FaLinkedinIn },
];

function LandingStrip() {
  const skyRef = useRef(null);
  const jetRef = useRef(null);
  const gearRef = useRef(null);
  const lightsRef = useRef(null);

  useEffect(() => {
    const sky = skyRef.current;
    const jet = jetRef.current;
    const strip = lightsRef.current;
    let raf;
    let start;

    const draw = (t) => {
      const width = sky.clientWidth;
      const jetWidth = jet.getBoundingClientRect().width || 140;
      let x,
        height = 0,
        pitch = 0;

      if (t < 0.5) {
        // approach and flare
        const u = t / 0.5;
        x = -0.2 + 0.64 * u;
        height = 120 * (1 - u) ** 1.6;
        pitch = u < 0.75 ? 3 : 3 - 8 * ((u - 0.75) / 0.25);
      } else {
        // touchdown and rollout
        const u = (t - 0.5) / 0.5;
        x = 0.44 + 0.32 * (1 - (1 - u) ** 2);
        pitch = -5 * Math.max(0, 1 - u * 5);
      }

      const px = x * (width - jetWidth * 0.3);
      jet.style.transform = `translate(${px}px, ${-height}px) rotate(${pitch}deg)`;
      gearRef.current.style.opacity = t > 0.15 ? 1 : 0;

      Array.from(strip.children).forEach((light) => {
        const lit = light.offsetLeft + strip.offsetLeft < px + jetWidth;
        light.style.backgroundColor = lit ? "#ffc857" : "#172036";
      });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(1);
      return;
    }

    const tick = (now) => {
      start ??= now;
      const t = Math.min((now - start) / 4500, 1);
      draw(t);
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    draw(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        start = undefined;
        if (entry.isIntersecting) raf = requestAnimationFrame(tick);
        else draw(0);
      },
      { threshold: 0.4 },
    );
    observer.observe(sky);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={skyRef} className="relative h-52" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-9 h-0.5 bg-[#172036]" />
      <div
        ref={lightsRef}
        className="absolute bottom-6 left-[3%] right-[3%] flex justify-between"
      >
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            className="h-[5px] w-[5px] rounded-full bg-[#172036] transition-colors duration-300"
          />
        ))}
      </div>
      <svg
        ref={jetRef}
        viewBox="0 0 160 52"
        fill="#fff"
        className="absolute bottom-[35px] left-0 w-[clamp(100px,15vw,170px)] will-change-transform"
      >
        <path d="M8 4h13l19 21h-17z" />
        <path d="M2 5h27l-4 4H8z" />
        <path d="M18 24c30-3 82-4 112-2 14 1 24 7 28 11-6 4-18 6-32 6H62C45 38 30 32 18 24z" />
        <path d="M62 35h38l-34 11H54z" fill="#bae6fd" />
        <rect x="32" y="21" width="30" height="10" rx="5" fill="#bae6fd" />
        <path d="M136 26l11 5h-13z" fill="#030712" />
        <g fill="#030712">
          {[78, 90, 102, 114].map((cx) => (
            <circle key={cx} cx={cx} cy="28" r="2" />
          ))}
        </g>
        <g ref={gearRef} stroke="#aab7d1" strokeWidth="2">
          <path d="M80 39v8M134 38v9" />
          <circle cx="80" cy="48" r="3" />
          <circle cx="134" cy="48" r="3" />
        </g>
      </svg>
    </div>
  );
}

function AbujaTime() {
  const read = () =>
    new Date().toLocaleTimeString("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "2-digit",
      minute: "2-digit",
    });
  const [time, setTime] = useState(read);

  useEffect(() => {
    const id = setInterval(() => setTime(read()), 30000);
    return () => clearInterval(id);
  }, []);

  return <p>Local time in Abuja: {time}</p>;
}

function Footer() {
  const link =
    "text-slate-400 hover:text-white hover:underline underline-offset-4";

  return (
    <footer className="overflow-hidden bg-[#030712] text-white">
      <div className="px-6 pt-16 text-center">
        <h2
          style={serif}
          className="mb-6 text-[clamp(2.2rem,6vw,4.4rem)] leading-tight"
        >
          Where are we flying you next?
        </h2>
        <a
          href={WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-full bg-white px-6 py-3 font-semibold text-[#030712] hover:bg-sky-200"
        >
          Request a flight on WhatsApp
        </a>
      </div>

      <LandingStrip />

      <div className="mx-auto grid max-w-7xl gap-10 border-t border-[#172036] px-6 py-10 text-sm md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link to="/">
            <img
              src={HeaderImg}
              alt="Mounthill Aviation"
              className="h-10 w-auto bg-white p-1"
            />
          </Link>
          <p className="mt-4 max-w-md leading-relaxed text-slate-400">
            Aircraft management, charter, medical evacuation, crew recruitment
            and aviation consultancy, with a focus on safety and global reach.
          </p>
          <div className="mt-5 flex gap-5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-white"
              >
                <Icon className="h-5 w-5" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 style={serif} className="mb-4 text-xl">
            Services
          </h3>
          <ul className="space-y-2">
            {services.map((service) => (
              <li key={service.id}>
                <Link to={`/services#${service.id}`} className={link}>
                  {service.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 text-slate-400">
          <h3 style={serif} className="text-xl text-white">
            Contact
          </h3>
          <a href="tel:+2348034033790" className={`flex gap-3 ${link}`}>
            <Phone className="h-4 w-4 shrink-0" /> +234 803 403 3790
          </a>
          <a
            href="mailto:info@mounthilaviation.com"
            className={`flex gap-3 ${link}`}
          >
            <Mail className="h-4 w-4 shrink-0" /> info@mounthilaviation.com
          </a>
          <p className="flex gap-3">
            <MapPin className="h-4 w-4 shrink-0" /> No 7 Norbert E Offor Street,
            Kado Kuchi, FCT Abuja
          </p>
          <AbujaTime />
        </div>
      </div>

      <div
        style={serif}
        aria-hidden="true"
        className="select-none whitespace-nowrap text-center text-[clamp(3.4rem,17.5vw,14rem)] leading-none text-[#0f1830]"
      >
        Mounthill
      </div>
      <div className="border-t border-[#172036] p-5 text-center text-sm text-slate-400">
        © 2026 Mounthill Aviation Resource Services. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;
