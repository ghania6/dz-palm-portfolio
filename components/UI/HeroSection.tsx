"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, type Variants } from "framer-motion";

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const text = "dz.palm";

  useEffect(() => {
    if (!containerRef.current) return;

    gsap.to(containerRef.current, {
      y: "30vh", 
      ease: "none",
      scrollTrigger: {
        trigger: document.body,
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  }, []);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.5,
      },
    },
  };

  const childVariants: Variants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 0.05,
      y: 0,
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
    },
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
      <motion.div
        ref={containerRef}
        className="text-[25vw] font-bold leading-none select-none text-transparent flex"
        style={{
          fontFamily: "'Syne', 'Space Grotesk', sans-serif",
          WebkitTextStroke: "2px rgba(255, 255, 255, 0.8)",
          whiteSpace: "nowrap",
        }}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {text.split("").map((char, index) => (
          <motion.span key={index} variants={childVariants} style={{ display: 'inline-block' }}>
            {char}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}
