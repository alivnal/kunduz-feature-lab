// © 2026 Ali Unal, https://github.com/alivnal
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, NETWORK_ERROR } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("POST errors (round 1 fix 6)", () => {
  it("a POST that cannot reach the server says so in Turkish, not the browser's \"Failed to fetch\"", async () => {
    expect(NETWORK_ERROR).toBe("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api.comment("q1", 4, "Burayı anlamadım", null)).rejects.toThrow(NETWORK_ERROR);
    await expect(api.answer("c1", "Bak", null)).rejects.toThrow(NETWORK_ERROR);
    await expect(api.reset()).rejects.toThrow(NETWORK_ERROR);
  });

  it("keeps the server's own Turkish error, and a status when there is none", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Yorum boş" }), { status: 400 })));
    await expect(api.comment("q1", 4, "", null)).rejects.toThrow("Yorum boş");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 502 })));
    await expect(api.reset()).rejects.toThrow("Hata 502");
  });

  it("returns the server's answer when the POST works", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 })));
    await expect(api.reset()).resolves.toEqual({ ok: true });
  });
});
