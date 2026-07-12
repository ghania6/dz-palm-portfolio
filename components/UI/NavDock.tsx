"use client";

import { motion } from "framer-motion";

const LINKS = [
  { href: "#hero",    label: "Home"    },
  { href: "#about",   label: "About"   },
  { href: "#work",    label: "Work"    },
  { href: "#contact", label: "Contact" },
];

export default function NavDock({ scrollTo }: { scrollTo: (section: string) => void }) {
  return (
    <motion.nav
      className="nav-dock glass"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 2.0, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <a href="#" className="nav-logo" onClick={(e) => { e.preventDefault(); scrollTo("hero"); }}>
        dz.palm
      </a>
      {LINKS.slice(1).map((link) => (
        <a
          key={link.href}
          href={link.href}
          onClick={(e) => {
            e.preventDefault();
            scrollTo(link.href.slice(1));
          }}
        >
          {link.label}
        </a>
      ))}
    </motion.nav>
  );
}
