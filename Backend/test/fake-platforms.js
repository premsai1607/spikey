// Stands in for YouTube, Instagram and X. Load it after fake-gemini.js: it passes on what is not theirs.
const next = globalThis.fetch;

/** `counts` has a number per account, or "hidden". An account that is not in it does not exist. */
export const platform = { counts: {}, status: 200, requests: [] };

const keys = { youtubeKey: "secret-y", instagram: { token: "secret-i", userId: "1784" }, xToken: "secret-x" };
/** Runs a test on a server that has all the keys, and takes them away again. */
export const withKeys = (env, fn) => async () => {
  Object.assign(platform, { counts: {}, status: 200, requests: [] });
  Object.assign(env, keys);
  try {
    await fn();
  } finally {
    for (const key of Object.keys(keys)) env[key] = undefined;
  }
};

globalThis.fetch = async (address, options) => {
  const url = new URL(address);
  if (!["youtube.googleapis.com", "graph.facebook.com", "api.x.com"].includes(url.hostname)) return next(address, options);
  platform.requests.push({ url: url.href, headers: options.headers });
  const reply = (body, status = 200) => Response.json(body, { status });
  if (platform.status !== 200) return reply({ error: { code: platform.status } }, platform.status);
  if (url.hostname === "youtube.googleapis.com") {
    const count = platform.counts[url.searchParams.get("forHandle") ?? url.searchParams.get("id")];
    if (count === undefined) return reply({ pageInfo: { totalResults: 0 } });
    return reply({ items: [{ statistics: { subscriberCount: String(count === "hidden" ? 0 : count), hiddenSubscriberCount: count === "hidden" } }] });
  }
  if (url.hostname === "api.x.com") {
    const count = platform.counts[url.pathname.split("/").at(-1)];
    return reply(count === undefined ? { errors: [{ title: "Not Found Error" }] } : { data: { public_metrics: { followers_count: count } } });
  }
  const count = platform.counts[url.searchParams.get("fields").match(/username\((.+?)\)/)[1]];
  return count === undefined ? reply({ error: { code: 110, error_subcode: 2207013 } }, 400) : reply({ business_discovery: { followers_count: count } });
};
