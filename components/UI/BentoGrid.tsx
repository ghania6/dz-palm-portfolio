"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

interface BentoItem {
  id: number;
  title: string;
  tag: string;
  description: string;
  span: string; // e.g., "col-span-2 row-span-2", "col-span-1 row-span-1"
}

const ITEMS: BentoItem[] = [
  {
    id: 1,
    title: "Thermal Anti-Gravity Engine",
    tag: "WebGL · GLSL",
    description: "Real-time particle simulation with spectral heat-map shading and zero-gravity physics.",
    span: "col-span-1 md:col-span-2 row-span-1 md:row-span-2",
  },
  {
    id: 2,
    title: "Atelier Boutique",
    tag: "Luxury · E-comm",
    description: "High-fidelity RTL/LTR bilingual luxury platform with cinematic reveals.",
    span: "col-span-1 row-span-1",
  },
  {
    id: 3,
    title: "Executive Command Center",
    tag: "Dashboard",
    description: "Gold-themed admin dashboard with real-time management.",
    span: "col-span-1 row-span-1",
  },
  {
    id: 4,
    title: "Sovereign Identity",
    tag: "Design System",
    description: "Multi-mode Arabic-first design system supporting Ivory & Obsidian themes.",
    span: "col-span-1 md:col-span-2 row-span-1",
  },
];

export default function BentoGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 auto-rows-[220px] w-full max-w-6xl mx-auto">
      {ITEMS.map((item, index) => (
        <motion.div
          key={item.id}
          className={`glass-strong relative group overflow-hidden p-8 flex flex-col justify-between ${item.span}`}
          data-magnetic
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Hover Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--base)]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          <div className="relative z-10 flex justify-between items-start">
            <span className="card-tag">{item.tag}</span>
            <div className="opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
              <ArrowUpRight className="w-5 h-5 text-[var(--base)]" />
            </div>
          </div>

          <div className="relative z-10 mt-auto">
            <h3 className="text-xl md:text-2xl font-bold mb-2 tracking-tight">
              {item.title}
            </h3>
            <p className="text-sm text-[var(--text-muted)] max-w-md">
              {item.description}
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
