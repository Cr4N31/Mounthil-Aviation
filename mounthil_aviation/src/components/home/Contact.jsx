// npm i d3-geo topojson-client world-atlas
import { useEffect, useRef, useState } from "react";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";

const OFFICES = {
  ng: {
    label: "Nigeria",
    countryId: "566",
    lon: 3.38,
    lat: 6.52,
    address: "No 7 Norbert E Offor Street Kado Kuchi, FCT Abuja",
    phone: "+234 802 844 0266",
    email: "info@mounthilaviation.com",
  },
  us: {
    label: "United States",
    countryId: "840",
    lon: -98,
    lat: 39,
    address: "1007 Eagle Glen Dr Wylie, Texas 75098",
    phone: "+1 (214) 256-0764",
    email: "info@mounthilaviation.com",
  },
};

// Illustrative street lines, not real geography.
const MAPS = {
  ng: {
    major:
      "M-20 560C180 520 330 430 500 400S820 300 1020 240M640-20C610 160 690 260 640 400S560 560 590 720",
    minor:
      "M300-20L380 720M430 80L1020 150M380 260L900 330M420 520L1020 470M780-20L850 720M510 140L560 620M-20 250L380 290",
    water: "M-20 660C200 610 420 690 620 640S880 560 1020 600",
  },
  us: {
    major: "M-20 400H1020M640-20V720M-20 690L1020 40",
    minor: [
      ...[80, 170, 260, 330, 480, 560, 640].map((y) => `M-20 ${y}H1020`),
      ...[140, 260, 390, 510, 760, 880].map((x) => `M${x}-20V720`),
    ].join(""),
    water: "M900-20C840 180 960 330 870 480S930 640 890 720",
  },
};

const countries = feature(world, world.objects.countries).features;
const land = { type: "FeatureCollection", features: countries };
const graticule = geoGraticule10();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (t) => Math.min(1, Math.max(0, t));

