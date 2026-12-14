// Forwards /api/* to the HelpHub Spring Boot API on Render.
//
// The backend only accepts browser requests from a single configured origin,
// so calling it directly from the Netlify site fails with "Invalid CORS request".
// Serving the API from the site's own /api path makes every call same-origin for
// the browser; this function drops the browser's Origin header before forwarding,
// so the backend handles it like any server-to-server request.

const API_ORIGIN = "https://helphub1.onrender.com";

const DROP_REQUEST_HEADERS = ["origin", "referer", "host", "cookie", "x-forwarded-host"];
const DROP_RESPONSE_HEADERS = [
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "access-control-allow-origin",
  "access-control-allow-credentials",
  "set-cookie",
];

export default async (req: Request) => {
  const url = new URL(req.url);
  const target = new URL(url.pathname + url.search, API_ORIGIN);

  const headers = new Headers(req.headers);
  for (const name of DROP_REQUEST_HEADERS) headers.delete(name);

  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: "manual",
    });
  } catch {
    return Response.json(
      { status: 502, error: "Bad Gateway", message: "The HelpHub API could not be reached. Please try again." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const name of DROP_RESPONSE_HEADERS) responseHeaders.delete(name);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
};

export const config = {
  path: "/api/*",
};
