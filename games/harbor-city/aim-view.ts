/** Accessible, scope-free third-person sight. Double-click hold, keyboard V and touch toggle share one mode. */
export function createAimView(parent:HTMLElement,touch:boolean,onToggle:()=>void) {
  const style=document.createElement('style');style.textContent=`
.hc-reticle{position:absolute;left:50%;top:50%;width:24px;height:24px;transform:translate(-50%,-50%);pointer-events:none;z-index:4;color:#fff;filter:drop-shadow(0 1px 2px #000)}
.hc-reticle:before,.hc-reticle:after{content:'';position:absolute;border:solid currentColor}
.hc-reticle:before{left:11px;top:0;width:0;height:24px;border-width:0 0 0 2px}
.hc-reticle:after{top:11px;left:0;height:0;width:24px;border-width:2px 0 0}
.hc-reticle:not(.aimed){width:16px;height:16px;opacity:.8}.hc-reticle:not(.aimed):before{left:7px;height:16px}.hc-reticle:not(.aimed):after{top:7px;width:16px}.hc-reticle.blocked{color:#ff9b7f}.hc-reticle[hidden],.hc-aim-info[hidden]{display:none}
.hc-aim-info{position:absolute;left:50%;top:calc(50% + 26px);transform:translateX(-50%);padding:4px 8px;background:#07121cc9;color:#e5edec;font:12px system-ui;border-radius:4px;pointer-events:none;z-index:4;white-space:nowrap}
.hc-aim-button{position:absolute;right:16px;bottom:48px;z-index:5;padding:10px 14px;border-radius:8px;border:1px solid #c8dfdc80;background:#12272cc9;color:#fff;font:600 13px system-ui;touch-action:none}
.hc-aim-button[aria-pressed=true]{background:#386451}.hc-aim-button:disabled{opacity:.4}
.hc-aim-button.touch{right:108px;bottom:110px;width:76px;height:76px;border-radius:50%;padding:5px}
`;document.head.append(style);
  const sight=document.createElement('div');sight.className='hc-reticle';sight.dataset.aim='true';sight.hidden=true;sight.setAttribute('aria-hidden','true');
  const info=document.createElement('div');info.className='hc-aim-info';info.hidden=true;info.setAttribute('role','status');
  const button=document.createElement('button');button.type='button';button.className='hc-aim-button'+(touch?' touch':'');button.textContent=touch?'AIM':'Aim · V';button.setAttribute('aria-label','Toggle aiming');button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>{onToggle();button.blur();});
  parent.append(sight,info,button);
  return {update(active:boolean,disabled:boolean,blocked:boolean,hits:number|null){sight.hidden=disabled;info.hidden=!active&&!blocked;sight.dataset.aim=String(active);sight.classList.toggle('aimed',active);sight.classList.toggle('blocked',blocked);button.disabled=disabled;button.setAttribute('aria-pressed',String(active));info.textContent=blocked?'Cover blocks your shot':hits!==null?`TRAINING YARD · ${hits} session hits · Space / FIRE`:touch?'FIRE · AIM toggles stance':'Space fires · V toggles aim';},dispose(){sight.remove();info.remove();button.remove();style.remove();}};
}
