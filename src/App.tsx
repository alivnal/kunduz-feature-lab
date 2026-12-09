// © 2026 Ali Unal, https://github.com/alivnal
import { useSyncExternalStore } from "react";
import { StudentView } from "./student/StudentView";
import { Durumlar } from "./states/Durumlar";
import { NotFound } from "./states/States";
import { TutorView } from "./tutor/TutorView";

function useHash() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => location.hash,
  );
}

export function App() {
  const hash = useHash();
  if (hash.startsWith("#/egitmen")) return <TutorView />;
  if (hash.startsWith("#/durumlar")) return <Durumlar />;
  // "#/soru": the student app with Soru Sor open (from the Durumlar page); it puts "#/" back.
  if (hash.startsWith("#/soru")) return <StudentView openAsk />;
  // The student app is "" and "#/"; any other "#/..." is a page the app does not have (404).
  if (hash.startsWith("#/") && hash !== "#/") return <div className="crash-page"><NotFound /></div>;
  return <StudentView />;
}
