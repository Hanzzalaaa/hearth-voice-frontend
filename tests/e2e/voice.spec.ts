import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

test("microphone refusal", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/");
  await page.getByText("Start conversation").click();
  await expect(page.locator("main").getByRole("alert")).toContainText("denied");
  await expect(page.getByText("Microphone off")).toBeVisible();
});
const scenarios = [
  [
    "normal",
    "Book plumbing for Sam",
    "Sam",
    "Simulated booking confirmed for Sam",
  ],
  [
    "name",
    "Actually my name is Alex",
    "Alex",
    "Simulated booking confirmed for Alex",
  ],
  ["interrupt", "Wait change it to Friday", "", "Which time on Friday"],
  ["unclear", "I need um", "", "Could you repeat that"],
];
for (const [id, request, name, response] of scenarios)
  test(id + " scripted media and state", async ({ page }, info) => {
    const wav = (phrase: string) =>
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "flite=text=" + phrase + ":voice=slt",
        "-ar",
        "48000",
        "-f",
        "wav",
        "pipe:1",
      ]).toString("base64");
    const input = wav(request),
      output = wav(response);
    await page.addInitScript(
      ({ input, output }) => {
        const w = window as any;
        const ctx = new AudioContext();
        const play = async (data: string) => {
          const node = ctx.createBufferSource();
          node.buffer = await ctx.decodeAudioData(
            Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
          );
          const dst = ctx.createMediaStreamDestination();
          node.connect(dst);
          return { node, stream: dst.stream };
        };
        navigator.mediaDevices.getUserMedia = async () => {
          await ctx.resume();
          w.source = await play(input);
          return w.source.stream;
        };
        w.answer = async (sdp: string) => {
          const pc = (w.peer = new RTCPeerConnection());
          const reply = await play(output);
          pc.addTrack(reply.stream.getAudioTracks()[0], reply.stream);
          pc.ondatachannel = ({ channel }: RTCDataChannelEvent) => {
            channel.onopen = () => {
              channel.send(JSON.stringify({ type: "session.started" }));
              const t = ctx.currentTime + 0.15;
              reply.node.start(
                t + (w.interrupt ? 0 : w.source.node.buffer.duration + 0.2),
              );
              w.source.node.start(t + (w.interrupt ? 0.4 : 0));
            };
          };
          await pc.setRemoteDescription({ type: "offer", sdp });
          await pc.setLocalDescription(await pc.createAnswer());
          if (pc.iceGatheringState !== "complete")
            await new Promise<void>((resolve) => {
              pc.onicegatheringstatechange = () => {
                if (pc.iceGatheringState === "complete") resolve();
              };
            });
          return pc.localDescription!.sdp;
        };
      },
      { input, output },
    );
    await page.routeWebSocket("**/voice", (ws) =>
      ws.onMessage(async (raw) => {
        const send = (data: object) => ws.send(JSON.stringify(data));
        if (raw === "close") {
          send({ type: "closed" });
          return;
        }
        if (id === "normal") {
          await expect(
            page.getByText("Setting up voice and booking services…"),
          ).toBeVisible();
        }
        const sdp = await page.evaluate(
          async (offer) => (window as any).answer(offer),
          JSON.parse(String(raw)).sdp,
        );
        send({
          type: "answer",
          session: "fixture",
          sdp,
          setup: { mcp_ms: 351, live_ms: 428, sideband_ms: 110 },
        });
        send({
          type: "session.input_transcript.delta",
          delta: request,
          start_ms: 0,
          end_ms: 900,
        });
        send({
          type: "session.output_transcript.delta",
          delta: response,
          start_ms: 950,
          end_ms: 1800,
        });
        send({
          type: "result",
          status: "ready",
          booking: name
            ? { name, service: "Plumbing", reference: "fixture" }
            : {},
        });
      }),
    );
    await page.goto("/");
    await page.evaluate((v) => {
      (window as any).interrupt = v;
    }, id === "interrupt");
    await page.locator("summary").click();
    await page.getByRole("checkbox").check();
    await page.getByText("Start conversation").click();
    await expect(page.getByText("Connected", { exact: true })).toBeVisible({
      timeout: 12000,
    });
    await expect(page.getByText(response, { exact: false })).toBeVisible();
    await expect(
      page.getByText("Agentplace setup").locator("strong"),
    ).toHaveText("351 ms");
    await expect(page.getByText("Voice setup").locator("strong")).toHaveText(
      "428 ms",
    );
    await expect(page.getByText("Sideband").locator("strong")).toHaveText(
      "110 ms",
    );
    await expect(
      page.getByText("WebRTC handshake").locator("strong"),
    ).toHaveText(/ms/);
    await expect(
      page.getByText(name ? "Confirmed" : "Draft", { exact: true }),
    ).toBeVisible();
    if (name) await expect(page.locator("dd").first()).toHaveText(name);
    await expect(
      page.getByText("First output signal").locator("strong"),
    ).toHaveText(/ms/, { timeout: 8000 });
    await page.waitForTimeout(3000);
    await page.getByLabel("Mute microphone", { exact: true }).click();
    await expect(page.getByText("Microphone muted")).toBeVisible();
    await page.getByLabel("Unmute microphone").click();
    const download = page.waitForEvent("download");
    await page.getByText("End conversation").click();
    const path = info.outputPath(id + ".webm");
    await (await download).saveAs(path);
    expect(readFileSync(path).length).toBeGreaterThan(4000);
    await expect(page.getByText("Microphone off")).toBeVisible();
    expect(
      await page.evaluate(() => (window as any).source.stream.active),
    ).toBe(false);
    if (id === "normal") {
      await page.getByRole("link", { name: "Architecture" }).click();
      await expect(
        page.getByRole("heading", { name: "System architecture" }),
      ).toBeVisible({ timeout: 15000 });
      await page.getByRole("link", { name: "Testing & Performance" }).click();
      await expect(page).toHaveURL(/\/performance$/);
      await page.getByRole("link", { name: "Voice booking" }).click();
      await expect(page.getByText(response, { exact: false })).toBeVisible();
      await expect(page.locator("dd").first()).toHaveText(name);
      expect(page.context().pages()).toHaveLength(1);
    }
  });
