import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const rootDir = path.dirname(url.fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const server = http.createServer((request, response) => {
  const pathname = request.url === "/" ? "/index.html" : request.url;
  const filePath = path.join(rootDir, pathname);

  if (!filePath.startsWith(rootDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const ext = path.extname(filePath);
  response.writeHead(200, { "Content-Type": mimeTypes[ext] || "text/plain; charset=utf-8" });
  response.end(fs.readFileSync(filePath));
});

server.listen(port, () => {
  process.stdout.write(`Treasure Dash listening on http://127.0.0.1:${port}\n`);
});
