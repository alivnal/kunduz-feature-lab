// The lab's own controls, kept apart from the Kunduz app: the level switch (The Architect #060 Segmented control),
// the feature switches, the phone link and the credit. © 2026 Ali Unal, https://github.com/alivnal
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { Level } from "../../shared/types";
import { api, STATIC } from "../lib/api";
import { useLocal, writeLocal } from "../lib/local";
import { FEATURES, LEVELS } from "../lib/levels";
import { clearUnderstood } from "../lib/progress";
import { AUTO_TUTOR_KEY, hasOverrides, resetFlags, setFlag, useFlags } from "../lib/settings";

/**
 * The approved Kunduz app concepts module (inspector share/kunduz-app-concepts/module @ 94757ab, 7 Dec 2026), every
 * level's beats on one page, copied unchanged into public/concepts (Ali, 9 Dec 2026: "concepts modülü de ... koyalım").
 */
export const CONCEPTS = `${import.meta.env.BASE_URL}concepts/index.html`;

export function Segmented({ level, onLevel }: { level: Level; onLevel: (l: Level) => void }) {
  const i = LEVELS.findIndex((l) => l.id === level);
  return (
    <div className="seg" role="radiogroup" aria-label="Seviye" style={{ "--i": i } as React.CSSProperties}>
      <span className="seg-thumb" aria-hidden />
      {LEVELS.map((l) => (
        <button key={l.id} type="button" role="radio" aria-checked={l.id === level} className={l.id === level ? "on" : ""} onClick={() => onLevel(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function LabBar({ level, onLevel, onOpen, online }: { level: Level; onLevel: (l: Level) => void; onOpen: () => void; online: boolean }) {
  return (
    <div className="labbar">
      <Segmented level={level} onLevel={onLevel} />
      <button type="button" className="lab-btn" onClick={onOpen} aria-label="Lab ayarları">
        <span className={`dot${online ? " on" : ""}`} title={online ? "Bağlı" : "Bağlantı yok"} />
        <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
      </button>
    </div>
  );
}

export function LabPanel({ level, onClose }: { level: Level; onClose: () => void }) {
  const flags = useFlags(level);
  const auto = useLocal<boolean>(AUTO_TUTOR_KEY, false);
  const [confirmReset, setConfirmReset] = useState(false);
  const lv = LEVELS.find((l) => l.id === level)!;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet lab" role="dialog" aria-modal="true" aria-label="Lab ayarları" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-h">
          <b>Lab ayarları</b>
          <button type="button" className="x" onClick={onClose} aria-label="Kapat">
            <svg viewBox="0 0 16 16" aria-hidden><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        </div>
        <p className="sheet-sub"><b>{lv.label}</b> · {lv.grades}. Seviye kendi özelliklerini açar; burada tek tek değiştirebilirsin.</p>
        <ul className="flags">
          {FEATURES.map((f) => (
            <li key={f.key}>
              <label className="flag">
                <span className="flag-t">
                  <b>{f.label}</b>
                  <span>{f.note}</span>
                </span>
                <input type="checkbox" role="switch" checked={flags[f.key]} onChange={(e) => setFlag(level, f.key, e.target.checked)} />
                <span className="switch" aria-hidden />
              </label>
            </li>
          ))}
          <li>
            <label className="flag">
              <span className="flag-t">
                <b>Otomatik eğitmen</b>
                <span>Tek cihazla denemek için: soru 2 sn sonra alınır, 6 sn sonra çözüm gelir.</span>
              </span>
              <input type="checkbox" role="switch" checked={auto} onChange={(e) => writeLocal(AUTO_TUTOR_KEY, e.target.checked || null)} />
              <span className="switch" aria-hidden />
            </label>
          </li>
        </ul>
        {hasOverrides(level) && (
          <button type="button" className="btn ghost sm" onClick={() => resetFlags(level)}>{lv.label} varsayılanına dön</button>
        )}
        <div className="lab-links">
          <a className="btn ghost" href="#/egitmen" target="_blank" rel="noreferrer">Eğitmen görünümünü aç</a>
          <a className="btn ghost" href="#/durumlar">Durumlar</a>
          <a className="btn ghost" href={CONCEPTS}>Konseptler</a>
          {confirmReset ? (
            <span className="confirm">
              Tüm sorular, yorumlar ve her cihazdaki sayaç silinsin mi?
              <button type="button" className="btn danger sm" onClick={async () => { await api.reset(); clearUnderstood(); setConfirmReset(false); }}>Sil</button>
              <button type="button" className="link" onClick={() => setConfirmReset(false)}>Vazgeç</button>
            </span>
          ) : (
            <button type="button" className="link" onClick={() => setConfirmReset(true)}>Her şeyi sıfırla</button>
          )}
        </div>
        <PhoneLink />
        <Credit />
      </div>
    </div>
  );
}

/** The address a phone on the same Wi-Fi opens, as a QR code. */
export function PhoneLink({ compact }: { compact?: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    api.info().then(({ lan }) => {
      const host = location.hostname === "localhost" || location.hostname === "127.0.0.1" ? lan[0] : location.hostname;
      if (!host || !live) return;
      // The static build lives under its base path (GitHub Pages: /<repo>/), on any network.
      const u = STATIC ? `${location.origin}${location.pathname}` : `${location.protocol}//${host}${location.port ? `:${location.port}` : ""}/`;
      setUrl(u);
      QRCode.toString(u, { type: "svg", margin: 1, color: { dark: "#2b81fc", light: "#ffffff" } }).then((s) => live && setSvg(s));
    }, () => {});
    return () => {
      live = false;
    };
  }, []);
  if (!url) return null;
  return (
    <div className={`phone-link${compact ? " compact" : ""}`}>
      <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} aria-label={`QR: ${url}`} role="img" />
      <div>
        <b>Telefonda aç</b>
        <span>{STATIC ? "Kamerayla okut; telefonda kendi başına çalışır:" : "Aynı Wi-Fi'da kamerayla okut:"}</span>
        <a href={url}>{url}</a>
      </div>
    </div>
  );
}

export function Credit() {
  return (
    <p className="credit">
      Kunduz feature lab · © 2026 Ali Unal · <a href="https://github.com/alivnal" target="_blank" rel="noreferrer">github.com/alivnal</a>
    </p>
  );
}

/** Wide screens: what the lab is, the phone link and the tutor view, beside the phone column. */
export function DesktopAside() {
  return (
    <aside className="aside">
      <p className="eyebrow">Kunduz feature lab</p>
      <h1>Dokunuşla, gerçekten çalışan hali.</h1>
      <p className="aside-b">Soldaki telefon öğrencinin ekranı. Soruyu buradan ya da telefondan gönder; çözümü <b>eğitmen görünümünden</b> gönder.</p>
      {STATIC && (
        <p className="aside-b">
          Bu sürüm tarayıcıda çalışır: öğrenci ve eğitmen bu tarayıcının iki sekmesinde canlı bağlı. Telefon ile bilgisayar
          arasında canlı bağlantı yok; telefonda tek başına denemek için Lab panelinden <b>Otomatik eğitmen</b>'i aç.
        </p>
      )}
      <div className="aside-links">
        <a className="btn primary" href="#/egitmen" target="_blank" rel="noreferrer">Eğitmen görünümünü aç</a>
        {/* The states set (9 Dec 2026): reachable from the main page during the presentation (Ali). */}
        <a className="btn ghost" href="#/durumlar">Durumlar</a>
        <a className="btn ghost" href={CONCEPTS}>Konseptler</a>
      </div>
      <PhoneLink compact />
      <Credit />
    </aside>
  );
}
