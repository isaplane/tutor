import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { assertLocalModel, streamOllama, structuredArithmetic } from "./ollama-wire.mjs";

async function fixture(handler, run) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/api/chat`;
  try { await run(url); }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}
async function collect(url, signal) {
  let text = "";
  for await (const part of streamOllama(url, { model: "fixture", messages: [] }, signal)) text += part;
  return text;
}
const frame = (text, done = false, extra = {}) => JSON.stringify({ message: { role: "assistant", content: text }, done, ...extra });

test("mock HTTP stream survives NDJSON and UTF-8 chunk boundaries", async () => {
  const payload = Buffer.from(frame("¿Qué?") + "\n" + frame("", true, { done_reason: "stop" }) + "\n");
  const splitInsideUtf8 = payload.indexOf(Buffer.from("¿")) + 1;
  await fixture(async (_req, res) => {
    res.setHeader("Content-Type", "application/x-ndjson");
    res.write(payload.subarray(0, splitInsideUtf8));
    await new Promise(setImmediate);
    res.write(payload.subarray(splitInsideUtf8, 61));
    await new Promise(setImmediate);
    res.end(payload.subarray(61));
  }, async url => assert.equal(await collect(url), "¿Qué?"));
});

test("loopback service cannot silently select a remote Ollama model", async () => {
  await fixture((_req, res) => res.end(JSON.stringify({ remote_model: "remote", remote_host: "https://ollama.com", model_info: {} })),
    async url => assert.rejects(assertLocalModel(url, "fixture"), /remote or local weights/));
});

test("model inspection accepts metadata for installed local weights", async () => {
  await fixture((_req, res) => res.end(JSON.stringify({ model_info: { "general.architecture": "llama" } })),
    async url => assert.doesNotReject(assertLocalModel(url, "fixture")));
});

test("mock structured response has an enforced request schema and correct answer", async () => {
  await fixture(async (req, res) => {
    let body = ""; for await (const chunk of req) body += chunk;
    const request = JSON.parse(body);
    assert.equal(request.stream, false);
    assert.deepEqual(request.format.required, ["answer"]);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ done: true, message: { content: '{"answer":12}' } }));
  }, async url => assert.deepEqual(await structuredArithmetic(url, "fixture"), { answer: 12 }));
});

test("HTTP missing-model errors do not count as completed inference", async () => {
  await fixture((_req, res) => { res.statusCode = 404; res.end('{"error":"model not found"}'); },
    async url => assert.rejects(collect(url), /HTTP 404/));
});

test("a stream cut off before done is rejected", async () => {
  await fixture((_req, res) => res.end(frame("unfinished") + "\n"),
    async url => assert.rejects(collect(url), /without completion/));
});

test("in-stream provider errors are surfaced", async () => {
  await fixture((_req, res) => res.end('{"error":"model unavailable"}\n'),
    async url => assert.rejects(collect(url), /reported an error/));
});

test("length-limited output is not treated as a normal completion", async () => {
  await fixture((_req, res) => res.end(frame("partial", true, { done_reason: "length" }) + "\n"),
    async url => assert.rejects(collect(url), /complete normally/));
});

test("malformed assessment output fails local validation", async () => {
  await fixture((_req, res) => res.end(JSON.stringify({ done: true, message: { content: '{"answer":"12"}' } })),
    async url => assert.rejects(structuredArithmetic(url, "fixture"), /Invalid arithmetic/));
});

test("cancellation aborts a pending HTTP stream", async () => {
  let signalRequest;
  const requestArrived = new Promise(resolve => { signalRequest = resolve; });
  await fixture((_req, res) => { res.writeHead(200); res.flushHeaders(); signalRequest(); }, async url => {
    const controller = new AbortController();
    const pending = collect(url, controller.signal);
    await requestArrived;
    controller.abort();
    await assert.rejects(pending, error => error.name === "AbortError");
  });
});
