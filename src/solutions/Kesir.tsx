// Ortaokul tutor solution: the fraction of a square painted (the module's "Kesir Problemleri", 7 Dec 2026).
// Steps (shared/solutions.ts): 1 Toplam parça 0:03-0:11, 2 Boyalı parça 0:11-0:20, 3 Oran 0:20-0:30.
// © 2026 Ali Unal, https://github.com/alivnal
import { Frac } from "./Frac";
import { circlePath, InkLayer, InkPath, LINE, Paper, Pop, Print, SHADE, Write } from "./ink";

const X = 96, Y = 176, S = 400;
const P = { TL: [X, Y], TR: [X + S, Y], BR: [X + S, Y + S], BL: [X, Y + S], T: [X + S / 2, Y], R: [X + S, Y + S / 2], B: [X + S / 2, Y + S], L: [X, Y + S / 2], C: [X + S / 2, Y + S / 2] } as const;
type K = keyof typeof P;
// The eight triangles round the centre, numbered as the tutor counts them; 1 and 5 are painted.
const TRI: [K, K][] = [["TL", "T"], ["T", "TR"], ["TR", "R"], ["R", "BR"], ["BR", "B"], ["B", "BL"], ["BL", "L"], ["L", "TL"]];
const PAINTED = [0, 4];
const tri = (i: number) => {
  const [a, b] = TRI[i];
  return `M${P.C[0]} ${P.C[1]} L${P[a][0]} ${P[a][1]} L${P[b][0]} ${P[b][1]} Z`;
};
const centroid = (i: number) => {
  const [a, b] = TRI[i];
  return [(P.C[0] + P[a][0] + P[b][0]) / 3, (P.C[1] + P[a][1] + P[b][1]) / 3];
};
const OPTIONS = [["A)", 1, 2], ["B)", 1, 3], ["C)", 1, 4], ["D)", 1, 8]] as const;

export function Kesir() {
  return (
    <Paper>
      <Print x={64} y={34} size={33} width={1150}>
        Eş parçalara ayrılmış olan şekilde, boyalı parçaların alanları toplamının şeklin toplam alanına oranı kaçtır?
      </Print>
      {/* the printed figure */}
      <svg viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <g opacity={1}>
          {PAINTED.map((i) => <path key={i} d={tri(i)} fill={SHADE} />)}
          <rect x={X} y={Y} width={S} height={S} fill="none" stroke={LINE} strokeWidth={3} />
          <path d={`M${P.TL[0]} ${P.TL[1]} L${P.BR[0]} ${P.BR[1]} M${P.TR[0]} ${P.TR[1]} L${P.BL[0]} ${P.BL[1]} M${P.T[0]} ${P.T[1]} L${P.B[0]} ${P.B[1]} M${P.L[0]} ${P.L[1]} L${P.R[0]} ${P.R[1]}`} stroke={LINE} strokeWidth={3} />
        </g>
      </svg>
      {OPTIONS.map(([k, n, d], i) => (
        <Print key={k} at={0.4} x={64 + i * 170} y={612} size={34} weight={550}>
          {k} <Frac n={n} d={d} />
        </Print>
      ))}

      {/* step 1, Toplam parça: the tutor numbers the triangles */}
      {TRI.map((_, i) => {
        const [cx, cy] = centroid(i);
        return <Pop key={i} at={3.6 + i * 0.5} x={cx} y={cy} size={38}>{i + 1}</Pop>;
      })}
      <Write at={8.4} dur={1.8} x={590} y={146} size={66}>8 eş üçgen</Write>

      {/* step 2, Boyalı parça: the painted ones are circled in ink */}
      <InkLayer>
        <InkPath d={tri(0)} at={11.4} dur={1.2} width={7} fill="#2b81fc" fillOpacity={0.16} />
        <InkPath d={tri(4)} at={12.8} dur={1.2} width={7} fill="#2b81fc" fillOpacity={0.16} />
        {/* step 3: the answer circled, then the option */}
        <InkPath d={circlePath(790, 526, 46, 84)} at={27.3} dur={1.2} width={6} />
        <InkPath d={circlePath(446, 652, 84, 60)} at={28.7} dur={0.9} width={6} />
      </InkLayer>
      <Write at={14.4} dur={1.8} x={590} y={226} size={66}>2&apos;si boyalı</Write>

      {/* step 3, Oran */}
      <Write at={20.4} dur={2.6} x={590} y={312} size={44}>
        Oran = <Frac n="boyalı" d="toplam" />
      </Write>
      <Write at={23.4} dur={1.6} x={590} y={452} size={66}>
        <Frac n={2} d={8} />
      </Write>
      <Write at={25.4} dur={1.6} x={704} y={452} size={66}>
        = <Frac n={1} d={4} />
      </Write>
    </Paper>
  );
}
