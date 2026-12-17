# Hearth voice booking

A Next.js and TypeScript browser prototype for simulated AC repair, plumbing and electrical maintenance bookings. The browser connects to GPT-Live 1.1 over WebRTC. The [FastAPI backend](https://github.com/Hanzzalaaa/hearth-voice-backend) asks the published Agentplace Luna agent for booking decisions and checks them before saving a simulated appointment.

[Published agent](https://4jl6aglueg2l.run.agentplace.io/) · [Test recordings, latency and before/after results](reports/README.md)

## Run locally

Use Node.js 22 and npm 10. In a terminal, run the following commands.

```bash
git clone https://github.com/Hanzzalaaa/hearth-voice-frontend.git frontend
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The [architecture diagram](http://localhost:3000/architecture) and [performance dashboard](http://localhost:3000/performance) work without a backend or API key. The dev and production builds copy six bundled test recordings from `reports/live` into `public/test-calls`.

## Make a test call

1. Follow the [backend setup](https://github.com/Hanzzalaaa/hearth-voice-backend#run-locally) in a second terminal. Keep both terminals running. The default WebSocket URL is `ws://127.0.0.1:8000/voice`. A different server address can be set with `NEXT_PUBLIC_VOICE_URL` before starting or building the frontend. Keep all provider keys in the backend.
2. In Chrome, open the homepage, choose **Start conversation** and allow microphone access. Live calls may cost money. Use fictional details.
3. Ask for an AC repair tomorrow at 3 PM under the name Sam. Interrupt the recap and change the name to Alex. Check the updated details before confirming.
4. End the conversation. Review the booking reference and **Session diagnostics**. Exports can contain caller speech and personal data. Keep them private.

## Offline checks

```bash
npm run typecheck
npm run build
npm start
```

For browser tests, stop the server and make sure port 31837 is free. Install FFmpeg with the flite filter, then run the following commands.

```bash
npx playwright install chromium
npm test
```

The Playwright suite uses simulated microphones, local WebRTC peers and mocked control messages. The optional `scripts/live-test.sh` uses paid services and expects the backend in a sibling `backend` directory. To use that separate script, rebuild with `NEXT_PUBLIC_VOICE_URL=ws://127.0.0.1:31838/voice npm run build` first.
