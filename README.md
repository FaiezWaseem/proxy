# Proxy Test Project

Simple Node.js reverse proxy for testing requests against an upstream target.

## Run

```bash
cd /home/faiezwaseem-openclaw/projects/proxy
npm start
```

## Environment

- `PORT`: local port for the proxy server. Default: `3000`
- `TARGET_URL`: upstream base URL. Default: `https://httpbin.org`

## Example

```bash
PORT=3000 TARGET_URL=https://httpbin.org npm start
curl http://127.0.0.1:3000/get?hello=world
curl http://127.0.0.1:3000/health
```

Any request path and query string sent to the proxy is forwarded to `TARGET_URL`.
