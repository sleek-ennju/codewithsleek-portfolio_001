/** Shared between the main-thread controller and the renderer (no Three.js imports here). */
import { MARK } from "./mark";

export const PIECES = MARK.pieces.length;

/** Layout of the per-frame state buffer the controller sends to the renderer. */
export const F = {
  /** stage size, css px */
  vw: 0,
  vh: 1,
  /** the logo box on the stage: centre and width, css px */
  cx: 2,
  cy: 3,
  w: 4,
  /** pointer tilt, radians */
  tx: 5,
  ty: 6,
  /** beam travel time 0–1 */
  draw: 7,
  /** beam opacity */
  beam: 8,
  /** overall lit amount at the lock */
  lock: 9,
  /** canvas opacity is CSS; this pauses drawing when 1 */
  hidden: 10,
  /** per-piece assembly, then per-piece kick (radians) */
  a0: 11,
  k0: 11 + PIECES,
  SIZE: 11 + PIECES * 2,
} as const;

export type SceneOpts = { width: number; height: number; dpr: number; lite: boolean };
export type SceneApi = {
  render: (st: Float32Array) => void;
  resize: (w: number, h: number) => void;
};
