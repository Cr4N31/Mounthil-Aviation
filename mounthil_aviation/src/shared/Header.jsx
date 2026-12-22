import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";

const serviceLinks = [
  { name: "Aircraft Management", hash: "aircraft-management" },
  { name: "Aircraft Charter", hash: "aircraft-charter" },
  { name: "Medical Evacuation", hash: "medical-evacuation" },
  { name: "Crew Recruitment", hash: "crew-recruitment" },
  { name: "Aviation Consultancy", hash: "aviation-consultancy" },
];

const navLinks = [
  { name: "Fleet", to: "#fleet" },
  { name: "Services", to: "#about" },
  { name: "Contact", to: "#contact" },
];

// Everything in the bar is pure white so "difference" can invert it cleanly
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

const pill = `h-10 items-center justify-center rounded-full border border-white/40 text-[13px] text-white transition-colors hover:border-white ${focusRing}`;

const navClass = ({ isActive }) =>
  `inline-flex items-center gap-1 py-2 text-[13px] text-white transition-opacity hover:opacity-100 ${focusRing} ${
    isActive ? "opacity-100" : "opacity-80"
  }`;

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [anchor, setAnchor] = useState({ top: 0, left: 0 });
  const firstServiceRef = useRef(null);
  const { pathname, hash } = useLocation();
  const isHome = pathname === "/";

  // Close menus after navigating
  useEffect(() => {
    setMenuOpen(false);
    setServicesOpen(false);
  }, [pathname, hash]);

  // The dropdown lives outside the blended header, so we position it by hand
  const openServices = (e) => {
    const { bottom, left } = e.currentTarget.getBoundingClientRect();
    setAnchor({ top: bottom, left });
    setServicesOpen(true);
  };

  const position = isHome ? "fixed inset-x-0" : "sticky";
  // An open mobile menu is the one time the bar needs a solid background
  const surface = menuOpen ? "bg-[#040816]" : "mix-blend-difference";

  return (
    <>
      <header className={`${position} top-0 z-50 ${surface}`}>
        <div className="mx-auto grid h-[68px] max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 md:px-10">
          <div className="justify-self-start">
            <nav className="hidden items-center gap-6 md:flex">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={navClass}
                  onMouseEnter={link.children ? openServices : undefined}
                  onMouseLeave={
                    link.children ? () => setServicesOpen(false) : undefined
                  }
                  onFocus={
                    link.children ? openServices : () => setServicesOpen(false)
                  }
                  onKeyDown={
                    link.children
                      ? (e) => {
                          if (e.key === "Escape") setServicesOpen(false);
                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            firstServiceRef.current?.focus();
                          }
                        }
                      : undefined
                  }
                >
                  {link.name}
                  {link.children && (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="-ml-2 p-2 text-white md:hidden"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>

          <Link
            to="/"
            aria-label="Mounthill home"
            className="pl-[0.4em] text-lg font-normal uppercase tracking-[0.4em] text-white md:text-xl"
            style={{ fontFamily: '"Times New Roman", Tinos, serif' }}
          >
            Mounthill
          </Link>

          <div className="flex items-center gap-2.5 justify-self-end">
            {/* Visual only until you add language switching */}
            <button
              type="button"
              className={`${pill} hidden w-14 font-semibold md:inline-flex`}
            >
              EN
            </button>
            <Link
              to="/contact"
              className={`${pill} hidden px-5 md:inline-flex`}
            >
              Book a flight
            </Link>
          </div>
        </div>

        {menuOpen && (
          <nav className="max-h-[calc(100dvh-68px)] overflow-y-auto px-5 pb-6 md:hidden">
            {navLinks.map((link) => (
              <div key={link.to}>
                <NavLink to={link.to} className={navClass}>
                  {link.name}
                </NavLink>
                {link.children && (
                  <div className="mb-1 ml-1 border-l border-white/20 pl-4">
                    {link.children.map((child) => (
                      <Link
                        key={child.hash}
                        to={`/services#${child.hash}`}
                        className="block py-2 text-[13px] text-slate-400 hover:text-white"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link to="/contact" className={`${pill} mt-4 flex w-full`}>
              Book a flight
            </Link>
          </nav>
        )}
      </header>

      {servicesOpen && (
        <div
          className="fixed z-50 hidden w-60 pt-3 md:block"
          style={anchor}
          onMouseEnter={() => setServicesOpen(true)}
          onMouseLeave={() => setServicesOpen(false)}
          onFocus={() => setServicesOpen(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
              setServicesOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setServicesOpen(false);
          }}
        >
          <div className="rounded-2xl border border-white/15 bg-[#070c1f] p-2">
            {serviceLinks.map((service, i) => (
              <Link
                key={service.hash}
                ref={i === 0 ? firstServiceRef : undefined}
                to={`/services#${service.hash}`}
                className={`block rounded-xl px-3 py-2.5 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white ${focusRing}`}
              >
                {service.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default Header;
