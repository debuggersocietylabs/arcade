import{along,route,escapeRoutes,type Route}from'./street';
import{PURSUIT_COVER,type Reaction}from'./reactions';
export interface EscapePlan{pending:boolean;changed:boolean}
export const newEscapePlan=():EscapePlan=>({pending:false,changed:false});
export const alternateEscapes:readonly Route[]=escapeRoutes.map((path,i)=>{const start=along(path,PURSUIT_COVER[i]!.at);return route(i===0?[[start.x,start.z],[start.x+2,start.z],[7,20.5],[0,27.5],[-15,30],[-23,38]]:[[start.x,start.z],[-12,23],[-15.5,26.5],[-13,29],[13,29],[23,38]],false);});
/** A nearby impact can change one exit decision, before the suspect has left shelter. */
export function armEscape(plan:EscapePlan,index:number,distance:number,impactDistance:number){if(!Number.isFinite(distance+impactDistance)||distance<0||impactDistance<0)return;if(!plan.changed&&distance<=PURSUIT_COVER[index%2]!.at+1e-6&&impactDistance<=4.5)plan.pending=true;}
export function chooseEscape(plan:EscapePlan,index:number,reaction:Reaction){if(plan.pending&&reaction.coverUsed&&reaction.coverTime<=0&&reaction.distance>=PURSUIT_COVER[index%2]!.at)plan.changed=true;}
export function escapePosition(index:number,distance:number,plan:EscapePlan){const i=index%2;return plan.changed?along(alternateEscapes[i]!,Math.max(0,distance-PURSUIT_COVER[i]!.at)):along(escapeRoutes[i]!,distance);}
