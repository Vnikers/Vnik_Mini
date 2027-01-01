(function(){
  let busy=false;
  window.triggerPlayerDeathScreen=function(player){
    if(busy)return; busy=true;
    const key='tropic_mayhem_deaths';
    const cnt=(parseInt(localStorage.getItem(key)||'0',10)||0)+1;
    localStorage.setItem(key,String(cnt));
    const wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;inset:0;z-index:120;pointer-events:none;overflow:hidden;display:flex;align-items:center;justify-content:center;';
    const cv=document.createElement('canvas');
    const W=cv.width=window.innerWidth,H=cv.height=window.innerHeight;
    cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;';
    const lbl=document.createElement('div');
    lbl.textContent='-'+cnt;
    lbl.style.cssText='position:relative;z-index:2;font-family:system-ui,-apple-system,sans-serif;font-weight:900;font-size:clamp(84px,22vw,210px);color:#090b10;-webkit-text-stroke:2px rgba(255,255,255,0.92);text-shadow:0 0 14px rgba(255,255,255,0.95),0 0 32px rgba(255,255,255,0.72),0 0 56px rgba(224,242,254,0.55);transform:scale(0.72);opacity:0;transition:transform 0.28s cubic-bezier(0.18,0.89,0.32,1.28),opacity 0.22s ease;';
    wrap.appendChild(cv); wrap.appendChild(lbl); document.body.appendChild(wrap);
    requestAnimationFrame(()=>{lbl.style.opacity='1';lbl.style.transform='scale(1)';});
    const ctx=cv.getContext('2d'),cx=W*0.5,cy=H*0.5,maxR=Math.hypot(cx,cy)*1.15;
    const rays=22,rings=4,pts=[];
    for(let r=0;r<=rings;r++){
      pts[r]=[];
      const rad=(r===0)?0:(r/rings)*maxR;
      for(let i=0;i<rays;i++){
        const a=(i/rays)*Math.PI*2+Math.sin(i*3.7+r)*0.11;
        const jit=r===0?0:(0.84+((i*17+r*31)%100)/320);
        pts[r][i]={x:cx+Math.cos(a)*rad*jit,y:cy+Math.sin(a)*rad*jit};
      }
    }
    const shards=[];
    for(let r=0;r<rings;r++){
      for(let i=0;i<rays;i++){
        const ni=(i+1)%rays;
        const poly=r===0?[pts[0][0],pts[1][i],pts[1][ni]]:[pts[r][i],pts[r][ni],pts[r+1][ni],pts[r+1][i]];
        const mx=poly.reduce((s,p)=>s+p.x,0)/poly.length,my=poly.reduce((s,p)=>s+p.y,0)/poly.length;
        const ang=Math.atan2(my-cy,mx-cx),spd=90+Math.random()*260;
        shards.push({poly:poly.map(p=>({x:p.x-mx,y:p.y-my})),x:mx,y:my,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd-60,rot:0,vr:(Math.random()-0.5)*5.5,tint:0.86+Math.random()*0.14});
      }
    }
    let t0=performance.now();
    function step(now){
      const el=(now-t0)/1000,dt=0.016;
      if(el>=2.0){wrap.remove();busy=false;return;}
      ctx.clearRect(0,0,W,H);
      const fade=el>1.15?Math.max(0,1-(el-1.15)/0.85):1;
      if(el>1.15)lbl.style.opacity=String(fade);
      for(let i=0;i<shards.length;i++){
        const s=shards[i];
        if(el>0.14){s.vy+=980*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vr*dt;}
        ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.rot);
        ctx.beginPath();ctx.moveTo(s.poly[0].x,s.poly[0].y);
        for(let k=1;k<s.poly.length;k++)ctx.lineTo(s.poly[k].x,s.poly[k].y);
        ctx.closePath();
        ctx.fillStyle=`rgba(215,235,252,${(0.28*s.tint*fade).toFixed(3)})`;
        ctx.fill();
        ctx.lineWidth=1.35;
        ctx.strokeStyle=`rgba(255,255,255,${(0.78*fade).toFixed(3)})`;
        ctx.stroke();
        ctx.restore();
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  };
})();
