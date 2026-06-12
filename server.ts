import { createServer } from "http";
import { parse } from "url";
import next from "next";

const isProd = process.argv.includes("--prod") || process.env.NODE_ENV === "production";
const dev = !isProd;
const hostname = process.env.HOST || "0.0.0.0";
const port = parseInt(process.env.PORT || "8080", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Request error:", err);
      res.statusCode = 500;
      res.end("Internal Server Error");
    }
  }).listen(port, hostname, () => {
    console.log("");
    console.log("  Global Hearts — Custom Server");
    console.log("  ─────────────────────────────");
    console.log(`  Local:   http://localhost:${port}`);
    console.log(`  Network: http://${hostname === "0.0.0.0" ? "YOUR-IP" : hostname}:${port}`);
    console.log(`  Mode:    ${dev ? "development" : "production"}`);
    console.log("");
  });
});
