import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  Timer,
  Headphones,
} from "lucide-react";
import Header from "@/features/Header";
import before from "../../../../docs/reports/evidence/confirmation-before.json";
import after from "../../../../docs/reports/evidence/confirmation-after.json";
import oldCorrection from "../../../../docs/reports/evidence/before.json";
import correction from "../../../../docs/reports/evidence/after.json";
import live from "../../../../docs/reports/live/summary.json";
import Recordings from "./Recordings";
import styles from "./performance.module.css";

export const metadata = {
  title: "Testing & Performance | Hearth",
  description: "Saved test results and synthetic call recordings for Hearth.",
};

const checks = [
  [
    "Clear approvals accepted",
    before.approved,
    after.approved,
    after.approvals.length,
  ],
  [
    "Repeat recaps requested",
    before.repeated,
    after.repeated,
    after.approvals.length,
  ],
  [
    "Unsafe replies booked",
    before.false_confirmations,
    after.false_confirmations,
    after.unsafe.length,
  ],
  [
    "Outdated replies after a correction",
    oldCorrection.stale,
    correction.stale,
    correction.n,
  ],
] as const;
const timings = [
  ["First audible reply", live.first_audible],
  ["First useful reply", live.first_useful],
  ["Stop after interruption", live.interruption_stop],
  ["Agentplace tool call", live.mcp],
  ["Connection setup", live.connection],
] as const;
const completed = Math.round(live.completion * live.booking_attempts);
const seconds = (ms: number) => (ms / 1000).toFixed(3) + " s";
const accepted = (run: typeof after) =>
  Math.round((run.approved / run.approvals.length) * 100) + "%";

export default function PerformancePage() {
  return (
    <>
      <Header />
      <main className={`wrap ${styles.report}`}>
        <h1>Testing &amp; Performance</h1>
        <p>
          Saved results from controlled tests and recorded calls. Viewing this
          report uses no API credits.
        </p>
        <div className={styles.grid}>
          <section className={styles.card}>
            <h2>
              <CircleCheck /> Offline tests
            </h2>
            <div className={styles.metric}>
              <div>
                <strong>{accepted(before)}</strong>
                <ArrowRight />
                <strong>{accepted(after)}</strong>
              </div>
              <span>Clear approvals accepted after the confirmation fix</span>
            </div>
            <table aria-label="Offline tests before and after">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Before</th>
                  <th>After</th>
                </tr>
              </thead>
              <tbody>
                {checks.map(([label, old, current, count]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>
                      {old}/{count}
                    </td>
                    <td className={styles.result}>
                      {current}/{count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Each reply used a simulated confirmation decision. A separate
              timing test checked whether a late response could overwrite a
              corrected name.
            </p>
            <details className={styles.examples}>
              <summary>
                Inspect caller replies <ChevronDown />
              </summary>
              <table aria-label="Caller replies">
                <thead>
                  <tr>
                    <th>Reply</th>
                    <th>Before</th>
                    <th>After</th>
                  </tr>
                </thead>
                <tbody>
                  {[...after.approvals, ...after.unsafe].map((row) => {
                    const previous = [
                      ...before.approvals,
                      ...before.unsafe,
                    ].find((item) => item.reply === row.reply);
                    return (
                      <tr key={row.reply}>
                        <th scope="row">{row.reply}</th>
                        <td>
                          {previous
                            ? previous.booked
                              ? "Booked"
                              : "Held"
                            : "—"}
                        </td>
                        <td>{row.booked ? "Booked" : "Held"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </details>
          </section>
          <section className={styles.card}>
            <h2>
              <Timer /> Recorded live calls
            </h2>
            <div className={styles.metric}>
              <div>
                <strong>
                  {completed} of {live.booking_attempts}
                </strong>{" "}
                <b>bookings completed</b>
              </div>
              <span>
                {Math.round(live.accuracy_among_completed * completed)} correct
                records · {live.connection.n} calls including one unclear
                request
              </span>
            </div>
            <table aria-label="Live call timings">
              <thead>
                <tr>
                  <th>Timing</th>
                  <th>Samples</th>
                  <th>Median</th>
                  <th>p95</th>
                </tr>
              </thead>
              <tbody>
                {timings.map(([label, measurement]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{measurement.n}</td>
                    <td>{seconds(measurement.median_ms)}</td>
                    <td>{seconds(measurement.p95_ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              These calls used real providers and synthetic speech before the
              latest fixes. Audio timings are browser estimates. The 95th
              percentile (p95) is based on very few samples.
            </p>
          </section>
        </div>
        <section className={styles.card}>
          <h2>
            <Headphones /> Call recordings
          </h2>
          <Recordings />
        </section>
      </main>
    </>
  );
}
