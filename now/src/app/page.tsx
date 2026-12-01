import type { Metadata } from "next";
import Hero from "./components/Hero";
import HomeHighlights from "./components/HomeHighlights";
import HomeBackground from "./components/HomeBackground";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import { Analytics } from "@vercel/analytics/next"
import { faLinkedinIn, faGithub, faXTwitter, faYoutube } from "@fortawesome/free-brands-svg-icons";

export const metadata: Metadata = {
  title: "Home",
};

export default function Home() {
  return (
    <main className="relative flex-1 flex flex-col overflow-hidden pb-32 md:pb-28 min-h-screen">
      <HomeBackground quality="lite" />
      <div className="page-scale relative z-10 flex-1 w-full flex flex-col pt-24 md:pt-28 pb-4">
        <Hero />
        <HomeHighlights />
      </div>
      <Analytics />
      <footer className="fixed bottom-6 inset-x-6 lg:inset-x-8 z-20 pointer-events-none">
        <div className="w-full flex flex-col md:flex-row items-center md:items-end justify-between gap-5 text-center md:text-left">

          <div className="pointer-events-auto hidden md:flex [zoom:0.9] bg-[var(--site-surface)] backdrop-blur-xl border border-[var(--site-border)] shadow-[0_4px_18px_0_rgba(6,95,70,0.06)] rounded-2xl p-3.5 md:px-5 flex-col items-start gap-0.5 transition-colors duration-300 hover:bg-[var(--site-surface-strong)]">
            <p className="font-bold text-xs md:text-sm tracking-wide" style={{ color: 'var(--site-foreground)' }}>Aluru Bala Karthikeya</p>
            <p className="text-[10px] uppercase font-semibold text-[var(--site-accent)] tracking-wider">© 2026 Rights Reserved</p>
          </div>

          <div className="pointer-events-auto hidden md:flex [zoom:0.9] bg-[var(--site-surface)] backdrop-blur-xl border border-[var(--site-border)] shadow-[0_4px_18px_0_rgba(6,95,70,0.06)] rounded-2xl p-2.5 px-4 flex-col gap-1.5 items-end transition-colors duration-300 hover:bg-[var(--site-surface-strong)]">
            <p className="font-bold text-sm tracking-wide" style={{ color: 'var(--site-foreground)' }}>My Socials</p>
            <div className="flex gap-4 md:gap-5 justify-center md:justify-end">
              <a
                className="transition-all hover:text-white hover:-translate-y-1"
                style={{ color: 'var(--site-muted)' }}
                href="mailto:alurubalakarthikeya@gmail.com"
                aria-label="Email"
              >
                <FontAwesomeIcon icon={faEnvelope} className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>
              <a
                className="transition-all hover:text-white hover:-translate-y-1"
                style={{ color: 'var(--site-muted)' }}
                href="https://linkedin.com/in/alurubalakarthikeya"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
              >
                <FontAwesomeIcon icon={faLinkedinIn} className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>
              <a
                className="transition-all hover:text-white hover:-translate-y-1"
                style={{ color: 'var(--site-muted)' }}
                href="https://github.com/alurubalakarthikeya"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
              >
                <FontAwesomeIcon icon={faGithub} className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>
              <a
                className="transition-all hover:text-white hover:-translate-y-1"
                style={{ color: 'var(--site-muted)' }}
                href="https://x.com/abalakarthikeya"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
              >
                <FontAwesomeIcon icon={faXTwitter} className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>
              <a
                className="transition-all hover:text-white hover:-translate-y-1"
                style={{ color: 'var(--site-muted)' }}
                href="https://youtube.com/@cartyk"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
              >
                <FontAwesomeIcon icon={faYoutube} className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
