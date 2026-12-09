// Tutor solution id -> its Remotion composition. Facts and step times: shared/solutions.ts.
// © 2026 Ali Unal, https://github.com/alivnal
import type { ComponentType } from "react";
import { Carpma } from "./Carpma";
import { Isaret } from "./Isaret";
import { Kesir } from "./Kesir";

export const COMPOSITIONS: Record<string, ComponentType> = { carpma: Carpma, kesir: Kesir, isaret: Isaret };
