import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEntry = path.join(__dirname, "index.js");

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(url, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw lastErr ?? new Error(`Timed out waiting for ${url}`);
}

describe("GET /api/health", () => {
  let child;
  let baseUrl;

  beforeAll(async () => {
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const env = { ...process.env, PORT: String(port), NO_WARMUP: "1" };
    delete env.ORIANE_API_KEY;
    delete env.YOUTUBE_API_KEY;

    child = spawn(process.execPath, [serverEntry], {
      env,
      stdio: "ignore",
    });
    await waitForHealth(`${baseUrl}/api/health`);
  });

  afterAll(() => {
    if (child && !child.killed) {
      child.kill("SIGTERM");
    }
  });

  it("responds ok without an Oriane API key", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      ok: true,
      app: "a-hill-like-mine",
      orianeConnected: false,
      youtubeConnected: false,
    });
  });
});
