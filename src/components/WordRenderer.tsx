import React from "react";
import { splitTokenByOrp } from "../lib/orp";

type Props = {
  token: string;
  // Fixed width (in ch) of the left pad so ORP aligns.
  leftPadCh: number;
  // Optional importance highlight.
  isImportant?: boolean;
};

export function WordRenderer({ token, leftPadCh, isImportant }: Props) {
  const { left, orp, right } = splitTokenByOrp(token);

  return (
    <div className="wordRow" aria-label="RSVP word">
      <span className="wordLeft" style={{ width: `${leftPadCh}ch` }}>
        {left}
      </span>
      <span className={"wordOrp" + (isImportant ? " important" : "")}>{orp}</span>
      <span className="wordRight">{right}</span>
    </div>
  );
}
