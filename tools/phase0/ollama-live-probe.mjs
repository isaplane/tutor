import { assertLocalModel, streamOllama, structuredArithmetic } from "./ollama-wire.mjs";

const modelIndex = process.argv.indexOf("--model");
const model = modelIndex >= 0 ? process.argv[modelIndex + 1] : undefined;
if (!model || model.startsWith("--") || model.endsWith("-cloud") || model.includes("/")) {
  throw new Error("Specify an installed local model with --model; cloud routes are refused");
}
const url = "http://127.0.0.1:11434/api/chat";
await assertLocalModel(url, model, AbortSignal.timeout(10_000));
let text = "";
for await (const part of streamOllama(url, {
  model, messages: [{ role: "user", content: "Explain the difference between a mean and a median in two short sentences." }],
}, AbortSignal.timeout(120_000))) text += part;
if (!text.trim()) throw new Error("Empty real-model instructional output");
const answer = await structuredArithmetic(url, model, AbortSignal.timeout(120_000));
console.log(JSON.stringify({ provider: "ollama", model, processing: "local", streaming: "passed", instructionalText: text, structuredResult: answer }, null, 2));
