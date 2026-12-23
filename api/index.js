import app from "../Backend/app.js";

// O rewrite pode entregar a URL original ou o destino com o caminho em ?path=.
export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/index" && url.searchParams.has("path")) {
    const path = url.searchParams.get("path");
    url.searchParams.delete("path");
    url.pathname = "/api/" + path;
    req.url = url.pathname + url.search;
  }
  return app(req, res);
}