export default function GlobeContact() {
  const [selected, setSelected] = useState(null);
  const [arrived, setArrived] = useState(false);
  const [visible, setVisible] = useState(false);
  const section = useRef(null);
  const slot = useRef(null);
  const canvas = useRef(null);
  // Animation values live in refs so React never re-renders per frame.
  const view = useRef({ lon: -20, lat: 12, k: 1 });
  const flight = useRef(null);
  const selectedRef = useRef(null);
  const size = useRef(null);
  const draw = useRef(() => {});

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    const projection = geoOrthographic().clipAngle(90).precision(1);
    const path = geoPath(projection, ctx);

    const paint = (shape, fill, stroke, alpha = 1) => {
      ctx.beginPath();
      path(shape);
      if (fill) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };

    draw.current = () => {
      const s = size.current;
      if (!s) return;
      const v = view.current;
      projection
        .translate([s.cx, s.cy])
        .scale(s.radius * v.k)
        .rotate([-v.lon, -v.lat])
        .clipExtent([
          [0, 0],
          [s.width, s.height],
        ]);

      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.width, s.height);
      ctx.lineWidth = 0.8;
      paint({ type: "Sphere" }, "#0a1638", "#7fa4ff", 0.5);
      paint(graticule, null, "#7fa4ff", 0.14);
      paint(land, "#203566", "#8fb0ff", 0.45);

      const id = OFFICES[selectedRef.current]?.countryId;
      const country = id && countries.find((c) => c.id === id);
      if (country) paint(country, "#4a70d6", "#8fb0ff", 0.6);
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const width = section.current.clientWidth;
      const height = section.current.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const box = slot.current;
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      size.current = {
        width,
        height,
        dpr,
        cx: box.offsetLeft + box.offsetWidth / 2,
        cy: box.offsetTop + box.offsetHeight / 2,
        radius: box.offsetWidth * (260 / 600),
      };
      draw.current();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(section.current);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(section.current);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!visible || arrived) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame;
    let last;

    const tick = (now) => {
      const f = flight.current;
      // Idle spin runs at about 30fps. Flights use the full frame rate.
      if (!f && last && now - last < 32) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = last ? Math.min(now - last, 64) : 0;
      last = now;

      if (f) {
        f.start ??= now;
        const t = reduce ? 1 : clamp((now - f.start) / 2200);
        const turn = ease(clamp((t - 0.1) / 0.6));
        const delta = ((((f.to.lon - f.from.lon) % 360) + 540) % 360) - 180;
        const out = f.from.k + (1 - f.from.k) * ease(clamp(t / 0.25));
        view.current = {
          lon: f.from.lon + delta * turn,
          lat: f.from.lat + (f.to.lat - f.from.lat) * turn,
          k: out + (selected ? 3 : 0) * ease(clamp((t - 0.65) / 0.35)),
        };
        if (t === 1) {
          flight.current = null;
          if (selected) {
            draw.current();
            setArrived(true);
            return;
          }
        }
      } else if (!selected && !reduce) {
        view.current.lon += dt * 0.006;
      }

      draw.current();
      if (flight.current || (!selected && !reduce)) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, arrived, selected]);

  const fly = (key) => {
    if (key === selected) return;
    const to = key ? OFFICES[key] : { lon: view.current.lon, lat: 12 };
    flight.current = { from: { ...view.current }, to };
    selectedRef.current = key;
    setSelected(key);
    setArrived(false);
  };

  const office = selected && OFFICES[selected];
  const showMap = arrived && office;

  return (
    <section
      ref={section}
      id="contact"
      className="relative isolate min-h-screen overflow-hidden bg-[#030712] text-white"
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 -z-10 h-full w-full transition-opacity duration-500 ${showMap ? "opacity-0" : "opacity-100"}`}
      />

      <div className="relative z-20 flex flex-col items-center px-5 pt-16 text-center">
        <h2 className="text-3xl font-light md:text-5xl">
          Where can we meet you?
        </h2>
        <div className="mt-6 flex gap-2 rounded-full border border-white/15 bg-[#0a1638] p-1.5">
          {Object.entries(OFFICES).map(([key, o]) => (
            <button
              key={key}
              type="button"
              onClick={() => fly(key)}
              aria-pressed={selected === key}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#ffc56b] ${
                selected === key
                  ? "bg-white text-[#050b1f]"
                  : "hover:bg-white/10"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reserves the globe's space; the canvas draws it here. */}
      <div
        ref={slot}
        className="mx-auto mt-6 aspect-square w-full max-w-[640px]"
      />

      {showMap && (
        <div
          key={selected}
          className="absolute inset-0 z-10 animate-[mapIn_.5s_ease_both]"
        >
          <style>{`@keyframes mapIn{from{opacity:0}}`}</style>
          <svg
            viewBox="0 0 1000 700"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full bg-[#050b1f]"
            fill="none"
            aria-hidden="true"
          >
            <path d={MAPS[selected].water} stroke="#1d3f8f" strokeWidth="34" />
            <path
              d={MAPS[selected].minor}
              stroke="#5f7fc4"
              strokeOpacity="0.35"
            />
            <path
              d={MAPS[selected].major}
              stroke="#9db8ff"
              strokeOpacity="0.7"
              strokeWidth="3"
            />
            <circle cx="640" cy="400" r="26" fill="#ffc56b" fillOpacity="0.2" />
            <circle cx="640" cy="400" r="8" fill="#ffc56b" />
          </svg>

          <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/15 bg-[#0a1638] p-6 md:inset-x-auto md:bottom-auto md:left-10 md:top-1/2 md:w-96 md:-translate-y-1/2">
            <h3 className="text-2xl font-light">Mounthill in {office.label}</h3>
            <address className="mt-4 space-y-2 not-italic text-[#cfe0ff]">
              <p>{office.address}</p>
              <p>
                <a
                  className="hover:text-white"
                  href={`tel:${office.phone.replace(/[^+\d]/g, "")}`}
                >
                  {office.phone}
                </a>
              </p>
              <p>
                <a className="hover:text-white" href={`mailto:${office.email}`}>
                  {office.email}
                </a>
              </p>
            </address>
            <div className="mt-6 flex flex-wrap gap-4">
              <a
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#050b1f]"
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.address)}`}
              >
                Get directions
              </a>
              <button
                type="button"
                onClick={() => fly(null)}
                className="text-sm underline underline-offset-4"
              >
                Back to globe
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
