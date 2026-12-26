// Stands in for Gemini, so research can be tried without a key: node --import ./test/fake-gemini.js src/server.js
const realFetch = globalThis.fetch;

/** Tests change these to see how the app copes. */
export const fake = { requests: [], suggestions: null, facts: null, changes: null, unreadable: [], status: 200, delay: 0 };

function value(schema, path) {
  if (schema.type === "object") return Object.fromEntries(Object.entries(schema.properties).map(([k, s]) => [k, value(s, k)]));
  if (schema.type === "array") return path === "sources" ? [0, 1, 999] : [value(schema.items, path)];
  if (schema.type === "integer") return 60;
  if (schema.type === "boolean") return true;
  return schema.enum ? schema.enum[0] : `Example ${path}`;
}

const suggest = () => Array.from({ length: 5 }, (_, i) => ({ name: `Rival ${i + 1}`, site: `https://www.rival${i + 1}.example/`, type: "Direct" }));

globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith("https://generativelanguage.googleapis.com/")) return realFetch(url, options);
  const body = JSON.parse(options.body);
  fake.requests.push(body);
  await new Promise((r) => setTimeout(r, fake.delay || Number(process.env.FAKE_DELAY ?? 0)));
  if (fake.status !== 200) return Response.json({ error: { code: "test", message: "test" } }, { status: fake.status });
  const schema = body.response_format.schema;
  const answer = value(schema);
  if (schema.properties.competitors) answer.competitors = fake.suggestions ?? suggest();
  if (schema.properties.changes) {
    answer.facts = fake.facts ?? answer.facts;
    answer.changes = fake.changes ?? answer.changes;
  }
  if (schema.properties.rows) {
    const { companies } = JSON.parse(body.input.split("DATA:\n")[1]);
    answer.rows = [{ label: "Open API", cells: companies.map((_, i) => (i ? "Yes" : "No")) }, { label: "Wrong length", cells: ["x"] }];
  }
  const pages = body.input.match(/^https:\/\/\S+$/gm) ?? [];
  return Response.json({
    status: "completed",
    steps: [
      ...(body.tools ? [{ type: "url_context_result", call_id: "1", result: pages.map((page) => ({ url: page, status: page.endsWith("/pricing") || fake.unreadable.some((u) => page.includes(u)) ? "error" : "success" })) }] : []),
      { type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] },
    ],
  });
};
