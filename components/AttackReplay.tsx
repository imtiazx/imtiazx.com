"use client";

import { useEffect, useRef, useState } from "react";
import { attacks } from "@/content/work";
import { Icon } from "./Icon";

export function AttackReplay() {
  const [pick, setPick] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [tried, setTried] = useState<Set<number>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = (i: number) => {
    clearTimeout(timer.current);
    setPick(i);
    setChecking(true);
    timer.current = setTimeout(() => {
      setChecking(false);
      setTried((t) => new Set(t).add(i));
    }, 520);
  };

  const a = pick === null ? null : attacks[pick];

  return (
    <div className="attack">
      <div className="attack-list" role="group" aria-label="Attacks to try">
        {attacks.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={pick === i} data-tried={tried.has(i)} onClick={() => run(i)}>
            {x.attempt}
          </button>
        ))}
      </div>
      <div className="attack-out" aria-live="polite" data-state={!a ? "idle" : checking ? "checking" : "blocked"}>
        <span className="seal">
          <Icon name="shield" />
        </span>
        {!a && (
          <>
            <p className="big">Try to steal from it.</p>
            <p>Pick an attack. The wallet holds a simulated INR 500,000.</p>
          </>
        )}
        {a && checking && <p className="big">Checking</p>}
        {a && !checking && (
          <>
            <p className="big">Blocked</p>
            <p>{a.reason}</p>
            <p className="code">{a.code}</p>
          </>
        )}
        <p className="wallet">
          Wallet <strong>INR 500,000</strong>
          {tried.size > 0 && (
            <span>
              {" "}
              after {tried.size} {tried.size === 1 ? "attack" : "attacks"}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
