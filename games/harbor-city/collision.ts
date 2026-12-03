/** Metre-scale collision footprints matching the library models after their render rotation. */
export const FOOTPRINTS = {
  sedan: { halfWidth: 0.915, halfLength: 2.5 },
  hatch: { halfWidth: 0.88, halfLength: 2.155 },
  wagon: { halfWidth: 0.93, halfLength: 2.515 },
  taxi: { halfWidth: 0.915, halfLength: 2.535 },
  truck: { halfWidth: 1.305, halfLength: 3.01 },
  bike: { halfWidth: 0.43, halfLength: 1.07 },
} as const;

export interface Body {
  x: number; z: number; heading: number;
  halfWidth: number; halfLength: number;
}
export interface Contact { x: number; z: number; depth: number }

export function bodyOf(vehicle: {x:number;z:number;heading:number;kind:keyof typeof FOOTPRINTS}): Body {
  return { ...FOOTPRINTS[vehicle.kind], x: vehicle.x, z: vehicle.z, heading: vehicle.heading };
}

/** Separating-axis test. Returns the minimum translation that moves a clear of b. */
export function bodyContact(a: Body, b: Body): Contact | undefined {
  if(Math.abs(a.x-b.x)>a.halfWidth+a.halfLength+b.halfWidth+b.halfLength||Math.abs(a.z-b.z)>a.halfWidth+a.halfLength+b.halfWidth+b.halfLength)return;
  const axes = [a.heading, a.heading + Math.PI / 2, b.heading, b.heading + Math.PI / 2];
  let contact: Contact | undefined;
  for (const angle of axes) {
    const x = Math.cos(angle), z = -Math.sin(angle);
    const projection = (body: Body) =>
      Math.abs(x * Math.cos(body.heading) - z * Math.sin(body.heading)) * body.halfWidth
      + Math.abs(x * Math.sin(body.heading) + z * Math.cos(body.heading)) * body.halfLength;
    const signed = (a.x - b.x) * x + (a.z - b.z) * z;
    const depth = projection(a) + projection(b) - Math.abs(signed);
    if (depth <= 0) return;
    if (!contact || depth < contact.depth) {
      const side = signed < 0 ? -1 : 1;
      contact = { x: x * side, z: z * side, depth };
    }
  }
  return contact;
}

/** Push a circular pedestrian away from a rotated vehicle's actual body. */
export function circleBodyContact(point: {x:number;z:number}, radius: number, body: Body): Contact | undefined {
  if(Math.abs(point.x-body.x)>body.halfWidth+body.halfLength+radius||Math.abs(point.z-body.z)>body.halfWidth+body.halfLength+radius)return;
  const c = Math.cos(body.heading), s = Math.sin(body.heading);
  const dx = point.x - body.x, dz = point.z - body.z;
  const localX = dx * c - dz * s, localZ = dx * s + dz * c;
  const nearestX = Math.max(-body.halfWidth, Math.min(body.halfWidth, localX));
  const nearestZ = Math.max(-body.halfLength, Math.min(body.halfLength, localZ));
  const awayX = localX - nearestX, awayZ = localZ - nearestZ;
  const distance = Math.hypot(awayX, awayZ);
  if (distance >= radius) return;
  let nx: number, nz: number, depth: number;
  if (distance > 0.00001) {
    nx = awayX / distance; nz = awayZ / distance; depth = radius - distance;
  } else {
    const side = body.halfWidth - Math.abs(localX);
    const end = body.halfLength - Math.abs(localZ);
    nx = side < end ? Math.sign(localX) || 1 : 0;
    nz = side < end ? 0 : Math.sign(localZ) || 1;
    depth = Math.min(side, end) + radius;
  }
  return { x: nx * c + nz * s, z: -nx * s + nz * c, depth };
}
