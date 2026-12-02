import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';

/** Short muzzle bloom and expanding impact debris. Daylight bullets have no continuous luminous beam. */
export function createShotEffects(scene: Scene) {
  const texture = new DynamicTexture('muzzle bloom', 64, scene, false);
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  gradient.addColorStop(0, '#fffce5'); gradient.addColorStop(0.12, '#ffe3a9'); gradient.addColorStop(0.35, '#ffab4055'); gradient.addColorStop(1, '#ff8b0000');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64); texture.update(); texture.hasAlpha = true;
  const flashMat = new StandardMaterial('muzzle glow', scene);
  flashMat.diffuseTexture = texture; flashMat.emissiveColor = Color3.White(); flashMat.disableLighting = true; flashMat.useAlphaFromDiffuseTexture = true; flashMat.backFaceCulling = false;
  const flash = MeshBuilder.CreatePlane('muzzle bloom', {size:0.26}, scene);
  flash.material = flashMat; flash.billboardMode = Mesh.BILLBOARDMODE_ALL; flash.isPickable = false; flash.setEnabled(false);
  const dust = new StandardMaterial('impact dust', scene);
  dust.diffuseColor = Color3.FromHexString('#9e998c'); dust.specularColor = Color3.Black(); dust.alpha = 0.65;
  const particles = Array.from({length:8},(_,i)=>{
    const mesh=MeshBuilder.CreateSphere(`impact debris ${i}`,{diameter:0.035,segments:3},scene);
    mesh.material=dust; mesh.isPickable=false; mesh.setEnabled(false);
    return {mesh,velocity:new Vector3()};
  });
  let age = 1, count = 0, fresh = false;
  return {
    fire(origin: Vector3, hit: Vector3) {
      count++; age=0; fresh=true; flash.position.copyFrom(origin); flash.setEnabled(true);
      for (const [i,p] of particles.entries()) {
        p.mesh.position.copyFrom(hit); p.mesh.scaling.setAll(1); p.mesh.setEnabled(true);
        const angle=i*Math.PI*0.764;
        p.velocity.set(Math.cos(angle)*(0.4+i*0.08),0.6+(i%3)*0.35,Math.sin(angle)*(0.4+i*0.08));
      }
      dust.alpha=0.65;
    },
    update(dt: number) {
      if (fresh) { fresh=false; age=0; } else age+=dt;
      flash.setEnabled(age<0.06);
      if(age>0.45){for(const p of particles)p.mesh.setEnabled(false);return;}
      dust.alpha=0.65*(1-age/0.45);
      for(const p of particles){p.velocity.y-=3*dt;p.mesh.position.addInPlace(p.velocity.scale(dt));p.mesh.scaling.setAll(1+age*3);}
    },
    state: () => ({count,muzzle:flash.isEnabled(),debris:particles.filter(p=>p.mesh.isEnabled()).length}),
  };
}
