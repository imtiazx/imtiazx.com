"use client";

import { useState } from "react";
import { getCase } from "@/content/work";
import { Picture } from "./Picture";

const labels: Record<string, string> = {
  "/work/ragscope-choose": "Choose strategies",
  "/work/ragscope-score": "Compare scores",
  "/work/ragscope-ask": "Ask the winner",
};

export function RagScopeShots() {
  const figures = getCase("ragscope")!.figures;
  const order = Object.keys(labels).map((src) => figures.find((f) => f.src === src)!);
  const [on, setOn] = useState(1);
  return (
    <div className="shots">
      <div className="shots-frame">
        {order.map((f, i) => (
          <div key={f.src} data-on={on === i} aria-hidden={on !== i}>
            <Picture {...f} sizes="(min-width: 900px) 55vw, 92vw" />
          </div>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Screens">
        {order.map((f, i) => (
          <button key={f.src} type="button" aria-pressed={on === i} onClick={() => setOn(i)}>
            {labels[f.src]}
          </button>
        ))}
      </div>
    </div>
  );
}
