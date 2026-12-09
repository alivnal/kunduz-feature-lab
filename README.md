# Kunduz feature lab

An R&D lab where student-app concepts for Kunduz work for real, with real state, instead of slide animations: a
student phone view and a tutor view, three school levels, code-drawn tutor solutions that play like a video.

**Try it:** https://alivnal.github.io/kunduz-feature-lab/ (the student view; the tutor view is
`#/egitmen`, best opened in a second tab of the same browser).

## What you can try

- **Level switch** (İlkokul / Ortaokul / Lise · YKS): each level turns on its own features; the Lab panel (top right)
  turns each one on or off.
- **Ask a question**: pick a sample question, send it; the tutor view gets it and sends a solution back.
- **Step jump** (Ortaokul): tap a step, the solution glides back to it and plays that step again.
- **Moment comment** (Lise · YKS): tap the frame, draw on it, "Burayı anlamadım"; the tutor answers on the same second.
- **Understood count and YKS net**: "Şimdi anladım" counts once; at Lise · YKS a wrong answer turns into a right one
  and the net counts up (net = D − Y/4).
- **Kunduz reacts** (İlkokul): waits, watches the solution arrive, cheers.

## How this hosted version works

GitHub Pages serves static files only, so this build keeps the shared state in your browser (localStorage). The
student and the tutor view are live between two tabs of the same browser. A phone and a laptop do not share it; on a
phone alone, turn on **Otomatik eğitmen** in the Lab panel and the page plays the tutor.

Run locally for the full version (a small store on the Vite dev server, pushed live to every device on the Wi-Fi):

```bash
npm install
npm run dev          # http://localhost:5180, phone: the Network address Vite prints; tutor: /#/egitmen
npm test             # unit tests (vitest)
npm run build:pages  # the static build in dist-pages/, as deployed here
```

## Built with

Vite, React, TypeScript; the tutor solutions are [Remotion](https://www.remotion.dev) compositions played with
`@remotion/player`. Font: [Inter](https://rsms.me/inter/) (SIL Open Font License, `public/fonts/Inter-LICENSE.txt`).
Built with Claude Code.

## Credit

© 2026 Ali Unal, https://github.com/alivnal. Kunduz and the Kunduz beaver belong to Kunduz; they appear here as the
subject of a product concept, not under an open licence.
