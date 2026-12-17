"use client";
import { useState } from "react";
import styles from "./performance.module.css";

const calls = [
  [
    "normal",
    "Standard booking",
    "The caller confirmed and Hearth saved the correct booking.",
  ],
  [
    "name",
    "Name correction",
    "Hearth saved the corrected name after confirmation.",
  ],
  [
    "unclear",
    "Unclear request",
    "Hearth asked for clarification and left the booking unconfirmed.",
  ],
  [
    "interrupt-before",
    "Interruption",
    "Speech stopped, but the draft missed the correction.",
  ],
  [
    "name-before",
    "Date mismatch",
    "The requested year and the recap differed. No booking was saved.",
  ],
  [
    "retry",
    "Interruption retry",
    "Hearth asked for an address before the interruption. No booking was saved.",
  ],
];

export default function Recordings() {
  const [index, setIndex] = useState(0);
  const [id, title, description] = calls[index];
  return (
    <div className={styles.player}>
      <div>
        <select
          aria-label="Choose a recorded call"
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
        >
          {calls.map(([key, name], position) => (
            <option value={position} key={key}>
              {position + 1}. {name}
            </option>
          ))}
        </select>
        <p aria-live="polite">{description}</p>
      </div>
      <audio
        key={id}
        controls
        preload="metadata"
        aria-label={title}
        src={`/test-calls/${id}.flac`}
      />
    </div>
  );
}
