import { useEffect, useRef, useState } from "react";
import { Maximize2, MessagesSquare, X, ArrowDown } from "lucide-react";
import type { Entry } from "./session";

function Captions({ events }: { events: Entry[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(true);
  const rows: { who: string; text: string; end: number }[] = [];
  for (const e of events
    .filter((e) => e.delta)
    .sort((a, b) => a.start_ms! - b.start_ms!)) {
    const who = e.type.includes("input") ? "You" : "Hearth";
    const last = rows.findLast((r) => r.who === who);
    if (last && e.start_ms! - last.end < 1200) {
      last.text += e.delta!;
      last.end = e.end_ms!;
    } else rows.push({ who, text: e.delta!, end: e.end_ms! });
  }
  useEffect(() => {
    if (box.current && follow) box.current.scrollTop = box.current.scrollHeight;
  }, [events, follow]);
  if (!rows.length)
    return (
      <div className="empty-transcript">
        <svg aria-hidden="true" viewBox="0 0 92 64" width="88" height="62">
          <path
            d="M42 25h26a11 11 0 0 1 11 11v9a9 9 0 0 1-6 9l1 7-12-7H42a10 10 0 0 1-10-10v-9a10 10 0 0 1 10-10"
            fill="var(--bubble-back)"
          />
          <path
            d="M23 8h28a12 12 0 0 1 12 12v10a12 12 0 0 1-12 12H33L19 51l2-9a12 12 0 0 1-10-12V20A12 12 0 0 1 23 8Z"
            fill="var(--bubble)"
            stroke="var(--panel)"
            strokeWidth="2.5"
          />
          <g fill="var(--panel)">
            {[27, 37, 47].map((x) => (
              <circle key={x} cx={x} cy="25" r="2.6" />
            ))}
          </g>
          <path
            d="M71 12V6m5 10 5-5m-1 10h6"
            stroke="var(--bubble)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
        <p>Your conversation will appear here.</p>
      </div>
    );
  return (
    <div className="captions-wrap">
      <div
        ref={box}
        className="captions"
        role="log"
        aria-label="Conversation"
        onScroll={(e) => {
          const el = e.currentTarget;
          setFollow(el.scrollHeight - el.clientHeight - el.scrollTop < 24);
        }}
      >
        {rows.map((r, i) => (
          <p key={i}>
            <strong className={r.who === "Hearth" ? "agent" : ""}>
              {r.who}
            </strong>
            {r.text}
          </p>
        ))}
      </div>
      {!follow && (
        <button className="latest" onClick={() => setFollow(true)}>
          <ArrowDown />
          Latest
        </button>
      )}
    </div>
  );
}

export default function Transcript({ events }: { events: Entry[] }) {
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="panel transcript">
      <div className="panel-heading">
        <h2>
          <MessagesSquare />
          Live transcript
        </h2>
        <button
          className="icon-btn"
          aria-label="Expand transcript"
          onClick={() => {
            setExpanded(true);
            dialog.current?.showModal();
          }}
        >
          <Maximize2 />
        </button>
      </div>
      <Captions events={events} />
      <dialog
        ref={dialog}
        className="transcript-dialog"
        onClose={() => setExpanded(false)}
        aria-labelledby="full-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-content">
          <div className="panel-heading">
            <h2 id="full-title">
              <MessagesSquare />
              Live transcript
            </h2>
            <button
              className="icon-btn"
              aria-label="Close transcript"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {expanded && <Captions events={events} />}
        </div>
      </dialog>
    </section>
  );
}
