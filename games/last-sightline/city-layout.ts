import{TOWER_MODELS,type TowerModel}from'../harbor-city/downtown';
export const CITY_BUILDINGS:readonly(readonly[TowerModel,number,number,number,number])[]=[
 ['mall',-33.5,25,.42,.08],['public',36,27,.48,-.05],['residential',-47,48,.82,0],
 ['classic',46,55,.84,.14],['art-deco',-21.5,70,.85,-.14],['modern-1',9,77,1,.2],
 ['modern-4',-5,120,1,-.16],['flatiron',-62,86,.64,.28],['modern-5',49,93,.88,-.11],
 ['residential',1,47,.6,0],['mall',-39,-18,.74,0],
];
/** Conservative world bounds shared by scene-layout checks, including authored yaw. */
export const cityBuildingBounds=()=>CITY_BUILDINGS.map(([model,x,z,scale,yaw])=>{const m=TOWER_MODELS[model],c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));return{model,x,z,w:(m.w*c+m.d*s)*scale,d:(m.w*s+m.d*c)*scale,h:m.h*scale};});
export const ESCAPE_SIGNS=[{x:-25.8,z:30,label:'FOUNDRY LANE'},{x:25.8,z:30,label:'EAST WHARF'}]as const;
