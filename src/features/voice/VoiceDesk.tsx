"use client";
import { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  UserRound,
  Wrench,
  CalendarDays,
  Clock3,
  Activity,
  Download,
  ChevronDown,
  Timer,
  Check,
  CalendarCheck2,
  AudioLines,
} from "lucide-react";
import { VoiceSession, download, type Entry } from "./session";
import Transcript from "./Transcript";
import { useCallEvents } from "./CallEvents";
import Header from "../Header";
import { ServiceGuide } from "./Guide";

const heights = [6, 14, 26, 18, 40, 27, 48, 59, 34, 44, 24, 31, 19, 12, 6];

function Clock({ active, events }: { active: boolean; events: Entry[] }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) {
      setSeconds(0);
      return;
    }
    const t = performance.now();
    const timer = setInterval(
      () => setSeconds(Math.floor((performance.now() - t) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, [active]);
  const end = events.findLast((e) => e.type === "ended")?.at;
  const start = events.find((e) => e.type === "connected")?.at;
  const elapsed =
    end != null && start != null ? Math.floor((end - start) / 1000) : seconds;
  return (
    <span className="clock">
      <Timer />
      {[Math.floor(elapsed / 60), elapsed % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </span>
  );
}

function BookingDetails({
  events,
  active,
}: {
  events: Entry[];
  active: boolean;
}) {
  const result = events.findLast((e) => e.type === "result");
  const booking = result?.booking ?? {};
  const pending = active ? result?.pending_change : null;
  const fields = [
    [UserRound, "Name", booking.name],
    [Wrench, "Service", booking.service],
    [CalendarDays, "Date", booking.date],
    [Clock3, "Time", booking.time],
  ] as const;
  return (
    <section className="panel booking" aria-live="polite">
      <div className="panel-heading">
        <h2>
          <CalendarCheck2 />
          Booking details
        </h2>
        <span className={booking.reference ? "badge confirmed" : "badge"}>
          {booking.reference ? (
            <>
              <Check />
              Confirmed
            </>
          ) : (
            "Draft"
          )}
        </span>
      </div>
      <dl>
        {fields.map(([Icon, label, value]) => (
          <div className="booking-row" key={label}>
            <dt>
              <Icon />
              {label}
            </dt>
            <dd className={value ? "" : "missing"}>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      {booking.reference && (
        <p className="ref">Simulation #{booking.reference}</p>
      )}
      {pending && (
        <div role="status" className="proposal">
          <strong>Proposed update · awaiting confirmation</strong>
          <p>
            {[pending.name, pending.service, pending.date, pending.time].join(
              " · ",
            )}
          </p>
        </div>
      )}
    </section>
  );
}

export default function VoiceDesk() {
  const call = useRef<VoiceSession | null>(null),
    orb = useRef<HTMLDivElement>(null);
  const [events, set] = useCallEvents(),
    [record, toggle] = useState(false);
  useEffect(() => {
    const end = () => call.current?.finish();
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      end();
    };
  }, []);
  const last = (type: string) => events.findLast((e) => e.type === type);
  const ended = last("ended"),
    active = events.length > 0 && !ended,
    closing = active && !!last("ending");
  const connected = active && !!last("connected");
  const mic = active && !closing && !!last("mic");
  const muted =
    mic &&
    events.findLast((e) => e.type === "muted" || e.type === "unmuted")?.type ===
      "muted";
  const state = closing
    ? "Ending"
    : connected
      ? "Connected"
      : active
        ? "Connecting"
        : ended
          ? "Ended"
          : "Standby";
  const task = events.findLast(
    (e) => e.type === "working" || e.type === "result",
  );
  function start() {
    if (active) return;
    set([{ type: "start", at: 0 }]);
    try {
      const session = new VoiceSession(
        (e) => set((list) => [...list, e]),
        (v) => orb.current?.style.setProperty("--level", String(v)),
      );
      call.current = session;
      void session.open(record);
    } catch {
      set([
        { type: "ended", message: "This browser cannot open a voice call." },
      ]);
    }
  }
  const ms = (n?: number) => (n == null ? "—" : Math.round(n) + " ms");
  const working = connected && task?.type === "working";
  const session = last("session");
  const connectedAt = last("connected")?.at;
  const connectingHint = !mic
    ? "Allow microphone access to continue."
    : session
      ? "Connecting your audio…"
      : last("offer")
        ? "Setting up voice and booking services…"
        : "Preparing your microphone…";
  return (
    <>
      <Header active={active} />
      <main className="wrap">
        <div className="title-row">
          <h1>Book a home service</h1>
          <ServiceGuide />
        </div>
        <div className="dashboard">
          <section
            className={active ? "scene in-call" : "scene"}
            aria-label="Voice assistant"
          >
            <div className="session-status">
              <span role="status" className="status">
                <i className={active ? "live" : ""} />
                {state}
              </span>
              <Clock active={connected} events={events} />
            </div>
            <div className="intro">
              <div className="orb" ref={orb} aria-label="Voice activity">
                <div className="aura" />
                <div className="sphere">
                  <div className="wave">
                    {heights.map((height, i) => (
                      <b key={i} style={{ height }} />
                    ))}
                  </div>
                </div>
              </div>
              <div role="status">
                <h2>
                  {closing
                    ? "Ending call…"
                    : connected
                      ? muted
                        ? "You’re muted"
                        : working
                          ? "Checking details…"
                          : "I’m listening"
                      : active
                        ? "Connecting…"
                        : ended
                          ? "Conversation ended"
                          : "Hi, I’m Hearth"}
                </h2>
                <p>
                  {closing
                    ? "Finishing your session."
                    : connected
                      ? muted
                        ? "Unmute to continue."
                        : "Speak naturally. You can interrupt anytime."
                      : active
                        ? connectingHint
                        : ended
                          ? "Start a new call for another simulated visit."
                          : "Your voice assistant for home services."}
                </p>
              </div>
            </div>
            <div className="controls">
              {ended?.message && <p role="alert">{ended.message}</p>}
              <div className="call-buttons">
                {connected && !closing && (
                  <button
                    className="mute"
                    aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                    onClick={() => call.current?.setMuted(!muted)}
                  >
                    {muted ? <MicOff /> : <Mic />}
                  </button>
                )}
                <button
                  className={active ? "primary hangup" : "primary"}
                  disabled={closing}
                  onClick={() => (active ? call.current?.end() : start())}
                >
                  {active ? <PhoneOff /> : <Mic />}
                  {active ? "End conversation" : "Start conversation"}
                </button>
              </div>
              <span className="mic-status">
                {mic && !muted ? <Mic /> : <MicOff />}Microphone{" "}
                {muted ? "muted" : mic ? "on" : "off"}
                {active && record && " · Recording"}
              </span>
            </div>
          </section>
          <div className="side">
            <BookingDetails events={events} active={active} />
            <Transcript events={events} />
          </div>
        </div>
        <details className="diagnostics panel">
          <summary>
            <Activity />
            Session diagnostics
            <ChevronDown className="chevron" />
          </summary>
          <div className="metrics grid grid-cols-2 gap-5 sm:grid-cols-4">
            {[
              ["Connection", ms(last("connected")?.at)],
              ["First output signal", ms(last("render-signal")?.at)],
              ["MCP round trip", ms(last("result")?.duration_ms)],
              [
                "Delegation",
                working ? "Working" : last("result")?.status || "Idle",
              ],
              ["Voice setup", ms(session?.setup?.live_ms)],
              ["Sideband", ms(session?.setup?.sideband_ms)],
              ["Agentplace setup", ms(session?.setup?.mcp_ms)],
              [
                "WebRTC handshake",
                ms(
                  connectedAt != null && session?.at != null
                    ? connectedAt - session.at
                    : undefined,
                ),
              ],
            ].map(([label, value]) => (
              <p key={label}>
                {label}
                <strong className="block mt-1">{value}</strong>
              </p>
            ))}
          </div>
          <p className="small break-all">
            {last("session")?.session} Connection and output signal are measured
            from Start. Agentplace and voice setup overlap. Exports include
            transcripts.
          </p>
          <div className="flex flex-wrap gap-4 items-center justify-between mt-4">
            <label>
              <input
                type="checkbox"
                disabled={active}
                checked={record}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Save call audio locally on end
            </label>
            <button
              disabled={!events.length}
              className="export"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(events, null, 2)], {
                    type: "application/json",
                  }),
                  "hearth.json",
                )
              }
            >
              <Download />
              Export JSON
            </button>
          </div>
        </details>
        <footer>
          <AudioLines />
          Voice booking demo · No real appointment will be made.
        </footer>
      </main>
    </>
  );
}
