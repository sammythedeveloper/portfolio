"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Moon, Menu, X } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav-data";

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

type BubbleProps = {
  name: string;
  index: number;
  isActive: boolean;
  isDark: boolean;
  onSelect: () => void;
};

function Bubble({ name, index, isActive, isDark, onSelect }: BubbleProps) {
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  // Small at the top, larger further down
  const size = 20 + index * 8;
  // Each bubble drifts on its own timing so the column never moves in step
  const duration = 5 + (index % 3) * 1.5;

  // Drift stops while hovered so the bubble holds still under the cursor
  const drifting = !reduceMotion && !hovered;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={name}
      aria-current={isActive ? "location" : undefined}
      className="group relative flex items-center justify-center"
      style={{ width: size, height: size }}
      animate={drifting ? { y: [0, -10, 0], x: [0, 5, 0] } : { y: 0, x: 0 }}
      transition={
        drifting
          ? {
              duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: index * 0.6,
            }
          : { type: "spring", stiffness: 400, damping: 22 }
      }
      whileHover={{ scale: 1.35 }}
      whileTap={{ scale: 0.9 }}
    >
      <motion.span
        className={`relative block h-full w-full overflow-hidden rounded-full ${
          isActive
            ? "ring-2 ring-text-main/60 ring-offset-2 ring-offset-second-base"
            : ""
        }`}
        animate={{
          boxShadow: hovered
            ? "0 6px 18px rgba(0,0,0,0.18)"
            : "0 0 0 rgba(0,0,0,0)",
        }}
        transition={{ duration: 0.25 }}
      >
        {/* Sun (light mode) */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full transition-opacity duration-700 ${
            isDark ? "opacity-0" : "opacity-100"
          }`}
          style={{
            background:
              "radial-gradient(circle at 32% 28%, #fff8cf 0%, #ffd43b 30%, #ff9f1c 65%, #e8730c 100%)",
            boxShadow:
              "inset -3px -4px 8px rgba(170, 70, 0, 0.35), 0 0 14px rgba(255, 170, 40, 0.5)",
          }}
        />

        {/* Moon (dark mode) */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full transition-opacity duration-700 ${
            isDark ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(circle at 32% 28%, #ffffff 0%, #e8ebf4 38%, #bcc4d8 78%, #949db8 100%)",
            boxShadow:
              "inset -3px -4px 8px rgba(20, 25, 55, 0.45), 0 0 12px rgba(190, 205, 255, 0.35)",
          }}
        >
          <span className="absolute left-[22%] top-[30%] h-[22%] w-[22%] rounded-full bg-[#8c95b0]/35" />
          <span className="absolute left-[55%] top-[55%] h-[16%] w-[16%] rounded-full bg-[#8c95b0]/30" />
          <span className="absolute left-[36%] top-[66%] h-[10%] w-[10%] rounded-full bg-[#8c95b0]/25" />
        </span>
      </motion.span>

      {/* Name pops out on hover or keyboard focus */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={
          hovered
            ? { opacity: 1, x: 0, scale: 1 }
            : { opacity: 0, x: 8, scale: 0.85 }
        }
        transition={{ type: "spring", stiffness: 500, damping: 25 }}
        className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full border border-text-main/10 bg-second-base px-3 py-1.5 text-[12px] font-medium uppercase tracking-[0.14em] text-text-main"
        style={{ originX: 1, originY: 0.5 }}
      >
        {name}
      </motion.span>
    </motion.button>
  );
}

export default function SidebarNav() {
  const [active, setActive] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const pathname = usePathname();
  const router = useRouter();

  const switchSoundRef = useRef<HTMLAudioElement | null>(null);

  // Load the switch sound once
  useEffect(() => {
    const sound = new Audio("/sound/sound.mp3");
    sound.preload = "auto";
    switchSoundRef.current = sound;

    return () => {
      sound.pause();
      switchSoundRef.current = null;
    };
  }, []);

  // Track which section is in view
  // Track which homepage section is in view
  useEffect(() => {
    if (pathname !== "/") return;

    const sections = NAV_ITEMS.filter((item) => "id" in item)
      .map((item) => document.getElementById(item.id))
      .filter(Boolean) as HTMLElement[];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]) setActive(visible[0].target.id);
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0.1, 0.25, 0.5, 0.75],
      }
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [pathname]);

  // Close on Escape
  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const toggleTheme = () => {
    const sound = switchSoundRef.current;

    if (sound) {
      sound.currentTime = 0;
      void sound.play().catch((error) => {
        console.error("Switch sound playback failed:", error);
      });
    }

    setTheme(isDark ? "light" : "dark");
  };

  const isDark = resolvedTheme === "dark";
  const navigateTo = (item: (typeof NAV_ITEMS)[number]) => {
    setMenuOpen(false);

    if ("href" in item) {
      router.push(item.href);
      return;
    }

    if (pathname !== "/") {
      router.push(`/#${item.id}`);
      return;
    }

    scrollTo(item.id);
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50"
      >
        <div className="flex h-20 items-center justify-end px-6">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              disabled={!mounted}
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              className="flex h-9 w-9 items-center justify-center rounded-full text-text-muted transition hover:text-text-main disabled:opacity-0"
            >
              {mounted &&
                (isDark ? (
                  <Sun size={16} strokeWidth={1.6} />
                ) : (
                  <Moon size={16} strokeWidth={1.6} />
                ))}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="flex h-9 w-9 items-center justify-center rounded-full text-text-main transition hover:bg-text-main/5 md:hidden"
            >
              {menuOpen ? (
                <X size={20} strokeWidth={1.6} />
              ) : (
                <Menu size={20} strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>
      </motion.header>

      <nav
        aria-label="Section navigation"
        className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-5 md:flex"
      >
        {NAV_ITEMS.map((item, index) => (
          <Bubble
            key={"id" in item ? item.id : item.href}
            name={item.name}
            index={index}
            isActive={
              "href" in item
                ? pathname === item.href
                : pathname === "/" && active === item.id
            }
            isDark={mounted && isDark}
            onSelect={() => navigateTo(item)}
          />
        ))}
      </nav>

      {/* Mobile menu: a sibling of the header, so its blur sees the page */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile section navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-x-0 bottom-0 top-24 z-40 overflow-y-auto bg-second-base/60 backdrop-blur-2xl backdrop-saturate-150 md:hidden"
            style={{
              WebkitBackdropFilter: "blur(24px) saturate(150%)",
            }}
          >
            <ul className="flex flex-col px-6 pt-2">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  "href" in item
                    ? pathname === item.href
                    : pathname === "/" && active === item.id;

                return (
                  <li
                    key={"id" in item ? item.id : item.href}
                    className="border-b border-text-main/10 last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => navigateTo(item)}
                      className={`flex w-full items-center justify-between py-5 text-left text-3xl transition-colors ${
                        isActive ? "text-text-main" : "text-text-muted"
                      }`}
                      style={{
                        fontFamily:
                          "var(--font-instrument-serif), Georgia, serif",
                      }}
                    >
                      {item.name}
                      {isActive && <span className="h-px w-8 bg-text-main" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
