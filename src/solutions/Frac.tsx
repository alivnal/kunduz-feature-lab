// A stacked fraction in the current font and colour. © 2026 Ali Unal, https://github.com/alivnal
import type { ReactNode } from "react";

export function Frac({ n, d }: { n: ReactNode; d: ReactNode }) {
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", verticalAlign: "middle", margin: "0 0.1em", lineHeight: 1 }}>
      <span>{n}</span>
      <span style={{ alignSelf: "stretch", height: "0.07em", minHeight: 2, background: "currentColor", margin: "0.08em 0", borderRadius: 4 }} />
      <span>{d}</span>
    </span>
  );
}
