// "Durumlar" (#/durumlar): every state of the Kunduz app side by side, each in a phone at 390 x 844, so the set can be
// shared (also on the static GitHub Pages build). The level switch on top is the lab's: Kunduz shows on İlkokul only, as
// in the app. "Tekrar oynat" mounts a phone again, so its drawing plays once more.
// © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useState, type ReactNode } from "react";
import { setLevel, setStateLook, useFlags, useLevel, useStateLook } from "../lib/settings";
import { Segmented } from "../student/Lab";
import { SamplePaper } from "../student/QuestionPaper";
import { AppHeader, Composer } from "../student/StudentView";
import {
  AppError, EmptyWeek, NoComment, NoQuestion, NotFound, OfflineError, OpenLoader, SendFailed, SendingLoader, SentTick,
  SolutionFailed, SolutionLoader, useKun, type Kun,
} from "./States";

/** A phone's screen: `replay` plays it again (Tekrar dene, Yenile). */
type Item = { id: string; name: string; where: string; screen: (kun: Kun, replay: () => void) => ReactNode };
type Group = { title: string; items: Item[] };

/**
 * Asking (Soru sor, the composer, Tekrar gönder, Değiştir) goes to the app's main page with Soru Sor open (Ali, 9 Dec
 * 2026: on the Durumlar page "soru gönder yapınca ana sayfaya geri dönmüyor").
 */
const toAsk = () => { location.hash = "#/soru"; };

const GROUPS: Group[] = [
  {
    title: "Yükleniyor",
    items: [
      { id: "open", name: "İlk açılış", where: "Uygulama açılırken, sorular gelene kadar (250 ms'den uzun sürerse).", screen: (k) => <OpenDemo kun={k} /> },
      { id: "sending", name: "Soru gidiyor", where: "Soru Sor'da Gönder'e basınca, gönderim 300 ms'den uzun sürerse.", screen: (k) => <InApp><SendingLoader kun={k} /></InApp> },
      { id: "solution", name: "Çözüm açılıyor", where: "Eğitmenin çözümü gelip player hazırlanırken.", screen: (k) => <InApp><SolutionLoader kun={k} /></InApp> },
    ],
  },
  {
    title: "Hata",
    items: [
      { id: "offline", name: "Bağlantı yok", where: "Bir gönderim sunucuya ulaşamayınca; açılışta 6 sn bağlanamayınca.", screen: (k, replay) => <InApp><OfflineError kun={k} onRetry={replay} /></InApp> },
      { id: "sendfail", name: "Soru gönderilemedi", where: "Sunucu soruyu kabul etmeyince; mesaj sunucudan gelir.", screen: (k) => <InApp><SendFailed kun={k} onRetry={toAsk} onBack={toAsk} /></InApp> },
      { id: "solfail", name: "Çözüm açılmadı", where: "Çözüldü denen sorunun çözümü bu uygulamada yoksa.", screen: (k, replay) => <InApp><SolutionFailed kun={k} onRetry={replay} /></InApp> },
      { id: "404", name: "404 · sayfa yok", where: "Uygulamanın bilmediği bir #/ adresi, ör. #/yok.", screen: (k) => <Full><NotFound kun={k} /></Full> },
      { id: "crash", name: "Uygulama hatası", where: "Bir ekran çizilirken hata çıkınca (error boundary).", screen: (_k, replay) => <Full><AppError onReload={replay} /></Full> },
    ],
  },
  {
    title: "Boş ekran",
    items: [
      { id: "noq", name: "Henüz soru yok", where: "Eğitmen ekranında soru listesi boşken.", screen: (k) => <InApp title="Sorular"><NoQuestion who="tutor" kun={k} /></InApp> },
      { id: "week", name: "Bu hafta boş", where: "Sayaç kartı, haftada anlaşılan soru yokken.", screen: (k) => <InApp><EmptyWeek onAsk={toAsk} kun={k} /></InApp> },
      { id: "nocom", name: "Yorum yok", where: "Lise · YKS çözümünde henüz saniyeye yorum yokken.", screen: (k) => <InApp title="İşaret kuralları"><NoComment kun={k} /></InApp> },
    ],
  },
  {
    title: "Küçük etkileşimler",
    items: [
      {
        id: "micro", name: "Bas, gönder, ışık",
        where: "Butona basınca küçülür; gönderilen sorunun saatinin yanına tik çizilir; açılışta soru alanından bir kez ışık geçer. Hareket azaltmada hepsi durur.",
        screen: () => <InApp><Micro /></InApp>,
      },
    ],
  },
];

