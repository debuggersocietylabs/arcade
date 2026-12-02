import { expect, it } from 'vitest';
import { bodyContact, bodyOf, circleBodyContact, FOOTPRINTS } from './collision';

it('allows cars to pass with a narrow visible side gap and collides at the bumper', () => {
  const a=bodyOf({kind:'sedan',x:0,z:0,heading:0});
  expect(bodyContact(a,{...a,x:2.1})).toBeUndefined();
  expect(bodyContact(a,{...a,z:4.8})?.depth).toBeCloseTo(0.2);
  expect(bodyContact(a,{...a,z:5.1})).toBeUndefined();
  expect(circleBodyContact({x:1.4,z:0},0.35,a)).toBeUndefined();
  expect(circleBodyContact({x:1,z:0},0.35,a)?.depth).toBeGreaterThan(0);
});

it('rotates the collision footprint with each model instead of using a wide circle', () => {
  for(let i=0;i<32;i++) {
    const heading=i*Math.PI/16;
    for (const kind of Object.keys(FOOTPRINTS) as (keyof typeof FOOTPRINTS)[]) {
      const a=bodyOf({kind,x:0,z:0,heading});
      const width=a.halfWidth*2+0.05;
      const clear={...a,x:Math.cos(heading)*width,z:-Math.sin(heading)*width};
      expect(bodyContact(a,clear),kind).toBeUndefined();
      const touching={...a,x:Math.cos(heading)*(width-0.1),z:-Math.sin(heading)*(width-0.1)};
      expect(bodyContact(a,touching)?.depth,kind).toBeCloseTo(0.05);
    }
  }
});
