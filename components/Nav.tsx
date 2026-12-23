"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { sound } from "@/lib/sound";
import { Icon } from "./Icon";
import { Trail } from "./Trail";

const links = [
  { href: "/#builds", label: "Builds" },
  { href: "/lab", label: "Lab" },
  { href: "/resume", label: "Resume" },
];

function ThemeButton() {
  const flip = (e: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const dark =
      root.dataset.theme === "dark" ||
      (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const apply = () => {
      root.dataset.theme = dark ? "light" : "dark";
      try {
        localStorage.setItem("theme", root.dataset.theme);
      } catch {}
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    const b = e.currentTarget.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-wipe");
    const t = document.startViewTransition(apply);
    t.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 620, easing: "cubic-bezier(.6,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
    t.finished.finally(() => root.classList.remove("theme-wipe"));
  };
  return (
    <button type="button" className="round theme" onClick={flip} aria-label="Switch between light and dark">
      <Icon name="sun" />
      <Icon name="moon" />
    </button>
  );
}

function SoundButton() {
  const [on, setOn] = useState(false);
  // A film with its own music turns this off.
  useEffect(() => {
    const off = () => setOn(false);
    addEventListener("hush", off);
    return () => removeEventListener("hush", off);
  }, []);
  return (
    <button
      type="button"
      className="round"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Sound on" : "Sound off"}
      onClick={() => setOn(sound.toggle())}
    >
      <Icon name={on ? "sound" : "mute"} />
    </button>
  );
}

export function Nav() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const wide = matchMedia("(min-width: 760px)");
    const close = () => setOpen(false);
    document.documentElement.classList.add("locked");
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      document.documentElement.classList.remove("locked");
      removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <header className="nav" data-open={open} data-home={path === "/"}>
      <div className="wrap nav-bar">
        <Link href="/" className="logo" aria-label="imtiazx, home">
          imtiaz<span>x</span>
        </Link>
        <Trail />
        <nav id="site-menu" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href || (l.label === "Builds" && path.startsWith("/work")) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          <a className="nav-cta" href="#hello" onClick={() => setOpen(false)}>
            Hello
          </a>
        </nav>
        <SoundButton />
        <ThemeButton />
        <button
          ref={button}
          type="button"
          className="round burger"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
}
