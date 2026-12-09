// Shared line-UI pieces for the "Dokunuşla" phone (app units, 390 x 844). © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ;
  // the app's header in line: sidebar trigger, separator, breadcrumb bar, credit pill (app.kunduz.com geometry, h-16)
  KZ.UI = {
    header: `<div class="hdr"><svg viewBox="0 0 390 64" aria-hidden="true">
      <rect x="16" y="18" width="28" height="28" rx="7" class="ln"/>
      <path d="M24 26h4M24 31h4M33 18v28" class="ln thin"/>
      <path d="M56 22v20" class="ln faint"/>
      <rect x="68" y="28" width="78" height="8" rx="4" class="bar"/>
      <rect x="266" y="16" width="108" height="32" rx="16" class="ln"/>
      <circle cx="284" cy="32" r="6.5" class="ln dot"/>
      <rect x="298" y="28" width="60" height="8" rx="4" class="bar"/>
    </svg></div>`,
    // the student's question photo (a paper in a printed-photo frame): 6 x 8 pens, "6 × 8 = ?"
    photo: (id, style) => `<div class="photo" id="${id}"${style ? ` style="${style}"` : ''}><div class="paper">
      <div class="q-no">7.</div>
      <div class="q-bars"><i style="width:86%"></i><i style="width:72%"></i><i style="width:40%"></i></div>
      <svg class="q-pens" viewBox="0 0 72 47" aria-hidden="true">${(() => { let s = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) s += `<circle cx="${c * 9 + 4}" cy="${r * 7.8 + 4}" r="2.6"/>`; return s; })()}</svg>
      <div class="q-eq">6 × 8 = ?</div>
    </div></div>`,
  };
})();
