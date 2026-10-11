/** Small feasibility transport; not an application provider implementation. */
export async function assertLocalModel(baseUrl, model, signal) {
  const response = await fetch(new URL("/api/show", baseUrl), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model }), signal,
  });
  if (!response.ok) throw new Error(`Model inspection HTTP ${response.status}`);
  const details = await response.json();
  if (details.remote_host || details.remote_model || !details.model_info || !Object.keys(details.model_info).length) {
    throw new Error("Model is remote or local weights cannot be verified");
  }
}

export async function* streamOllama(url, body, signal) {
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }), signal,
  });
  if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
  if (!response.body) throw new Error("Missing response body");
  const decoder = new TextDecoder();
  let buffer = "";
  let complete = false;
  function parse(line) {
    const frame = JSON.parse(line);
    if (frame.error) throw new Error("Provider reported an error");
    if (typeof frame.message?.content !== "string" || typeof frame.done !== "boolean") {
      throw new Error("Invalid Ollama frame");
    }
    return frame;
  }
  function check(frame) {
    if (complete) throw new Error("Frame after completion");
    if (frame.done) {
      if (frame.done_reason && frame.done_reason !== "stop") {
        throw new Error("Provider did not complete normally");
      }
      complete = true;
    }
    return frame.message.content;
  }
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let newline;
    while ((newline = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield check(parse(line));
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) yield check(parse(buffer.trim()));
  if (!complete) throw new Error("Stream ended without completion");
}

export async function structuredArithmetic(url, model, signal) {
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal,
    body: JSON.stringify({
      model, stream: false,
      messages: [{ role: "user", content: "Compute 7 + 5. Return only a JSON object with integer field answer." }],
      format: { type: "object", properties: { answer: { type: "integer" } }, required: ["answer"], additionalProperties: false },
      options: { temperature: 0 },
    }),
  });
  if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
  const result = await response.json();
  if (result.done !== true || result.error || (result.done_reason && result.done_reason !== "stop") || typeof result.message?.content !== "string") {
    throw new Error("Incomplete structured response");
  }
  const parsed = JSON.parse(result.message.content);
  if (Object.keys(parsed).length !== 1 || !Number.isInteger(parsed.answer) || parsed.answer !== 12) {
    throw new Error("Invalid arithmetic result");
  }
  return parsed;
}
