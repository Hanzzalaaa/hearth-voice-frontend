"use client";

import { useState } from "react";
import {
  Monitor,
  AudioLines,
  Server,
  Bot,
  CalendarCheck2,
  Info,
} from "lucide-react";
import styles from "./architecture.module.css";

const nodes = [
  {
    id: "browser",
    title: "Browser",
    tech: "Next.js · TypeScript",
    role: "Microphone, captions and call controls",
    icon: Monitor,
  },
  {
    id: "voice",
    title: "OpenAI GPT-Live 1.1",
    tech: "Voice model",
    role: "Speech, listening and interruptions",
    icon: AudioLines,
  },
  {
    id: "server",
    title: "FastAPI",
    tech: "Python · asyncio",
    role: "Session state and booking validation",
    icon: Server,
  },
  {
    id: "luna",
    title: "Agentplace Luna",
    tech: "Published agent",
    role: "Interprets requests and corrections",
    icon: Bot,
  },
  {
    id: "record",
    title: "Simulated booking",
    tech: "In memory",
    role: "One reference per call",
    icon: CalendarCheck2,
  },
];
const links = [
  {
    from: "browser",
    to: "voice",
    label: "WebRTC audio",
    path: "M310 52 H690",
    x: 50,
    y: 52,
    stage: 1,
  },
  {
    from: "browser",
    to: "server",
    label: "WebSocket",
    path: "M170 104 V167 Q170 183 186 183 H350",
    x: 17,
    y: 142,
    stage: 1,
  },
  {
    from: "voice",
    to: "server",
    label: "Sideband WebSocket",
    path: "M830 104 V167 Q830 183 814 183 H650",
    x: 83,
    y: 142,
    stage: 2,
  },
  {
    from: "server",
    to: "luna",
    label: "MCP",
    path: "M350 233 H186 Q170 233 170 249 V312",
    x: 17,
    y: 274,
    stage: 2,
  },
  {
    from: "server",
    to: "record",
    label: "Validated write",
    path: "M650 233 H814 Q830 233 830 249 V312",
    x: 83,
    y: 274,
    stage: 3,
  },
];
const stages = [
  {
    label: "Overview",
    text: "The browser streams audio directly to OpenAI. FastAPI coordinates the call, sends booking requests to Luna and checks each decision before saving.",
  },
  {
    label: "1. Voice",
    text: "FastAPI sets up the session and sends captions and booking updates over a WebSocket. The browser and GPT-Live exchange audio directly over WebRTC.",
  },
  {
    label: "2. Decision",
    text: "GPT-Live delegates booking tasks over a sideband connection. FastAPI sends Luna the transcript and draft via MCP. A correction supersedes any older request.",
  },
  {
    label: "3. Confirmation",
    text: "FastAPI checks the caller’s approval, Luna’s decision and the latest details. A confirmed change updates the same reference. The simulated record lasts for this call.",
  },
];

export default function CallFlow() {
  const [step, setStep] = useState(0);
  const visible = links.filter((edge) => step === 0 || edge.stage === step);
  return (
    <section className={styles.panel} aria-label="Interactive call flow">
      <div
        className={styles.switches}
        role="group"
        aria-label="Highlight a step"
      >
        {stages.map(({ label }, i) => (
          <button
            key={label}
            aria-pressed={step === i}
            onClick={() => setStep(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.canvas}>
        <div className={styles.diagram}>
          <svg
            aria-hidden="true"
            className={styles.wires}
            viewBox="0 0 1000 416"
            preserveAspectRatio="none"
          >
            <defs>
              <marker
                id="arrow"
                orient="auto-start-reverse"
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
              >
                <path d="M0 0L6 3L0 6Z" fill="var(--blue)" />
              </marker>
            </defs>
            {links.map((edge) => (
              <path
                key={edge.label}
                d={edge.path}
                className={!visible.includes(edge) ? styles.faded : ""}
                fill="none"
                stroke="var(--blue)"
                strokeWidth="2"
                markerStart={edge.to === "record" ? undefined : "url(#arrow)"}
                markerEnd="url(#arrow)"
              />
            ))}
          </svg>
          {links.map((edge) => (
            <span
              key={edge.label}
              className={`${styles.lineLabel} ${!visible.includes(edge) ? styles.faded : ""}`}
              style={{ left: edge.x + "%", top: edge.y }}
            >
              {edge.label}
            </span>
          ))}
          {nodes.map(({ id, tech, title, role, icon: Icon }) => (
            <div
              key={id}
              className={`${styles.node} ${styles[id]} ${visible.some((edge) => edge.from === id || edge.to === id) ? "" : styles.faded}`}
            >
              <div className={styles.identity}>
                <span>
                  <Icon />
                </span>
                <div>
                  <small>{tech}</small>
                  <h2>{title}</h2>
                </div>
              </div>
              <p>{role}</p>
            </div>
          ))}
        </div>
        <ul className={styles.mobileLinks} aria-label="Connections">
          {visible.map((edge) => (
            <li key={edge.label}>
              <b>{edge.label}</b>
              {nodes.find((n) => n.id === edge.from)?.title}{" "}
              {edge.to === "record" ? "→" : "↔"}{" "}
              {nodes.find((n) => n.id === edge.to)?.title}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.explainer} aria-live="polite">
        <Info />
        <p>{stages[step].text}</p>
      </div>
    </section>
  );
}
