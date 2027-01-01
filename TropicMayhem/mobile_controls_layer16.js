(function(){
  const isMob=()=>/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent)||(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches&&!window.matchMedia('(pointer:fine)').matches);
  window.__IS_MOBILE_VIEW=isMob();
  window.initMobileControlsLayer=function(scene,player,camera,renderer){
    let built=false,upFn=null;
    function boot(){ if(built||!isMob())return; built=true; window.__IS_MOBILE_VIEW=true; if(document.pointerLockElement)document.exitPointerLock();
    if(renderer)renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,0.85));
    const st=document.createElement('style');
    st.textContent=`
      html,body,canvas{margin:0!important;padding:0!important;width:100vw!important;height:100dvh!important;touch-action:none!important;user-select:none!important;-webkit-user-select:none!important}
      #interactPrompt{display:none!important}.hb-slot,.corner-btn,.bp-item{touch-action:manipulation!important;cursor:pointer!important}.hb-slot,.corner-btn,.bp-item{touch-action:manipulation!important;cursor:pointer!important}
      #mobJoyL{position:fixed;left:14px;bottom:54px;width:104px;height:104px;z-index:45;opacity:0.65;transition:opacity 0.15s}
      #mobJoyL:active{opacity:0.95}
      .m-base{position:absolute;inset:5px;border-radius:50%;background:rgba(15,23,42,0.18);border:1px solid rgba(255,255,255,0.24);backdrop-filter:blur(3px)}
      .m-knob{position:absolute;left:31px;top:31px;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,0.42);border:1px solid rgba(255,255,255,0.6);transition:transform 0.04s ease-out}
      .mb-btn{position:fixed;z-index:46;border-radius:50%;border:1.5px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.34);backdrop-filter:blur(5px);color:rgba(255,255,255,0.94);font-weight:800;display:flex;align-items:center;justify-content:center;transition:transform 0.08s ease}
      .mb-btn:active{transform:scale(0.9)}
      #mbFire{right:10px;bottom:48px;width:50px;height:50px;font-size:19px;background:rgba(220,38,38,0.42);border-color:rgba(252,165,165,0.58)}
      #mbJump{right:66px;bottom:48px;width:38px;height:38px;font-size:15px}#mbReload{right:110px;bottom:48px;width:36px;height:36px;font-size:13px}
      #mbUse{left:50%;transform:translateX(-50%);bottom:108px;width:auto;max-width:66vw;height:28px;padding:0 12px;border-radius:14px;font-size:11px;font-weight:700;background:rgba(18,22,30,0.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fef9c3;border:1px solid rgba(250,204,21,0.78);box-shadow:0 0 10px rgba(250,204,21,0.45),inset 0 0 6px rgba(250,204,21,0.18);display:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #mbUse:active{transform:translateX(-50%) scale(0.94)}
      @media(max-width:520px){
        .glass-card{padding:12px!important;gap:7px!important;max-height:94vh;overflow-y:auto}
        .glass-title{font-size:18px!important}
        .btn-play{width:78px!important;height:78px!important;font-size:12.5px!important}
        #minimapWrap{width:70px!important;height:70px!important}
        #coordsLabel{font-size:9px!important;padding:1px 5px!important}
        #bottomCenterHud{bottom:3px!important;transform:translateX(-50%) scale(0.70)!important;transform-origin:bottom center}
        #cornerBackpack{left:3px!important;bottom:3px!important;transform:scale(0.68)!important;transform-origin:bottom left}
        #cornerGrenade{right:3px!important;bottom:3px!important;width:30px!important;height:30px!important;transform:scale(0.82);transform-origin:bottom right}
        .bp-window{padding:12px!important;border-radius:14px!important}
        .bp-grid{gap:6px!important}
        .bp-item{font-size:9.5px!important;padding:3px 2px!important}
        .bp-item svg{width:22px!important;height:22px!important}
      }
    `;
    document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend','<div id="mobJoyL"><div class="m-base"><div id="mobKnobL" class="m-knob"></div></div></div><button id="mbFire" class="mb-btn">🔥</button><button id="mbJump" class="mb-btn">⬆</button><button id="mbReload" class="mb-btn">🔄</button><button id="mbUse" class="mb-btn">F</button>');
    const z=document.getElementById('mobJoyL'),k=document.getElementById('mobKnobL');let tid=null,cx=0,cy=0;
    const calc=(x,y)=>{let dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d>32){dx=dx/d*32;dy=dy/d*32;}k.style.transform=`translate(${dx}px,${dy}px)`;window.__MOB_KEYS_MERGE={KeyW:dy<-5,KeyS:dy>6,KeyA:dx<-5,KeyD:dx>5,ShiftLeft:d>16&&dy<-8};};
    const rst=()=>{tid=null;k.style.transform='translate(0px,0px)';window.__MOB_KEYS_MERGE={KeyW:false,KeyS:false,KeyA:false,KeyD:false,ShiftLeft:false};};
    z.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0],b=z.getBoundingClientRect();tid=t.identifier;cx=b.left+52;cy=b.top+52;calc(t.clientX,t.clientY);},{passive:false});
    z.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===tid)calc(t.clientX,t.clientY);},{passive:false});
    z.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===tid)rst();});
    z.addEventListener('touchcancel',rst);
    const cvs=renderer?renderer.domElement:document.querySelector('canvas');let lid=null,lx=0,ly=0;
    if(cvs){
      cvs.addEventListener('touchstart',e=>{if(window.__GAME_PAUSED||window.__UI_MODAL_OPEN)return;for(const t of e.changedTouches)if(t.identifier!==tid&&lid===null){lid=t.identifier;lx=t.clientX;ly=t.clientY;break;}},{passive:true});
      cvs.addEventListener('touchmove',e=>{if(window.__GAME_PAUSED||window.__UI_MODAL_OPEN)return;for(const t of e.changedTouches)if(t.identifier===lid){window.__MOB_LOOK_DX=(window.__MOB_LOOK_DX||0)+(t.clientX-lx)*1.35;window.__MOB_LOOK_DY=(window.__MOB_LOOK_DY||0)+(t.clientY-ly)*1.15;lx=t.clientX;ly=t.clientY;}},{passive:true});
      const endL=e=>{for(const t of e.changedTouches)if(t.identifier===lid)lid=null;};
      cvs.addEventListener('touchend',endL);cvs.addEventListener('touchcancel',endL);
    }
    const kd=c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c})),ku=c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c}));
    document.getElementById('mbJump').addEventListener('touchstart',e=>{e.preventDefault();kd('Space');},{passive:false});
    document.getElementById('mbJump').addEventListener('touchend',e=>{e.preventDefault();ku('Space');},{passive:false});document.getElementById('mbReload').addEventListener('touchstart',e=>{e.preventDefault();kd('KeyR');},{passive:false});
    const bu=document.getElementById('mbUse');
    bu.addEventListener('touchstart',e=>{e.preventDefault();kd('KeyF');},{passive:false});
    let fh=false;
    const aim=()=>{if(!Array.isArray(window.__DAMAGEABLE_TARGETS)||!player||!player.root)return;const cd=new THREE.Vector3();camera.getWorldDirection(cd);let b=null,bs=0.42;for(const t of window.__DAMAGEABLE_TARGETS){if(!t||!t.alive||!t.isNpc||!t.position)continue;const v=t.position.clone().add(new THREE.Vector3(0,1,0)).sub(camera.position),d=v.length();if(d>48||d<0.8)continue;const dot=cd.dot(v.normalize());if(dot>bs){bs=dot;b=t;}}if(b)window.__MOB_TARGET_YAW=Math.atan2(-(b.position.x-player.root.position.x),-(b.position.z-player.root.position.z));};
    const bf=document.getElementById('mbFire');
    bf.addEventListener('touchstart',e=>{e.preventDefault();fh=true;window.__IS_AIMING=true;aim();setTimeout(()=>{if(fh)window.dispatchEvent(new MouseEvent('mousedown',{button:0}));},45);},{passive:false});
    const sf=e=>{if(e)e.preventDefault();fh=false;window.__IS_AIMING=false;window.dispatchEvent(new MouseEvent('mouseup',{button:0}));};
    bf.addEventListener('touchend',sf,{passive:false});bf.addEventListener('touchcancel',sf);
    upFn=function(){if(fh)aim();const ip=document.getElementById('interactPrompt');if(ip&&ip.classList.contains('visible')&&!window.__GAME_PAUSED&&!window.__UI_MODAL_OPEN){const tx=document.getElementById('interactText');const raw=tx?tx.textContent.replace(/^Подобрать:\s*/i,''):'Действие';bu.textContent='F • '+raw;bu.style.display='flex';}else bu.style.display='none';};
  };
    boot();const sb=document.getElementById("btnStartGame");if(sb&&isMob())sb.addEventListener("click",()=>{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});}); window.addEventListener('resize',boot);
    return function(){ if(upFn)upFn(); };
  };
})();
