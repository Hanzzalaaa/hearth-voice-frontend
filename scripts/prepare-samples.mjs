import { copyFile, mkdir } from "node:fs/promises";

// Publish only the synthetic test calls. User recordings stay private.
const output = new URL("../public/test-calls/", import.meta.url);
await mkdir(output, { recursive: true });
for (const id of [
  "normal",
  "name",
  "unclear",
  "interrupt-before",
  "name-before",
  "retry",
]) {
  const file = id + ".flac";
  await copyFile(
    new URL("../../docs/reports/live/" + file, import.meta.url),
    new URL(file, output),
  );
}
