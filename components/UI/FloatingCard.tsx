"use client";

import { motion } from "framer-motion";

interface Project {
  id: number;
  title: string;
  tag: string;
  description: string;
  tech: string[];
  href?: string;
}

export default function FloatingCard({
  project,
  index,
  visible,
}: {
  project: Project;
  index: number;
  visible: boolean;
}) {
  return (
    <motion.div
      className="float-card glass"
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{
        opacity: visible ? 1 : 0,
        y: visible ? 0 : 30,
        scale: visible ? 1 : 0.96,
      }}
      transition={{
        delay: index * 0.12,
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => project.href && window.open(project.href, "_blank")}
      style={{ cursor: project.href ? "pointer" : "default" }}
    >
      <div className="card-tag">{project.tag}</div>
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <div className="card-tech">
        {project.tech.map((t) => (
          <span key={t} className="tech-chip">
            {t}
          </span>
        ))}
      </div>
    </motion.div>
  );
}
