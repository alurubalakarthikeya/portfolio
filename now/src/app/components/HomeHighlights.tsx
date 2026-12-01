"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faArrowUpRightFromSquare,
  faCode,
  faGraduationCap,
  faInfinity,
  faLaptopCode,
  faLayerGroup,
  faRobot,
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import bush from "../assets/forest assets/pixelated_bush_v2.png";

const skills = [
  { label: "Development", icon: faCode },
  { label: "ServiceNow", icon: faLayerGroup },
  { label: "DevOps", icon: faInfinity },
  { label: "AI & Tools", icon: faWandMagicSparkles },
];

const featuredProjects = [
  {
    name: "Soulink",
    description: "Smart Emotional AI Diary",
    href: "/work",
    icon: faLaptopCode,
  },
  {
    name: "CampusNow",
    description: "University Management App",
    href: "/work#campusnow",
    icon: faGraduationCap,
  },
  {
    name: "QWalT.AI",
    description: "Quality & Workflow AI Chatbot",
    href: "/work",
    icon: faRobot,
  },
];

export default function HomeHighlights() {
  return (
    <section id="highlights" className="relative z-10 w-full max-w-[76rem] mx-auto px-6 md:px-10 lg:px-12 mt-4 md:mt-5 scroll-mt-28">
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[0.88fr_1.12fr]">

        {/* What I Do */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[1.4rem] border border-[var(--site-border)] bg-[var(--site-surface)] backdrop-blur-xl p-3.5 md:p-4 shadow-[0_6px_20px_rgba(6,95,70,0.05)]"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="font-doto text-xl md:text-2xl leading-none text-[#10b981]" aria-hidden="true">+</span>
            <h2 className="text-sm md:text-base font-extrabold font-headline tracking-tight" style={{ color: 'var(--site-foreground)' }}>
              What I Do
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 md:gap-3">
            {skills.map((skill) => (
              <div
                key={skill.label}
                className="group flex h-[84px] md:h-[96px] flex-col items-center justify-center gap-2 rounded-[0.95rem] border border-[#10b981]/20 bg-[var(--site-card-bg)] px-2 text-center backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10b981]/45 hover:bg-[var(--site-card-bg-strong)]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-[0.55rem] bg-[var(--site-accent-soft)] ring-1 ring-[#10b981]/25 transition-colors group-hover:bg-[var(--site-accent-ghost)]">
                  <FontAwesomeIcon icon={skill.icon} className="h-4 w-4 text-[#10b981]" aria-hidden="true" />
                </span>
                <p className="text-[11px] md:text-xs font-bold leading-tight" style={{ color: 'var(--site-foreground)' }}>
                  {skill.label}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Featured Projects */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, delay: 0.08, ease: "easeOut" }}
          className="rounded-[1.4rem] border border-[var(--site-border)] bg-[var(--site-surface)] backdrop-blur-xl p-3.5 md:p-4 shadow-[0_6px_20px_rgba(6,95,70,0.05)]"
        >
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="font-doto text-xl md:text-2xl leading-none text-[#10b981]" aria-hidden="true">+</span>
              <h2 className="text-sm md:text-base font-extrabold font-headline tracking-tight" style={{ color: 'var(--site-foreground)' }}>
                Featured Projects
              </h2>
            </div>
            <Link
              href="/work"
              className="group inline-flex items-center gap-1.5 text-[11px] md:text-xs font-bold text-[#10b981] hover:text-[#059669] transition-colors"
            >
              View All
              <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 md:gap-3">
            {featuredProjects.map((project) => (
              <Link
                key={project.name}
                href={project.href}
                className="group relative overflow-hidden rounded-[0.95rem] border border-[var(--site-border)] bg-[var(--site-card-bg)] p-3.5 pb-5 min-h-[104px] md:min-h-[112px] flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10b981]/35"
              >
                <div className="flex items-start justify-between">
                  <FontAwesomeIcon icon={project.icon} className="h-5 w-5 md:h-6 md:w-6 text-[#10b981]" aria-hidden="true" />
                  <FontAwesomeIcon
                    icon={faArrowUpRightFromSquare}
                    className="h-3 w-3 text-[var(--site-muted)] transition-colors group-hover:text-[#10b981]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-3 text-sm md:text-[0.95rem] font-extrabold font-headline leading-tight" style={{ color: 'var(--site-foreground)' }}>
                  {project.name}
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug" style={{ color: 'var(--site-muted)' }}>
                  {project.description}
                </p>
                <Image
                  src={bush}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -bottom-1.5 -right-2 w-16 opacity-70 transition-opacity duration-200 group-hover:opacity-90"
                />
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
