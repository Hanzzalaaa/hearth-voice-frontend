export type Details = {
  name?: string;
  service?: string;
  date?: string;
  time?: string;
  reference?: string;
};
export type Entry = {
  type: string;
  at?: number;
  session?: string;
  delta?: string;
  start_ms?: number;
  end_ms?: number;
  booking?: Details;
  pending_change?: Details | null;
  duration_ms?: number;
  setup?: { mcp_ms: number; live_ms: number; sideband_ms: number };
  status?: string;
  message?: string;
};
export function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export class VoiceSession {
  private start = performance.now();
  private pc = new RTCPeerConnection();
  private ctx = new AudioContext();
  private remote = new Audio();
  private mic?: MediaStream;
  private ws?: WebSocket;
  private recorder?: MediaRecorder;
  private mix = this.ctx.createChannelMerger(2);
  private ending = false;
  private closed = false;
  private frame = 0;
  private timer = 0;
  private heard = false;
  constructor(
    private emit: (e: Entry) => void,
    private level: (v: number) => void,
  ) {}
  private note(e: Entry) {
    if (!this.closed)
      this.emit({ ...e, at: Math.round(performance.now() - this.start) });
  }
  private monitor(stream: MediaStream, output: boolean) {
    const src = this.ctx.createMediaStreamSource(stream),
      meter = this.ctx.createAnalyser();
    src.connect(meter);
    src.connect(this.mix, 0, output ? 1 : 0);
    if (output) src.connect(this.ctx.destination);
    const samples = new Float32Array((meter.fftSize = 1024));
    return () => {
      meter.getFloatTimeDomainData(samples);
      return Math.sqrt(samples.reduce((s, n) => s + n * n, 0) / samples.length);
    };
  }
  async open(record: boolean) {
    try {
      await this.ctx.resume();
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (this.ending || this.closed) {
        mic.getTracks().forEach((t) => t.stop());
        return;
      }
      this.mic = mic;
      this.note({ type: "mic" });
      if (record) {
        const dest = this.ctx.createMediaStreamDestination();
        this.mix.connect(dest);
        const recorder = (this.recorder = new MediaRecorder(dest.stream, {
          mimeType: "audio/webm;codecs=opus",
        }));
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () =>
          download(
            new Blob(chunks, { type: "audio/webm" }),
            "hearth-" + Date.now() + ".webm",
          );
        recorder.start();
      }
      const input = this.monitor(mic, false);
      let output = () => 0;
      const tick = () => {
        const rms = output();
        if (rms > 0.012 && !this.heard) {
          this.heard = true;
          this.note({ type: "render-signal" });
        }
        this.level(Math.min(1, Math.max(input(), rms) * 9));
        this.frame = requestAnimationFrame(tick);
      };
      tick();
      this.pc.ontrack = (e) => {
        // Keep Chromium's WebRTC playout clock running. Web Audio owns the speaker.
        const stream = new MediaStream([e.track]);
        this.remote.muted = true;
        this.remote.srcObject = stream;
        void this.remote
          .play()
          .catch(() => this.finish("Unable to start playback."));
        output = this.monitor(stream, true);
      };
      this.pc.onconnectionstatechange = () => {
        if (this.pc.connectionState === "failed")
          this.finish("Audio connection failed.");
      };
      for (const t of mic.getTracks()) {
        this.pc.addTrack(t, mic);
        t.onended = () => this.finish("Microphone disconnected.");
      }
      const channel = this.pc.createDataChannel("oai-events");
      channel.onmessage = (e) => {
        const event = JSON.parse(e.data);
        if (event.type === "session.started") {
          clearTimeout(this.timer);
          this.note({ type: "connected" });
        }
      };
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      if (this.closed) return;
      const ws = (this.ws = new WebSocket(
        process.env.NEXT_PUBLIC_VOICE_URL || "ws://127.0.0.1:8000/voice",
      ));
      this.timer = window.setTimeout(
        () => this.finish("Connection timed out."),
        30000,
      );
      ws.onopen = () => {
        if (this.closed || this.ending) return;
        this.note({ type: "offer" });
        ws.send(JSON.stringify({ sdp: offer.sdp }));
      };
      ws.onmessage = async (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === "answer") {
            this.note({
              type: "session",
              session: data.session,
              setup: data.setup,
            });
            await this.pc.setRemoteDescription({
              type: "answer",
              sdp: data.sdp,
            });
          } else if (data.type === "error") this.finish(data.message);
          else if (data.type === "closed") {
            this.note(data);
            this.finish();
          } else this.note(data);
        } catch {
          this.finish("Unexpected server response.");
        }
      };
      ws.onclose = () => this.finish("Connection closed before finalization.");
    } catch (err) {
      this.finish(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Microphone access denied. Allow access in your browser and retry."
          : "Could not open audio. Check your microphone and browser.",
      );
    }
  }
  setMuted(muted: boolean) {
    if (!this.mic || this.ending || this.closed) return;
    for (const track of this.mic.getAudioTracks()) track.enabled = !muted;
    this.note({ type: muted ? "muted" : "unmuted" });
  }
  end() {
    if (this.closed || this.ending) return;
    this.ending = true;
    this.mic?.getTracks().forEach((t) => t.stop());
    this.note({ type: "ending" });
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send("close");
      clearTimeout(this.timer);
      this.timer = window.setTimeout(
        () => this.finish("Finalization incomplete."),
        4500,
      );
    } else this.finish();
  }
  finish(message?: string) {
    if (this.closed) return;
    this.note({ type: "ended", message });
    this.closed = true;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.recorder?.stop();
    this.mic?.getTracks().forEach((t) => t.stop());
    this.remote.srcObject = null;
    this.pc.close();
    this.ws?.close();
    void this.ctx.close();
    this.level(0);
  }
}