/** The open loader as the app plays it: here the store "comes" after 3.6 s, so the eyes' finish shows too. */
function OpenDemo({ kun }: { kun: Kun }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setDone(true), 3600);
    return () => clearTimeout(t);
  }, []);
  return <OpenLoader kun={kun} done={done} />;
}

/** The app's own frame around a state: its line header and the composer, the state in the chat. */
function InApp({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <>
      <AppHeader title={title} />
      <div className="chat stx-chat">{children}</div>
      <Composer onAsk={toAsk} toast={null} />
    </>
  );
}

/** A state that has the whole screen (404, the app error): centred in height, on the same left edge. */
function Full({ children }: { children: ReactNode }) {
  return <div className="dur-full">{children}</div>;
}

/** The small interactions as the app has them: a sent question with its tick, a button to press, the field's light. */
function Micro() {
  const [got, setGot] = useState(false);
  return (
    <div className="mx">
      <div className="me">
        <SamplePaper id="carpma" size="sm" />
        <span className="me-time">12:04<SentTick fresh /></span>
      </div>
      <div className="kai">
        <p>Sorunun fotoğrafını aldım.</p>
        <p>Sorunu en uygun eğitmene ilettim. Çözüm gelince haber vereceğim.</p>
      </div>
      <button type="button" className={`got${got ? " done" : ""}`} onClick={() => setGot((g) => !g)}>
        {got ? (
          <><svg viewBox="0 0 18 18" aria-hidden><path d="M3.5 9.5l3.6 3.6L14.5 5.5" /></svg>Anladın, sayıldı</>
        ) : (
          <><i aria-hidden />Şimdi anladım</>
        )}
      </button>
    </div>
  );
}

export function Durumlar() {
  const [runs, setRuns] = useState<Record<string, number>>({});
  const level = useLevel();
  const flags = useFlags(level);
  const kun = useKun(flags.kunduz && level === "ilk");
  const look = useStateLook();
  return (
    <div className="dur">
      <header className="dur-h">
        <a className="link" href="#/">Lab'a dön</a>
        <h1>Durumlar</h1>
        <p>Kunduz app'inin yükleniyor, hata ve boş ekranları ve küçük etkileşimleri, kampanyanın çizgi dünyasında. Her biri telefon boyunda, gerçek kodla çalışıyor; İlkokul'da line beaver, Ortaokul ve Lise · YKS'te logodaki gözler (Gözler) ya da yalnız çizim (Sade).</p>
        <div className="dur-seg"><Segmented level={level} onLevel={setLevel} /></div>
        <div className="dur-look" role="radiogroup" aria-label="Kunduz olmayan seviyelerde">
          <span>Ortaokul ve Lise · YKS</span>
          {([["logo", "Gözler"], ["plain", "Sade"]] as const).map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={look === v} className={`chip${look === v ? " on" : ""}`} onClick={() => setStateLook(v)}>{label}</button>
          ))}
        </div>
        <button type="button" className="link" onClick={() => setRuns((r) => Object.fromEntries(GROUPS.flatMap((g) => g.items).map((it) => [it.id, (r[it.id] ?? 0) + 1])))}>
          Hepsini tekrar oynat
        </button>
      </header>
      {GROUPS.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h2 className="dur-group">{g.title}</h2>
          <div className="dur-grid">
            {g.items.map((it) => (
              <figure key={it.id} className="dur-item" id={`d-${it.id}`}>
                <div className="dur-phone" key={`${level}-${look}-${runs[it.id] ?? 0}`}>{it.screen(kun, () => setRuns((r) => ({ ...r, [it.id]: (r[it.id] ?? 0) + 1 })))}</div>
                <figcaption>
                  <b>{it.name}</b>
                  <span>{it.where}</span>
                  <button type="button" className="link" onClick={() => setRuns((r) => ({ ...r, [it.id]: (r[it.id] ?? 0) + 1 }))}>Tekrar oynat</button>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
