import { chromium } from "@playwright/test";
import { createInterface } from "node:readline";
import { execFileSync } from "node:child_process";

const wav = execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-f",
  "lavfi",
  "-i",
  "flite=text=I would like to book a plumbing service:voice=slt",
  "-ar",
  "48000",
  "-f",
  "wav",
  "pipe:1",
]).toString("base64");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
try {
  const page = await browser.newPage();
  const offer = await page.evaluate(async (data) => {
    const pc = (window.peer = new RTCPeerConnection());
    const ctx = new AudioContext();
    await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = await ctx.decodeAudioData(
      Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
    );
    const dst = ctx.createMediaStreamDestination();
    src.connect(dst);
    pc.addTrack(dst.stream.getAudioTracks()[0], dst.stream);
    const speaker = (window.speaker = new Audio());
    speaker.autoplay = true;
    pc.ontrack = (e) => {
      speaker.srcObject = new MediaStream([e.track]);
    };
    const channel = pc.createDataChannel("oai-events");
    channel.onmessage = (e) => {
      if (JSON.parse(e.data).type === "session.started") {
        console.log("session.started");
        src.start(ctx.currentTime + 0.4);
      }
    };
    pc.onconnectionstatechange = () => console.log(pc.connectionState);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    return offer.sdp;
  }, wav);
  page.on("console", (msg) => {
    if (
      ["session.started", "connected", "failed", "disconnected"].includes(
        msg.text(),
      )
    )
      console.error(msg.text());
  });
  console.log(JSON.stringify({ sdp: offer }));
  for await (const line of createInterface({ input: process.stdin })) {
    if (line === "close") break;
    await page.evaluate(
      (sdp) => window.peer.setRemoteDescription({ type: "answer", sdp }),
      JSON.parse(line).sdp,
    );
  }
} finally {
  await browser.close();
}
