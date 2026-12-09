// © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useState } from "react";
import { cancelRender, Composition, continueRender, delayRender, staticFile } from "remotion";
import { FPS, HEIGHT, SOLUTIONS, WIDTH } from "../shared/solutions";
import { COMPOSITIONS } from "../src/solutions";

/** Inter from public/fonts, loaded before any frame renders (the lab gets it from its own CSS). */
function useInter() {
  const [handle] = useState(() => delayRender("Inter"));
  useEffect(() => {
    const face = new FontFace("Inter", `url(${staticFile("fonts/InterVariable.woff2")}) format("woff2")`, { weight: "100 900" });
    face.load().then((f) => {
      document.fonts.add(f);
      continueRender(handle);
    }, (e) => cancelRender(e));
  }, [handle]);
}

export function Root() {
  useInter();
  return (
    <>
      {SOLUTIONS.map((s) => (
        <Composition key={s.id} id={s.id} component={COMPOSITIONS[s.id]} durationInFrames={s.durationInFrames} fps={FPS} width={WIDTH} height={HEIGHT} />
      ))}
    </>
  );
}
