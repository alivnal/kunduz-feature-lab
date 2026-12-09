// Vite plugin that serves the lab's shared store on the dev (and preview) server: a small JSON API, a Server-Sent
// Events stream that pushes the whole state to every open device, and the uploaded question photos.
// © 2026 Ali Unal, https://github.com/alivnal
import { randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import type { Connect, Plugin } from "vite";
import { solutionById } from "../shared/solutions.ts";
import type { LabState } from "../shared/types.ts";
import { loadState, saveState } from "./persist.ts";
import { addComment, addQuestion, answerComment, claimQuestion, replyComment, resetState, resolveComment, solveQuestion, StoreError } from "./store.ts";

const MAX_BODY = 12 * 1024 * 1024;
const PHOTO = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new StoreError("Dosya çok büyük", 413));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        reject(new StoreError("JSON okunamadı"));
      }
    });
    req.on("error", reject);
  });
}

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};

/** IPv4 addresses other devices on the network can reach (Wi-Fi, Ethernet), for the "open on the phone" link. */
export function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) for (const a of list ?? []) if (a.family === "IPv4" && !a.internal) out.push(a.address);
  return out;
}

export function labStore({ dataDir }: { dataDir: string }): Plugin {
  const file = join(dataDir, "store.json");
  const uploads = join(dataDir, "uploads");
  let state: LabState = loadState(file);
  const clients = new Set<ServerResponse>();

  const commit = (next: LabState) => {
    if (next === state) return;
    state = next;
    saveState(file, state);
    const msg = `data: ${JSON.stringify(state)}\n\n`;
    for (const c of clients) c.write(msg);
  };

  const savePhoto = (dataUrl: unknown): string => {
    const m = typeof dataUrl === "string" ? PHOTO.exec(dataUrl) : null;
    if (!m) throw new StoreError("Fotoğraf okunamadı");
    mkdirSync(uploads, { recursive: true });
    const name = `${randomUUID()}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
    writeFileSync(join(uploads, name), Buffer.from(m[2], "base64"));
    return `/uploads/${name}`;
  };

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? "/", "http://lab");
    const path = url.pathname;

    if (req.method === "GET" && path.startsWith("/uploads/")) {
      const name = path.slice("/uploads/".length);
      const f = join(uploads, name);
      if (!/^[\w-]+\.(jpg|png|webp)$/.test(name) || !existsSync(f)) return send(res, 404, { error: "Yok" });
      res.setHeader("Content-Type", name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return void createReadStream(f).pipe(res);
    }
    if (!path.startsWith("/api/")) return next();

    try {
      if (req.method === "GET" && path === "/api/state") return send(res, 200, state);
      if (req.method === "GET" && path === "/api/info") return send(res, 200, { lan: lanAddresses() });
      if (req.method === "GET" && path === "/api/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
        res.write(`retry: 1500\ndata: ${JSON.stringify(state)}\n\n`);
        clients.add(res);
        // A comment line every 20 s keeps phones and proxies from dropping a quiet stream.
        const ping = setInterval(() => res.write(": ping\n\n"), 20000);
        req.on("close", () => {
          clearInterval(ping);
          clients.delete(res);
        });
        return;
      }
      if (req.method !== "POST") return send(res, 405, { error: "Yöntem desteklenmiyor" });

      const body = await readJson(req);
      let m: RegExpExecArray | null;
      if (path === "/api/questions") {
        const photo = body.photo != null ? savePhoto(body.photo) : null;
        const { state: next, question } = addQuestion(state, { level: body.level, sampleId: body.sampleId, photo });
        commit(next);
        return send(res, 201, question);
      }
      if ((m = /^\/api\/questions\/([\w-]+)\/claim$/.exec(path))) {
        commit(claimQuestion(state, m[1]));
        return send(res, 200, { ok: true });
      }
      if ((m = /^\/api\/questions\/([\w-]+)\/solve$/.exec(path))) {
        commit(solveQuestion(state, m[1], body.solutionId, (id) => !!solutionById(id)));
        return send(res, 200, { ok: true });
      }
      if (path === "/api/comments") {
        const { state: next, comment } = addComment(state, { questionId: body.questionId, t: body.t, text: body.text, annotation: body.annotation });
        commit(next);
        return send(res, 201, comment);
      }
      if ((m = /^\/api\/comments\/([\w-]+)\/answer$/.exec(path))) {
        commit(answerComment(state, m[1], { text: body.text, annotation: body.annotation }));
        return send(res, 200, { ok: true });
      }
      if ((m = /^\/api\/comments\/([\w-]+)\/reply$/.exec(path))) {
        commit(replyComment(state, m[1], { by: body.by, text: body.text }));
        return send(res, 200, { ok: true });
      }
      if ((m = /^\/api\/comments\/([\w-]+)\/resolve$/.exec(path))) {
        commit(resolveComment(state, m[1]));
        return send(res, 200, { ok: true });
      }
      if (path === "/api/reset") {
        commit(resetState(state));
        return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: "Bulunamadı" });
    } catch (e) {
      const err = e as StoreError;
      return send(res, err.status ?? 500, { error: err.message || "Hata" });
    }
  };

  return {
    name: "kunduz-lab-store",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
