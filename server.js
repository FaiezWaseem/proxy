import http from "node:http";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);
const TARGET_URL = new URL(process.env.TARGET_URL ?? "https://httpbin.org");

function buildTargetUrl(req) {
  const requestUrl = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const targetUrl = new URL(requestUrl.pathname, TARGET_URL);
  targetUrl.search = requestUrl.search;
  return targetUrl;
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(chunk);
    });

    req.on("end", () => {
      resolve(chunks.length ? Buffer.concat(chunks) : null);
    });

    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if ((req.url ?? "/") === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, target: TARGET_URL.toString() }));
    return;
  }

  try {
    const body = await collectBody(req);
    const targetUrl = buildTargetUrl(req);
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          headers.append(key, item);
        }
        continue;
      }

      headers.set(key, value);
    }

    headers.set("host", targetUrl.host);

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: body && !["GET", "HEAD"].includes(req.method ?? "GET") ? body : undefined,
      redirect: "manual"
    });

    const responseHeaders = Object.fromEntries(upstream.headers.entries());
    res.writeHead(upstream.status, responseHeaders);
    const responseBody = Buffer.from(await upstream.arrayBuffer());
    res.end(responseBody);
  } catch (error) {
    res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        error: "Bad gateway",
        message: error instanceof Error ? error.message : "Unknown proxy error"
      })
    );
  }
});

server.listen(PORT, () => {
  console.log(`Proxy test server listening on http://127.0.0.1:${PORT}`);
  console.log(`Forwarding requests to ${TARGET_URL.toString()}`);
});
