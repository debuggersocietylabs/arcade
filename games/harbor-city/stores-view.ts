import type { Scene } from '@babylonjs/core/scene';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { litMaterial } from '@shared/engine';
import type { State } from './logic';
import { STORES, OFFERS, nearbyStore, offerOwned, type OfferId } from './stores';

export function createStoresView(scene: Scene, parent: HTMLElement, s: State, building: AssetContainer, buy: (id:OfferId)=>void) {
  for (const [id,store] of Object.entries(STORES)) {
    const holder = new TransformNode(store.name,scene);
    for (const node of building.instantiateModelsToScene(name=>name,false).rootNodes) node.parent=holder;
    const bounds=holder.getHierarchyBoundingVectors(true);
    const size=bounds.max.subtract(bounds.min);
    const scale=5/Math.max(size.x,size.z);
    holder.scaling.setAll(scale);
    holder.position.set(store.x+(id==='weapons'?-3.3:3.3),-bounds.min.y*scale,store.z);
    const label = new DynamicTexture(store.name,{width:512,height:128},scene,false);
    label.drawText(store.name,20,80,'bold 54px sans-serif',store.color,'#14232c',true);
    const material=litMaterial(scene,store.name+' sign','#ffffff',0);
    material.diffuseTexture=label;
    material.emissiveTexture=label;
    material.backFaceCulling=false;
    const sign=MeshBuilder.CreatePlane(store.name+' sign',{width:4.6,height:1.15},scene);
    sign.material=material;
    sign.position.set(store.x,3.3,store.z);
    sign.rotation.y=Math.PI/2;
    sign.isPickable=false;
    const entrance=MeshBuilder.CreateTorus(store.name+' entrance',{diameter:2,thickness:0.08,tessellation:20},scene);
    entrance.material=material;
    entrance.position.set(store.x,0.08,store.z);
  }
  const style=document.createElement('style');
  style.textContent='.hc-store{position:absolute;right:18px;top:27%;width:280px;padding:18px;background:#10232ef5;color:#f3eee4;border:1px solid #95aca9;border-radius:12px;z-index:7;font:15px system-ui}.hc-store[hidden]{display:none}.hc-store h2{margin:0 0 10px;font-size:22px}.hc-store p{font-size:13px;color:#bdcfd7}.hc-store button{display:block;width:100%;margin:8px 0;padding:12px;text-align:left;background:#29414b;color:white;border:1px solid #8ba5aa;border-radius:6px;cursor:pointer}.hc-store button:disabled{opacity:.5;cursor:default}';
  document.head.append(style);
  const panel=document.createElement('section');
  panel.className='hc-store';
  panel.setAttribute('aria-label','Store');
  panel.hidden=true;
  parent.append(panel);
  let key='';
  return {
    update() {
      const id=nearbyStore(s);
      const next=id ? id+'|'+s.cash+'|'+JSON.stringify(s.world.law.owned)+'|'+s.ownedVehicles.join(',')+'|'+s.world.law.reserve : '';
      if (next===key) return;
      key=next;
      panel.hidden=!id;
      panel.replaceChildren();
      if (!id) return;
      const heading=document.createElement('h2');
      heading.textContent=STORES[id].name;
      const cash=document.createElement('p');
      cash.textContent=`Cash $${s.cash}. Walk away to close.`;
      panel.append(heading,cash);
      for (const offer of OFFERS.filter(offer=>offer.store===id)) {
        const owned=offerOwned(s,offer.id);
        const button=document.createElement('button');
        button.type='button';
        button.textContent=`${offer.label} · ${owned?'Owned':'$'+offer.cost}`;
        button.disabled=owned||s.cash<offer.cost;
        button.addEventListener('click',()=>{buy(offer.id);key='';this.update();});
        panel.append(button);
      }
    },
    dispose(){ panel.remove();style.remove(); },
  };
}
