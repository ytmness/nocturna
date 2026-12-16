import type { Group, Object3D, Scene, Texture, WebGLRenderer } from "three";

export type DiscoDandyState =
  | "idle"
  | "saludando"
  | "pensando"
  | "hablando"
  | "festejando"
  | "error";

export const DISCO_DANDY_STATES: DiscoDandyState[];
export const DISCO_DANDY_LABELS: Record<DiscoDandyState, string>;

export interface DiscoDandyReactionsOptions {
  scene?: Object3D;
  blendTime?: number;
  confetti?: boolean;
  confettiCount?: number;
  envRotationSpeed?: number;
}

export class DiscoDandyReactions {
  constructor(model: Object3D, opts?: DiscoDandyReactionsOptions);
  pivot: Group;
  setState(name: DiscoDandyState): void;
  getState(): DiscoDandyState;
  onStateChange(cb: (name: DiscoDandyState) => void): () => void;
  update(dt: number, t?: number): void;
  updateEnvironment(dt: number, scene?: Scene): void;
  setEnvRotationSpeed(v: number): void;
  burstConfetti(): void;
  dispose(): void;
}

export function createNeonClubEnvironment(
  renderer: WebGLRenderer,
  opts?: { pmrem?: boolean }
): { texture: Texture; dispose(): void };

export default DiscoDandyReactions;
