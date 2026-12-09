// İlkokul tutor solution: 6 rows of 8 pens (the module's question photo, "6 × 8 = ?").
// Steps (shared/solutions.ts): 1 6 sıra 0:03-0:11, 2 Her sırada 8 0:11-0:19, 3 6 × 8 = 48 0:19-0:30.
// © 2026 Ali Unal, https://github.com/alivnal
import { circlePath, InkLayer, InkPath, Paper, Pop, Print, Write } from "./ink";

const GX = 170, GY = 214, DX = 50, DY = 58, R = 15;
const rowY = (r: number) => GY + r * DY;
const colX = (c: number) => GX + c * DX;

export function Carpma() {
  return (
    <Paper>
      <Print x={64} y={34} size={33} width={1150}>
        Bir kutuda 6 sıra kalem var. Her sırada 8 kalem var. Kutuda toplam kaç kalem var?
      </Print>
      <svg viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 6 * 8 }, (_, i) => (
          <circle key={i} cx={colX(i % 8)} cy={rowY(Math.floor(i / 8))} r={R} fill="#8ec5ff" />
        ))}
      </svg>
      <Print at={0.4} x={96} y={600} size={52} weight={700}>6 × 8 = ?</Print>

      <InkLayer>
        {/* step 1: a bracket down the rows */}
        <InkPath d={`M${GX - 34} ${rowY(0) - 22} h-18 v${5 * DY + 44} h18`} at={3.4} dur={1.4} width={6} />
        {/* step 2: the first row ringed */}
        <InkPath d={`M${GX - 24} ${rowY(0)} a24 24 0 0 1 24 -24 h${7 * DX} a24 24 0 0 1 0 48 h-${7 * DX} a24 24 0 0 1 -24 -24 z`} at={11.4} dur={1.3} width={5} />
        {/* step 3: the answer circled */}
        <InkPath d={circlePath(1006, 480, 68, 56)} at={27.6} dur={1.2} width={6} />
      </InkLayer>
      {Array.from({ length: 6 }, (_, r) => (
        <Pop key={r} at={5 + r * 0.5} x={GX - 78} y={rowY(r)} size={34}>{r + 1}</Pop>
      ))}
      <Write at={8.6} dur={1.8} x={680} y={196} size={66}>6 sıra</Write>

      {Array.from({ length: 8 }, (_, c) => (
        <Pop key={c} at={12.8 + c * 0.4} x={colX(c)} y={rowY(0) - 52} size={28}>{c + 1}</Pop>
      ))}
      <Write at={16.2} dur={1.9} x={680} y={290} size={66}>her sırada 8</Write>

      {Array.from({ length: 6 }, (_, r) => (
        <Pop key={r} at={19.6 + r * 0.8} x={GX + 7 * DX + 70} y={rowY(r)} size={36}>{(r + 1) * 8}</Pop>
      ))}
      <Write at={24.6} dur={2.6} x={680} y={430} size={84}>6 × 8 = 48</Write>
    </Paper>
  );
}
