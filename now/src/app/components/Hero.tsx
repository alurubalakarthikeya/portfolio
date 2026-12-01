"use client";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCode, faEnvelope, faRocket, faUser } from "@fortawesome/free-solid-svg-icons";
import { faLinkedinIn, faGithub, faXTwitter, faYoutube } from "@fortawesome/free-brands-svg-icons";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  href: string;
  target?: string;
  rel?: string;
  download?: string;
}

function CasinoNumber({ value, suffix = "", decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frameId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(value * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(frameId);
  }, [value]);

  const formatted = displayValue.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  return (
    <span className="inline-flex items-end tabular-nums leading-none">
      <span>{formatted}</span>
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}

function MagneticButton({ children, className, href, target, rel, download }: MagneticButtonProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseX = useSpring(x, { stiffness: 150, damping: 15 });
  const mouseY = useSpring(y, { stiffness: 150, damping: 15 });

  function onMouseMove(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(e.clientX - centerX);
    y.set(e.clientY - centerY);
  }

  function onMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      target={target}
      rel={rel}
      download={download}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{ translateX: mouseX, translateY: mouseY }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.a>
  );
}

export default function Hero() {
  const stats = [
    { value: 10, suffix: "+", label: "Deployed Projects", icon: faRocket },
    { value: 2000, suffix: "+", label: "GitHub Contributions", icon: faGithub },
    { value: 26, suffix: "K+", label: "@LinkedIn", icon: faLinkedinIn },
    { value: 128, suffix: "", label: "LeetCode Solves", icon: faCode },
  ];

  const socials = [
    { label: "Email", href: "mailto:alurubalakarthikeya@gmail.com", icon: faEnvelope },
    { label: "LinkedIn", href: "https://linkedin.com/in/alurubalakarthikeya", icon: faLinkedinIn },
    { label: "GitHub", href: "https://github.com/alurubalakarthikeya", icon: faGithub },
    { label: "X", href: "https://x.com/abalakarthikeya", icon: faXTwitter },
    { label: "YouTube", href: "https://youtube.com/@cartyk", icon: faYoutube },
  ];

  return (
    <section id="hero" className="relative w-full max-w-[76rem] mx-auto px-6 md:px-10 lg:px-12 scroll-mt-28">

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-start">

        {/* Left column: intro copy + CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-10 max-w-[36rem] text-left"
        >
          <p
            className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.26em] md:tracking-[0.3em]"
            style={{ color: 'var(--site-muted-strong)' }}
          >
            DevOps &amp; ServiceNow Developer
          </p>

          <h1
            className="mt-3 text-[2.2rem] leading-[1.04] sm:text-[3.15rem] md:text-[3.6rem] lg:text-[3.95rem] font-extrabold font-headline tracking-tighter"
            style={{ color: 'var(--site-foreground)' }}
          >
            Hi. I&apos;m Karthikeya&nbsp;
            <span className="rubber-spin-dot relative inline-block align-middle w-[0.8em] h-[0.8em] text-[#10b981]" aria-hidden="true">
              <span className="absolute inset-0 flex items-center justify-center font-doto text-[0.82em] font-extrabold leading-none">+</span>
            </span>
          </h1>

          <p className="mt-2 text-2xl sm:text-[1.7rem] md:text-[1.95rem] font-extrabold font-headline tracking-tight text-[#10b981]">
            DevOps &amp; ServiceNow Developer
          </p>

          <p
            className="mt-3 max-w-[30rem] text-sm md:text-base font-body leading-relaxed font-medium"
            style={{ color: 'var(--site-muted-strong)' }}
          >
            I turn ideas into production-ready applications through automation, thoughtful design, and modern development.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 md:gap-4">
            <MagneticButton
              href="/work"
              className="group relative inline-flex items-center gap-2.5 bg-[#10b981] text-white px-7 py-3.5 md:px-8 md:py-4 rounded-full font-headline font-bold text-sm md:text-base shadow-[0_6px_0_#059669] hover:shadow-[0_9px_0_#059669] active:translate-y-0.5 active:shadow-none transition-all duration-200 border border-[#10b981]/45 overflow-hidden"
            >
              <span className="relative z-10">Explore Work</span>
              <FontAwesomeIcon icon={faArrowRight} className="relative z-10 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              <motion.span
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full"
                whileHover={{ x: "200%" }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
              />
            </MagneticButton>

            <MagneticButton
              href="/about"
              className="group inline-flex items-center gap-2.5 bg-[var(--site-surface)] backdrop-blur-xl px-7 py-3.5 md:px-8 md:py-4 rounded-full font-headline font-bold text-sm md:text-base border border-[var(--site-border-strong)] shadow-[0_5px_0_rgba(6,95,70,0.10)] hover:shadow-[0_8px_0_rgba(6,95,70,0.10)] active:translate-y-0.5 active:shadow-none transition-all duration-200"
            >
              <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5 text-[var(--site-foreground)]" aria-hidden="true" />
              <span style={{ color: 'var(--site-foreground)' }}>About Me</span>
            </MagneticButton>
          </div>

          {/* Social links stay reachable on small screens (the footer cards are desktop only) */}
          <div className="md:hidden flex items-center gap-5 mt-6">
            {socials.map((social) => (
              <a
                key={social.label}
                className="transition-colors hover:text-[#10b981]"
                style={{ color: 'var(--site-muted)' }}
                href={social.href}
                target={social.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={social.href.startsWith("mailto:") ? undefined : "noreferrer"}
                aria-label={social.label}
              >
                <FontAwesomeIcon icon={social.icon} className="w-5 h-5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </motion.div>

        {/* Right column: reserved for the pixel-art mountain that sits behind the hero */}
        <div className="hidden lg:block" aria-hidden="true" />
      </div>

      {/* Statistics row */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.22, ease: "easeOut" }}
        className="relative z-10 mt-7 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4"
      >
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.3 + index * 0.07, ease: "easeOut" }}
            whileHover={{ y: -2 }}
            className="flex items-center gap-3 md:gap-4 rounded-[1.25rem] border border-[var(--site-border)] bg-[var(--site-surface)] backdrop-blur-xl px-4 py-3 md:px-5 md:py-3.5 shadow-[0_6px_20px_rgba(6,95,70,0.05)] transition-colors hover:border-[#10b981]/35"
          >
            <FontAwesomeIcon
              icon={stat.icon}
              className="h-5 w-5 md:h-6 md:w-6 shrink-0"
              style={{ color: 'var(--site-foreground)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xl md:text-[1.6rem] font-extrabold leading-none" style={{ color: 'var(--site-foreground)' }}>
                <CasinoNumber value={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-1 text-[8.5px] md:text-[10px] tracking-[0.1em] uppercase font-bold leading-tight" style={{ color: 'var(--site-muted)' }}>
                {stat.label}
              </p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
