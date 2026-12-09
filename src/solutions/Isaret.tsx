// Lise · YKS tutor solution: a TYT sign-rules question (the module's "Sayı Kümeleri · Tam Sayılar", 7 Dec 2026).
// Steps (shared/solutions.ts): 1 İki eksi 0:03-0:11, 2 Farklı işaret 0:11-0:18, 3 Çıkarma 0:18-0:25, 4 Cevap 0:25-0:30.
// © 2026 Ali Unal, https://github.com/alivnal
import { circlePath, InkLayer, InkPath, Paper, Print, Write } from "./ink";

// The expression is printed in fixed boxes so the ink knows where each product sits.
const EX = 64, EY = 92, A_W = 270, M_W = 70;
const OPTIONS = ["A) −10", "B) −2", "C) 2", "D) 10", "E) 12"];
const OPT_X = (i: number) => 64 + i * 160;

export function Isaret() {
  return (
    <Paper>
      <Print x={64} y={30} size={33} width={1150}>Aşağıdaki işlemin sonucu kaçtır?</Print>
      <Print at={0.2} x={EX} y={EY} size={58} weight={650} style={{ display: "flex", whiteSpace: "nowrap" }}>
        <span style={{ width: A_W, textAlign: "center" }}>(−2)·(−2)</span>
        <span style={{ width: M_W, textAlign: "center" }}>−</span>
        <span style={{ width: A_W, textAlign: "center" }}>(−2)·(+3)</span>
      </Print>
      {OPTIONS.map((o, i) => (
        <Print key={o} at={0.5} x={OPT_X(i)} y={196} size={32} weight={550}>{o}</Print>
      ))}

      <InkLayer>
        <InkPath d={`M${EX + 14} 176 q ${A_W / 2 - 14} 8 ${A_W - 28} -2`} at={3.4} dur={1} width={6} />
        <InkPath d={`M${EX + A_W + M_W + 14} 176 q ${A_W / 2 - 14} 8 ${A_W - 28} -2`} at={11.4} dur={1} width={6} />
        <InkPath d={circlePath(176, 622, 60, 52)} at={27} dur={1.2} width={6} />
        <InkPath d={circlePath(OPT_X(3) + 48, 216, 70, 36)} at={28.5} dur={0.9} width={6} />
      </InkLayer>

      <Write at={5} dur={2.4} x={64} y={276} size={58}>(−2)·(−2) = +4</Write>
      <Write at={8} dur={1.8} x={620} y={290} size={40} weight={550}>aynı işaret → artı</Write>

      <Write at={13} dur={2.4} x={64} y={370} size={58}>(−2)·(+3) = −6</Write>
      <Write at={16} dur={1.7} x={620} y={384} size={40} weight={550}>farklı işaret → eksi</Write>

      <Write at={18.5} dur={1.8} x={64} y={464} size={58}>+4 − (−6)</Write>
      <Write at={21} dur={1.6} x={336} y={464} size={58}>= 4 + 6</Write>
      <Write at={23} dur={1.6} x={620} y={478} size={40} weight={550}>eksi eksi → artı</Write>

      <Write at={25.5} dur={1.3} x={64} y={574} size={80}>= 10</Write>
    </Paper>
  );
}
