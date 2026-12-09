// The student's question as a photo: a sample drawn as a paper in a printed-photo frame (the module's .photo), or the
// uploaded camera picture. © 2026 Ali Unal, https://github.com/alivnal
import type { Question } from "../../shared/types";

export function QuestionPhoto({ q, size = "sm" }: { q: Question; size?: "sm" | "lg" }) {
  if (q.photo) {
    return (
      <div className={`photo ${size}`}>
        <img src={q.photo} alt="Sorunun fotoğrafı" />
      </div>
    );
  }
  return <SamplePaper id={q.sampleId} size={size} />;
}

export function SamplePaper({ id, size = "sm" }: { id: string | null; size?: "sm" | "lg" | "xs" }) {
  return (
    <div className={`photo ${size}`} role="img" aria-label="Sorunun fotoğrafı">
      <div className="paper">
        <svg viewBox="0 0 236 164" aria-hidden>
          <text x="12" y="22" className="pp-no">7.</text>
          <rect x="34" y="12" width="168" height="6" rx="3" className="pp-bar" />
          <rect x="34" y="26" width="130" height="6" rx="3" className="pp-bar" />
          {id === "kesir" ? (
            <g transform="translate(40 50)">
              <path d="M0 0 L40 0 L40 40 Z M40 40 L80 80 L40 80 Z" className="pp-shade" />
              <rect x="0" y="0" width="80" height="80" className="pp-line" />
              <path d="M0 0 L80 80 M80 0 L0 80 M40 0 L40 80 M0 40 L80 40" className="pp-line" />
              <text x="112" y="34" className="pp-t">Boyalı kısım</text>
              <text x="112" y="52" className="pp-t">oranı kaçtır?</text>
            </g>
          ) : id === "isaret" ? (
            <g>
              <text x="118" y="86" textAnchor="middle" className="pp-eq">(−2)·(−2) − (−2)·(+3)</text>
              <text x="118" y="118" textAnchor="middle" className="pp-t">A) −10  B) −2  C) 2  D) 10  E) 12</text>
            </g>
          ) : (
            <g>
              <g transform="translate(36 56)">
                {Array.from({ length: 48 }, (_, i) => <circle key={i} cx={(i % 8) * 9 + 4} cy={Math.floor(i / 8) * 7.8 + 4} r={2.6} className="pp-dot" />)}
              </g>
              <text x="126" y="90" className="pp-eq">6 × 8 = ?</text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
