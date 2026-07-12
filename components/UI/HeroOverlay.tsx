"use client";

import { motion, type Variants } from "framer-motion";

const WORD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08 + 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  }),
};

const words = ["Thermal", "Anti-Gravity"];

export default function HeroOverlay({ visible }: { visible: boolean }) {
  return (
    <div className="hero-overlay" style={{ pointerEvents: visible ? "none" : "none" }}>
      {/* Live badge */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: visible ? 1 : 0, x: visible ? 0 : -20 }}
        transition={{ delay: 1.6, duration: 0.6 }}
        className="hero-badge glass"
        style={{ marginBottom: 24, width: "fit-content" }}
      >
        Available for work · 2026
      </motion.div>

      {/* Name */}
      <motion.h1
        className="hero-name"
        initial="hidden"
        animate={visible ? "visible" : "hidden"}
      >
        {["dz", ".palm"].map((word, i) => (
          <motion.span
            key={word}
            custom={i}
            variants={WORD_VARIANTS}
            style={{ display: "inline-block", marginRight: i === 0 ? "0.04em" : 0 }}
            className={i === 1 ? "text-gradient-thermal" : ""}
          >
            {word}
          </motion.span>
        ))}
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        className="hero-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ delay: 1.0, duration: 0.8 }}
      >
        Creative Technologist · 3D / Interaction / Systems
      </motion.p>

      {/* Concept label */}
      <motion.div
        style={{ display: "flex", gap: 16, flexWrap: "wrap" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ delay: 1.4, duration: 0.6 }}
      >
        {["Three.js", "GLSL", "React", "Motion"].map((tag) => (
          <span key={tag} className="tech-chip">
            {tag}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
