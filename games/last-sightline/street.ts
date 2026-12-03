export interface Point { x: number; z: number }
export interface Route {
  points: readonly Point[];
  lengths: readonly number[];
  distance: number;
  loop: boolean;
}

export function route(points: readonly [number, number][], loop = true): Route {
  const path = points.map(([x, z]) => ({ x, z }));
  if (loop) path.push(path[0]!);
  const lengths = path.slice(1).map((p, index) => Math.hypot(p.x - path[index]!.x, p.z - path[index]!.z));
  return { points: path, lengths, distance: lengths.reduce((total, length) => total + length, 0), loop };
}

export function along(path: Route, travelled: number): Point & { yaw: number; escaped: boolean } {
  let remaining = path.loop ? travelled % path.distance : Math.min(travelled, path.distance);
  let i = 0;
  while (i < path.lengths.length - 1 && remaining >= path.lengths[i]!) remaining -= path.lengths[i++]!;
  const a = path.points[i]!, b = path.points[i + 1]!;
  const fraction = remaining / path.lengths[i]!;
  const pan = Math.atan2(b.x - a.x, b.z - a.z);
  return { x: a.x + (b.x - a.x) * fraction, z: a.z + (b.z - a.z) * fraction, yaw: pan,
    escaped: !path.loop && travelled >= path.distance };
}

export const sidewalkRoutes = [
  route([[-23, -2], [23, -2], [23, -4], [-23, -4]]),
  route([[23, 15], [-23, 15], [-23, 18], [23, 18]]),
  route([[-13, 20.3], [12, 20.3], [12, 25], [-13, 25]]),
  route([[15, 15], [15, 25], [-14, 25], [-14, 17]]),
] as const;

export const escapeRoutes = [
  route([[-18, 16.6], [-9, 16.6], [0, 17.4], [12, 17.4], [18, 19.5], [24, 24], [24, 32]], false),
  route([[15, 22], [7, 22], [-2, 23], [-13, 23], [-19, 25], [-23, 29], [-23, 38]], false),
] as const;

export const escapeSpeed = 2.75;
export const escapeLimit = Math.min(...escapeRoutes.map(path => path.distance / escapeSpeed));
