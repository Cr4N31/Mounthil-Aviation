import { useEffect, useRef } from "react";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";

const rad = Math.PI / 180;
const TILT = 22 * rad;
const HOME = [9.07, 7.49]; // Abuja
// g = story group (0 Europe, 1 Americas, 2 Asia), id = ISO numeric country code
const CITIES = [
  { n: "London", p: [51.5, -0.1], g: 0, id: 826 },
  { n: "Paris", p: [48.9, 2.35], g: 0, id: 250 },
  { n: "New York", p: [40.7, -74], g: 1, id: 840 },
  { n: "Houston", p: [29.8, -95.4], g: 1, id: 840 },
  { n: "Dubai", p: [25.2, 55.3], g: 2, id: 784 },
  { n: "Singapore", p: [1.35, 103.8], g: 2, id: 702 },
];
const GROUPS = [
  [0, 0.3],
  [0.3, 0.62],
  [0.62, 0.94],
];
const ROUTES = CITIES.map((c) => ({
  ...c,
  idx: CITIES.filter((x) => x.g === c.g).indexOf(c),
}));
// [route progress, globe centre longitude]: Europe -> Americas -> Asia -> home
const KEYS = [
  [0, 8],
  [0.3, 0],
  [0.45, -55],
  [0.62, -60],
  [0.8, 45],
  [0.94, 60],
  [1, 8],
];

const sm = (t) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};
const lonAt = (sp) => {
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (sp <= KEYS[i + 1][0]) {
      const t = sm((sp - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]));
      return KEYS[i][1] + (KEYS[i + 1][1] - KEYS[i][1]) * t;
    }
  }
  return KEYS[KEYS.length - 1][1];
};

const MAP = feature(world, world.objects.countries)
  .features.filter((f) => f.properties.name !== "Antarctica")
  .map((f) => ({
    id: +f.id,
    rings: (f.geometry.type === "Polygon"
      ? [f.geometry.coordinates]
      : f.geometry.coordinates
    ).map((p) => p[0]),
  }));

const vec = ([la, lo]) => [
  Math.cos(la * rad) * Math.cos(lo * rad),
  Math.cos(la * rad) * Math.sin(lo * rad),
  Math.sin(la * rad),
];
const arc = (a, b, t) => {
  const A = vec(a),
    B = vec(b);
  const d = Math.acos(
    Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])),
  );
  const s = Math.sin(d),
    k1 = Math.sin((1 - t) * d) / s,
    k2 = Math.sin(t * d) / s;
  const v = [0, 1, 2].map((i) => k1 * A[i] + k2 * B[i]);
  return [
    Math.asin(v[2]) / rad,
    Math.atan2(v[1], v[0]) / rad,
    1 + 0.22 * Math.sin(Math.PI * t) * Math.min(1, d / 1.2),
  ];
};
const project = (lat, lon, r, L, cx, cy, R) => {
  const la = lat * rad,
    lo = (lon - L) * rad;
  const x = r * Math.cos(la) * Math.sin(lo),
    y = r * Math.sin(la),
    z = r * Math.cos(la) * Math.cos(lo);
  const y2 = y * Math.cos(TILT) - z * Math.sin(TILT),
    z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
  return {
    x: cx + R * x,
    y: cy - R * y2,
    z: z2,
    v: z2 > 0 || x * x + y2 * y2 > 1,
  };
};

/** progress: a motion value (0 to 1) from useScroll. It is read inside rAF, so scrolling never re-renders React. */
export default function GlobeCanvas({ progress }) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current,
      ctx = cv.getContext("2d");
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let W,
      H,
      raf,
      cur = reduce ? 0.96 : 0;
    const size = () => {
      const D = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * D;
      cv.height = H * D;
      ctx.setTransform(D, 0, 0, D, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const plane = (x, y, ang) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = "#e8eefc";
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -4.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const frame = (now) => {
      if (!reduce) cur += (progress.get() - cur) * 0.1;
      const R = Math.min(W * 0.42, H * 0.56);
      const y0 = H + R * 0.62,
        cx = W / 2;
      const cy = y0 + (H * 0.68 - y0) * sm(cur / 0.3);
      const sp = Math.min(1, Math.max(0, (cur - 0.3) / 0.64));
      const L = lonAt(sp);
      const P = (la, lo, r = 1) => project(la, lo, r, L, cx, cy, R);
      ctx.clearRect(0, 0, W, H);

      ctx.fillStyle = "#0a1638";
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(143,176,255,.5)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // countries light up as their route lands
      const hi = { 566: 1 };
      ROUTES.forEach((c) => {
        const [a, b] = GROUPS[c.g];
        if (sp > a + (b - a) * (c.idx * 0.35 + 0.4)) hi[c.id] = 1;
      });
      for (const { id, rings } of MAP) {
        const h = hi[id];
        ctx.lineWidth = h ? 1.2 : 0.8;
        ctx.strokeStyle = h ? "rgba(170,198,255,.95)" : "rgba(120,150,220,.5)";
        ctx.fillStyle =
          id === 566
            ? "rgba(143,176,255,.35)"
            : h
              ? "rgba(143,176,255,.12)"
              : "rgba(143,176,255,.05)";
        for (const ring of rings) {
          let all = true,
            on = false;
          ctx.beginPath();
          for (const [lo, la] of ring) {
            const q = P(la, lo);
            if (q.z > 0) {
              on ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
              on = true;
            } else {
              on = false;
              all = false;
            }
          }
          if (all) {
            ctx.closePath();
            ctx.fill();
          }
          ctx.stroke();
        }
      }

      // Abuja pulse
      const pulse = (now % 2400) / 2400,
        hq = P(...HOME);
      if (hq.z > 0) {
        ctx.strokeStyle = `rgba(143,176,255,${(1 - pulse) * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hq.x, hq.y, 4 + pulse * 18, 0, 7);
        ctx.stroke();
        ctx.font = "10px Inter Tight, sans-serif";
        ctx.fillStyle = "rgba(232,238,252,.8)";
        ctx.fillText("ABUJA", hq.x + 10, hq.y + 3);
      }

      // routes + planes
      ROUTES.forEach((c, i) => {
        const [a, b] = GROUPS[c.g],
          s0 = a + (b - a) * c.idx * 0.35,
          e0 = s0 + (b - a) * 0.65;
        const tau = sm((sp - s0) / (e0 - s0));
        if (tau <= 0) return;
        ctx.beginPath();
        let on = false;
        for (let k = 0; k <= 60; k++) {
          const t = (k / 60) * tau,
            [la, lo, r] = arc(HOME, c.p, t),
            q = P(la, lo, r);
          if (q.v) {
            on ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
            on = true;
          } else on = false;
        }
        ctx.strokeStyle = "rgba(200,220,255,.9)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        const pt = tau < 1 ? tau : (now * 0.00012 + i * 0.17) % 1;
        const a1 = arc(HOME, c.p, pt),
          a2 = arc(HOME, c.p, Math.min(1, pt + 0.01));
        const q1 = P(a1[0], a1[1], a1[2]),
          q2 = P(a2[0], a2[1], a2[2]);
        if (q1.v) plane(q1.x, q1.y, Math.atan2(q2.y - q1.y, q2.x - q1.x));
        if (tau >= 1) {
          const d = P(...c.p);
          if (d.z > 0) {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc(d.x, d.y, 2.2, 0, 7);
            ctx.fill();
            ctx.font = "10px Inter Tight, sans-serif";
            ctx.fillStyle = "rgba(232,238,252,.75)";
            ctx.fillText(c.n.toUpperCase(), d.x + 8, d.y + 3);
          }
        }
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [progress]);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
