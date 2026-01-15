import React from "react";
import { splitTokenByOrp } from "../lib/orp";

type Props = {
  token: string;
  // Kept for API compatibility, but NOT used when ORP is centered via CSS grid.
  leftPadCh: number;
  // Optional importance highlight.
  isImportant?: boolean;
};

export function WordRenderer({ token, isImportant }: Props) {
  const { left, orp, right } = splitTokenByOrp(token);

  return (
    <div
      className="wordRow"
      role="status"
      aria-live="polite"
      aria-label="RSVP word"
    >
      <span className="wordLeft">{left}</span>
      <span className={"wordOrp" + (isImportant ? " important" : "")}>
        {orp}
      </span>
      <span className="wordRight">{right}</span>
    </div>
  );
}
