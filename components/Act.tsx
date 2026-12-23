"use client";

import { useEffect, useState } from "react";
import { story } from "@/content/story";

/** Names whatever the hands are holding, and says how to break it until somebody does. */
export function Act() {
  const [at, setAt] = useState(0);
  const [learned, setLearned] = useState(false);
  const [round, setRound] = useState(false);
  useEffect(() => {
    const change = (e: Event) => {
      setAt((e as CustomEvent<number>).detail);
      setRound(true);
    };
    const press = () => setLearned(true);
    addEventListener("act", change);
    addEventListener("squeezed", press);
    return () => {
      removeEventListener("act", change);
      removeEventListener("squeezed", press);
    };
  }, []);
  return (
    <div className="act" data-on={round} aria-hidden="true">
      <p key={at}>
        <strong>{story[at].name}</strong>
        <span>{story[at].line}</span>
      </p>
      <p className="act-hint" data-on={!learned}>
        Press and hold. Then let go.
      </p>
    </div>
  );
}
