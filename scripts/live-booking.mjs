// Opt-in, billable tests. Only microphone input is simulated.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const scripts = {
  normal: [
    "My name is Sam. Please book plumbing on January fifteenth twenty thirty at two P M.",
    "Yes I confirm.",
  ],
  name: [
    "I am Sam. Book plumbing on January fifteenth twenty thirty at two P M.",
    "Actually change my name to Alex.",
    "Yes I confirm.",
  ],
  interrupt: [
    "I am Sam. Book plumbing on January fifteenth twenty thirty at two P M.",
    "Wait. Change the time to four P M.",
    "Yes I confirm.",
  ],
  unclear: ["I need a repair for the um the thing in my house."],
};
const args = process.argv.slice(2);
if (!args.length || args.some((id) => !Object.hasOwn(scripts, id)))
  throw Error("Specify normal, name, interrupt or unclear");
mkdirSync("recordings", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
async function run(id) {
  const page = await browser.newPage();
  const events = [];
  let lastSpeech = 0;
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      const e = JSON.parse(String(payload));
      if (e.type === "error") console.log(e.message);
      if (e.delta) {
        process.stdout.write(e.delta);
        if (e.type.includes("output")) lastSpeech = Date.now();
      }
      if (e.type === "result")
        console.log("\n", e.status, e.duration_ms, e.booking);
      events.push(e);
    }),
  );
  await page.addInitScript(() => {
    // Route the real browser connection to the isolated local FastAPI process.
    window.WebSocket = class extends WebSocket {
      constructor(url, ...args) {
        super(
          String(url).replace("127.0.0.1:8000/voice", "127.0.0.1:31838/voice"),
          ...args,
        );
      }
    };
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      await ctx.resume();
      const dst = ctx.createMediaStreamDestination();
      window.speak = async (data) => {
        const src = ctx.createBufferSource();
        src.buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
        );
        src.connect(dst);
        await new Promise((resolve) => {
          src.onended = () => resolve();
          src.start();
        });
      };
      return dst.stream;
    };
  });
  await page.goto(process.env.TEST_ORIGIN || "http://127.0.0.1:31837");
  await page.locator("summary").click();
  await page.getByRole("checkbox").check();
  await page.getByText("Start conversation").click();
  try {
    await page
      .getByText("Connected", { exact: true })
      .waitFor({ timeout: 32000 });
    for (const [i, line] of scripts[id].entries()) {
      console.log("\n", id, line);
      const before = events.length;
      const wav = execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "flite=text=" + line + ":voice=slt",
        "-ar",
        "48000",
        "-f",
        "wav",
        "pipe:1",
      ]).toString("base64");
      await page.evaluate((data) => window.speak(data), wav);
      const start = Date.now();
      let resultAt = 0;
      while (Date.now() - start < 23000) {
        const recent = events.slice(before);
        if (recent.some((e) => e.type === "result") && !resultAt)
          resultAt = Date.now();
        if (resultAt && lastSpeech >= resultAt) {
          if (id === "interrupt" && i === 0 && Date.now() - resultAt > 1400)
            break;
          if (Date.now() - lastSpeech > 1700) break;
        }
        if (recent.some((e) => ["error", "closed"].includes(e.type))) break;
        await sleep(120);
      }
      if (events.at(-1)?.type === "closed" || !resultAt) break;
      const last = events.findLast((e) => e.type === "result");
      if (last.booking.reference || last.status !== "ready") break;
      if (
        scripts[id][i + 1]?.startsWith("Yes") &&
        (!last.booking.name ||
          !last.booking.service ||
          !last.booking.date ||
          !last.booking.time)
      )
        break;
    }
  } finally {
    const audio = page
      .waitForEvent("download", { timeout: 9000 })
      .catch(() => null);
    if (await page.getByText("End conversation").isVisible())
      await page.getByText("End conversation").click();
    const file = await audio;
    if (file) await file.saveAs("recordings/" + id + ".webm");
    const json = page.waitForEvent("download");
    await page.getByText("Export JSON").click();
    await (await json).saveAs("recordings/" + id + ".json");
    console.log("\nDone", id);
    await page.close();
  }
}
try {
  for (const id of args) await run(id);
} finally {
  await browser.close();
}
