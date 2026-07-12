"use client";

import { motion, AnimatePresence } from "framer-motion";
import FloatingCard from "./FloatingCard";

const PROJECTS = [
  {
    id: 1,
    title: "Thermal Anti-Gravity Engine",
    tag: "WebGL · GLSL",
    description:
      "A real-time particle simulation engine with spectral heat-map shading and zero-gravity physics, running entirely on the GPU.",
    tech: ["Three.js", "GLSL", "R3F", "WebGL"],
  },
  {
    id: 2,
    title: "Atelier Boutique Platform",
    tag: "E-commerce · Luxury",
    description:
      "A high-fidelity RTL/LTR bilingual luxury e-commerce platform with cinematic product reveals and Supabase real-time backend.",
    tech: ["Next.js", "Supabase", "Framer Motion", "i18n"],
  },
  {
    id: 3,
    title: "Executive Command Center",
    tag: "Dashboard · Admin",
    description:
      "A gold-themed administrative dashboard with real-time order management, inventory vault, and proof ledger system.",
    tech: ["React", "Supabase", "Realtime", "Charts"],
  },
  {
    id: 4,
    title: "Sovereign Identity System",
    tag: "Design System",
    description:
      "A multi-mode Arabic-first design system supporting Ivory Luxury and Obsidian dark themes with full RTL flow.",
    tech: ["CSS", "Tokens", "Figma", "Arabic"],
  },
];

const SKILLS = [
  "Three.js", "React Three Fiber", "GLSL Shaders", "WebGL",
  "Next.js 14", "TypeScript", "Framer Motion", "Supabase",
  "Node.js", "PostgreSQL", "Arabic i18n", "RTL Systems",
  "Figma", "Design Systems", "Creative Direction",
];

interface SectionPanelProps {
  section: "about" | "work" | "contact";
  visible: boolean;
}

export default function SectionPanel({ section, visible }: SectionPanelProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`section-panel ${visible ? "active" : ""}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="section-inner">
            {section === "about" && <AboutSection />}
            {section === "work"  && <WorkSection  />}
            {section === "contact" && <ContactSection />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── About ─── */
function AboutSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">01 / About</p>
      <h2 className="section-title">
        Designing at the<br />
        <span className="text-gradient-thermal">edge of the possible.</span>
      </h2>
      <p className="section-body">
        I am dz.palm — a Creative Technologist specialising in immersive 3D experiences,
        bespoke design systems, and full-stack Arabic-first platforms. I work where design
        thinking meets raw GPU power.
      </p>
      <p className="section-body" style={{ marginTop: -24 }}>
        Five years building for luxury e-commerce, cultural institutions, and deep-tech
        start-ups across the GCC and EU. Every pixel is intentional. Every shader is earned.
      </p>
      <div className="skill-grid">
        {SKILLS.map((s) => (
          <motion.span
            key={s}
            className="skill-chip glass"
            whileHover={{ borderColor: "rgba(0,191,255,0.6)", color: "#00BFFF" }}
            style={{ color: "var(--text-muted)" }}
          >
            {s}
          </motion.span>
        ))}
      </div>
    </motion.div>
  );
}

/* ─── Work ─── */
function WorkSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">02 / Work</p>
      <h2 className="section-title">
        Selected<br />
        <span className="text-gradient-thermal">Projects</span>
      </h2>
      <div className="work-grid">
        {PROJECTS.map((p, i) => (
          <FloatingCard key={p.id} project={p} index={i} visible />
        ))}
      </div>
    </motion.div>
  );
}

/* ─── Contact ─── */
function ContactSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">03 / Contact</p>
      <h2 className="section-title">
        Let&apos;s build<br />
        <span className="text-gradient-thermal">something rare.</span>
      </h2>
      <p className="section-body">
        Open to select projects, collaborations, and extraordinary briefs.
        Zero-gravity, full commitment.
      </p>
      <form
        className="contact-form"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="form-field">
          <label htmlFor="name">Name</label>
          <input id="name" type="text" placeholder="Your name" />
        </div>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" placeholder="your@email.com" />
        </div>
        <div className="form-field">
          <label htmlFor="message">Message</label>
          <textarea id="message" rows={4} placeholder="Describe your project…" />
        </div>
        <motion.button
          type="submit"
          className="btn-thermal"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          style={{ alignSelf: "flex-start" }}
        >
          Transmit →
        </motion.button>
      </form>
    </motion.div>
  );
}
