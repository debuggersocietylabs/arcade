export const UNSCOPED_FOV = 1.18;
export const SCOPED_FOV = 0.48;
// Calibrate once against the normal view, never the current zoom/recoil projection.
export const AIM_RADIANS_PER_WIDTH = 2 * Math.tan(UNSCOPED_FOV / 2);
export interface AimRotation { yaw: number; pitch: number }

/** Direct angular input, independent of render rate and pointer-event batching. */
export function panScopedAim(rotation: AimRotation, dx: number, dy: number, aspect: number): AimRotation {
  if (![dx, dy, aspect].every(Number.isFinite) || aspect <= 0) return { ...rotation };
  return {
    yaw: rotation.yaw + dx * AIM_RADIANS_PER_WIDTH,
    // Both axes have the same gain per CSS pixel, including non-square viewports.
    pitch: Math.max(-0.1, Math.min(1.35, rotation.pitch + dy * AIM_RADIANS_PER_WIDTH / aspect)),
  };
}
