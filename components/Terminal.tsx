"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { chips, ideas, replies, unknown } from "@/content/terminal";
import { linkedin } from "@/content/site";
import { bus, respell } from "@/lib/cosmos/bus";
import { BRAIN, FINALE, GALAXY, WORD, setWord } from "@/lib/formations";
import { mess } from "@/lib/loose";
import { sound } from "@/lib/sound";

const shapes: Record<string, number> = {
  brain: BRAIN,
  agents: 3,
  galaxy: GALAXY,
  "1729": 5,
  bell: 1,
  terminal: FINALE,
};
const pages: Record<string, string> = { builds: "/#builds", play: "/#puzzle", lab: "/lab", resume: "/resume", cv: "/resume" };

const spell = (text: string) => {
  setWord(text);
  bus.guest = WORD;
  respell();
};

/** A working command line. The dots beside it do as they are told. */
export function Terminal() {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [ghost, setGhost] = useState(ideas[0]);
  const [reply, setReply] = useState<{ asked: string; said: string } | null>(null);
  const [link, setLink] = useState(false);
  const [past, setPast] = useState<string[]>([]);
  const back = useRef(-1);

  // Types out ideas while nobody is using it.
  useEffect(() => {
    if (value || reply || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    let n = ideas[0].length;
    let step = -1;
    let wait = 22;
    const t = setInterval(() => {
      if (wait-- > 0) return;
      n += step;
      if (n <= 0) {
        i = (i + 1) % ideas.length;
        step = 1;
        wait = 4;
      } else if (n >= ideas[i].length && step > 0) {
        step = -1;
        wait = 26;
      }
      setGhost(ideas[i].slice(0, n));
    }, 75);
    return () => clearInterval(t);
  }, [value, reply]);

  // Scrolling on hands the dots back to the page.
  useEffect(() => {
    let from = scrollY;
    const free = () => {
      if (bus.guest === null) from = scrollY;
      else if (Math.abs(scrollY - from) > innerHeight * 0.22) bus.guest = null;
    };
    addEventListener("scroll", free, { passive: true });
    return () => {
      removeEventListener("scroll", free);
      bus.guest = null;
    };
  }, []);

  const run = (raw: string) => {
    const asked = raw.trim().slice(0, 60);
    const cmd = asked.toLowerCase().replace(/\s+/g, " ");
    if (!cmd) return;
    setPast((p) => [asked, ...p].slice(0, 20));
    back.current = -1;
    setValue("");
    setLink(false);
    sound.tap();
    let said = Object.hasOwn(replies, cmd) ? replies[cmd] : unknown;

    if (cmd === "clear") {
      bus.guest = null;
      setReply(null);
      return;
    }
    if (Object.hasOwn(shapes, cmd)) bus.guest = shapes[cmd];
    else if (/^(say|echo|print) /.test(cmd)) {
      const word = asked.replace(/^\S+\s+/, "").replace(/^["']|["']$/g, "").slice(0, 28);
      spell(word);
      said = `${bus.points.toLocaleString("en")} dots, spelling ${word}.`;
    } else if (cmd === "mess" || cmd.startsWith("rm ")) {
      said = mess() ? replies[cmd === "mess" ? "mess" : "rm -rf /"] : replies.still;
    } else if (/^(sudo )?hire\b/.test(cmd)) {
      spell("hired");
      said = (cmd.startsWith("sudo") ? `${replies.sudo} ` : "") + replies.hire;
      setLink(true);
    } else if (cmd === "stats") {
      const gl = document.documentElement.dataset.engine === "gl";
      said = `${bus.points.toLocaleString("en")} dots, each on its own spring, at ${Math.round(bus.fps)} frames a second. ${
        gl ? "All of it runs on your graphics card." : "No graphics card found, so this is the lightweight version."
      }`;
    } else if (cmd === "theme" || cmd === "dark" || cmd === "light") {
      document.querySelector<HTMLButtonElement>(".theme")?.click();
      said = "Flipped.";
    } else if (Object.hasOwn(pages, cmd)) {
      said = `Opening ${cmd}.`;
      router.push(pages[cmd]);
    } else if (cmd === "hi" || cmd === "hello") {
      spell("hello");
      said = "Hello to you too.";
    }
    setReply({ asked, said });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(value || ghost);
  };

  return (
    <div className="term">
      <div className="term-said" role="log" aria-live="polite">
        {reply && (
          <>
            <p className="term-asked">
              <span aria-hidden="true">&gt; </span>
              {reply.asked}
            </p>
            <p key={reply.said}>
              {reply.said}
              {link && (
                <>
                  {" "}
                  <a href={linkedin} target="_blank" rel="noopener noreferrer">
                    Go to LinkedIn
                  </a>
                </>
              )}
            </p>
          </>
        )}
      </div>
      <form onSubmit={submit} onClick={() => input.current?.focus()}>
        <span className="term-mark" aria-hidden="true">
          &gt;
        </span>
        <span className="term-line">
          <span className="term-text" data-ghost={!value} aria-hidden="true">
            {value || ghost}
          </span>
          <span className="term-cursor" aria-hidden="true" />
          <label className="sr" htmlFor={id}>
            Type a command
          </label>
          <input
            ref={input}
            id={id}
            value={value}
            maxLength={60}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              back.current = Math.max(-1, Math.min(past.length - 1, back.current + (e.key === "ArrowUp" ? 1 : -1)));
              setValue(past[back.current] ?? "");
            }}
          />
        </span>
        <button type="submit" className="term-go">
          Run
        </button>
      </form>
      <div className="term-chips">
        {chips.map((c) => (
          <button key={c} type="button" onClick={() => run(c)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
