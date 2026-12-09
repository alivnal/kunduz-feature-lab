// © 2026 Ali Unal, https://github.com/alivnal
import { useSyncExternalStore } from "react";
import { StudentView } from "./student/StudentView";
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
  return hash.startsWith("#/egitmen") ? <TutorView /> : <StudentView />;
}
