(function() {
    window.ITEM_ICONS_SVG = {
    pistol: `<svg viewBox="0 0 32 32" width="18" height="18"><path d="M4 10h21v5h-9l-2 10H9l1.5-10H4z" fill="#cbd5e1" stroke="#334155" stroke-width="1.4"/><rect x="7" y="11" width="14" height="2" fill="#64748b"/></svg>`,
    rifle: `<svg viewBox="0 0 36 32" width="20" height="18"><path d="M2 14h24v3.5h-7l1.5 8.5h-3.5l-1.5-8.5H11l-3 5.5H4l2-5.5H2z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.3"/><rect x="26" y="15" width="8" height="1.5" fill="#e2e8f0"/><rect x="13" y="11.5" width="7" height="2.2" fill="#475569"/></svg>`,
    shotgun: `<svg viewBox="0 0 36 32" width="20" height="18"><path d="M2 15h31v2.5H13l-4 5.5H4l2.5-5.5H2z" fill="#78350f" stroke="#1e293b" stroke-width="1.2"/><rect x="12" y="13.5" width="22" height="2.2" fill="#cbd5e1"/><rect x="17" y="16.2" width="7" height="2.2" fill="#451a03"/></svg>`,
    medkit: `<svg viewBox="0 0 32 32" width="20" height="20"><path d="M11 9V6.5A1.5 1.5 0 0 1 12.5 5h7A1.5 1.5 0 0 1 21 6.5V9" fill="none" stroke="#94a3b8" stroke-width="2.2"/><rect x="4" y="9" width="24" height="18" rx="3" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/><rect x="7" y="9" width="2" height="3" fill="#cbd5e1"/><rect x="23" y="9" width="2" height="3" fill="#cbd5e1"/><path d="M16 13v10M11 18h10" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,
    grenade: `<svg viewBox="0 0 32 32" width="20" height="20"><rect x="13" y="5" width="6" height="4" rx="1" fill="#94a3b8" stroke="#334155" stroke-width="1"/><path d="M19 6.5c3.5 0 5.5 2.5 5.5 7.5" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round"/><circle cx="11.5" cy="7.5" r="2.5" fill="none" stroke="#e2e8f0" stroke-width="1.4"/><ellipse cx="16" cy="19" rx="7.5" ry="9.5" fill="#3f6212" stroke="#1a2e05" stroke-width="1.5"/><path d="M10 15h12M9 19h14M10 23h12M16 10v18" stroke="#1a2e05" stroke-width="1.1" opacity="0.7"/></svg>`,
    money: `<svg viewBox="0 0 32 32" width="20" height="20"><polygon points="16,2 25.5,6.5 30,16 25.5,25.5 16,30 6.5,25.5 2,16 6.5,6.5" fill="#eab308" stroke="#854d0e" stroke-width="1.6"/><polygon points="16,5 23.5,8.5 27,16 23.5,23.5 16,27 8.5,23.5 5,16 8.5,8.5" fill="#facc15" stroke="#fef08a" stroke-width="1"/><circle cx="16" cy="16" r="6.5" fill="none" stroke="#a16207" stroke-width="1.3"/><path d="M11 9l3 3M21 9l-3 3M11 23l3-3M21 23l-3-3" stroke="#fef08a" stroke-width="1.1"/></svg>`, banknote: `<svg viewBox="0 0 32 32" width="20" height="20"><rect x="3" y="10" width="24" height="14" rx="2" fill="#14532d" stroke="#052e16" stroke-width="1.2"/><rect x="5" y="8" width="24" height="14" rx="2" fill="#16a34a" stroke="#052e16" stroke-width="1.3"/><rect x="15" y="8" width="4" height="14" fill="#fef08a" opacity="0.85"/></svg>`,
    apple: `<svg viewBox="0 0 32 32" width="20" height="20"><circle cx="16" cy="18" r="9.5" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.4"/><ellipse cx="13" cy="15" rx="2.2" ry="3.5" fill="#fca5a5" opacity="0.65"/><path d="M16 9V5" stroke="#451a03" stroke-width="2" stroke-linecap="round"/><path d="M16 7c2.5-2.5 5.5-2 6.5 0-1.5 1.5-4 1.5-6.5 0z" fill="#16a34a"/></svg>`,
    cherry: `<svg viewBox="0 0 32 32" width="20" height="20"><path d="M11 18L17 7L22 16" fill="none" stroke="#15803d" stroke-width="1.8" stroke-linecap="round"/><path d="M17 7c2.5-2 5-1.5 6 0.5-1.5 1.2-3.8 1-6-0.5z" fill="#22c55e"/><circle cx="11" cy="21" r="5.5" fill="#9f1239" stroke="#4c0519" stroke-width="1.3"/><circle cx="9.5" cy="19.5" r="1.4" fill="#fda4af" opacity="0.7"/><circle cx="21" cy="19.5" r="5.5" fill="#be123c" stroke="#4c0519" stroke-width="1.3"/><circle cx="19.5" cy="18" r="1.4" fill="#fda4af" opacity="0.7"/></svg>`,
    bone_bike: `<svg viewBox="0 0 36 32" width="26" height="22"><circle cx="8" cy="22" r="5.5" fill="none" stroke="#e2e8f0" stroke-width="2.2"/><circle cx="28" cy="22" r="5.5" fill="none" stroke="#e2e8f0" stroke-width="2.2"/><path d="M8 22l7-8h7l6 8M15 14l-2-4h-3M22 14l3-6 3-1" fill="none" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/><circle cx="25" cy="9" r="2.2" fill="#38bdf8"/></svg>`, backpack: `<svg viewBox="0 0 32 32" width="22" height="22"><rect x="7" y="9" width="18" height="19" rx="4" fill="#6b3e1d" stroke="#333842" stroke-width="2"/><path d="M11 9V6.5A2.5 2.5 0 0 1 13.5 4h5A2.5 2.5 0 0 1 21 6.5V9" fill="none" stroke="#333842" stroke-width="2"/><path d="M7 14h18v4a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3v-4z" fill="#522e14" stroke="#333842" stroke-width="1.6"/><rect x="13.5" y="16" width="5" height="5" rx="1" fill="none" stroke="#facc15" stroke-width="1.8"/><rect x="15.2" y="17.5" width="1.6" height="2" fill="#fef08a"/></svg>`,
    pork_meat: `<svg viewBox="0 0 32 32" width="20" height="20"><ellipse cx="16" cy="17" rx="10" ry="7" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/><ellipse cx="15" cy="17" rx="6" ry="3.8" fill="#fca5a5"/><circle cx="21" cy="17" r="2.3" fill="#fef3c7"/></svg>`, bear_feed: `<svg viewBox="0 0 32 32" width="20" height="20"><path d="M5 16h22l-2.5 9a3 3 0 0 1-2.9 2.2H10.4A3 3 0 0 1 7.5 25L5 16z" fill="#92400e" stroke="#451a03" stroke-width="1.5"/><path d="M7 16c2-4.5 16-4.5 18 0" fill="#f59e0b" stroke="#b45309" stroke-width="1.3"/><circle cx="13" cy="13.5" r="1.6" fill="#dc2626"/><circle cx="18.5" cy="13.5" r="1.6" fill="#fde047"/></svg>`, coconut: `<svg viewBox="0 0 32 32" width="20" height="20"><ellipse cx="16" cy="17" rx="9" ry="10.5" fill="#5c3419" stroke="#2e180a" stroke-width="1.5"/><path d="M10 13c2 4 10 4 12 0" fill="none" stroke="#784524" stroke-width="1.2" opacity="0.6"/><circle cx="13.5" cy="11.5" r="1.4" fill="#271205"/><circle cx="18.5" cy="11.5" r="1.4" fill="#271205"/><circle cx="16" cy="14.5" r="1.4" fill="#271205"/></svg>`
  };
  window.getItemIconHtml = function(item) {
    if (!item) return '';
    return window.ITEM_ICONS_SVG[item.id] || window.ITEM_ICONS_SVG[item.type] || item.icon || '📦';
  };

  window.buildWeapon3DModel = function(weaponId) {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.25 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.35 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.78 });

    if (weaponId === 'pistol') { const gcv=document.createElement('canvas');gcv.width=64;gcv.height=64;const gx=gcv.getContext('2d');gx.fillStyle='#2a211b';gx.fillRect(0,0,64,64);gx.fillStyle='#1a1410';for(let y=0;y<64;y+=4)for(let x=(y%8===0?0:2);x<64;x+=4)gx.fillRect(x,y,2,2);const gTex=new THREE.CanvasTexture(gcv);gTex.wrapS=gTex.wrapT=THREE.RepeatWrapping;gTex.repeat.set(3,4);const slM=new THREE.MeshStandardMaterial({color:0x383e47,metalness:0.72,roughness:0.42}),frM=new THREE.MeshStandardMaterial({color:0x23272e,metalness:0.68,roughness:0.48}),dkM=new THREE.MeshStandardMaterial({color:0x14171c,metalness:0.60,roughness:0.52}),gM=new THREE.MeshStandardMaterial({map:gTex,bumpMap:gTex,bumpScale:0.015,color:0x524033,roughness:0.86}),dotM=new THREE.MeshStandardMaterial({color:0xe2e8f0,roughness:0.35});const grip=new THREE.Mesh(new THREE.BoxGeometry(0.052,0.148,0.068),frM);grip.position.set(0,-0.050,-0.026);grip.rotation.x=-0.25;const panel=new THREE.Mesh(new THREE.BoxGeometry(0.056,0.122,0.054),gM);panel.position.set(0,-0.048,-0.025);panel.rotation.x=-0.25;const magBase=new THREE.Mesh(new THREE.BoxGeometry(0.050,0.009,0.062),dkM);magBase.position.set(0,-0.118,-0.042);magBase.rotation.x=-0.25;const frm=new THREE.Mesh(new THREE.BoxGeometry(0.048,0.026,0.242),frM);frm.position.set(0,0.010,0.052);const rail=new THREE.Mesh(new THREE.BoxGeometry(0.040,0.012,0.085),dkM);rail.position.set(0,-0.008,0.115);const grd=new THREE.Mesh(new THREE.TorusGeometry(0.022,0.0045,6,12,Math.PI),frM);grd.rotation.set(Math.PI,Math.PI/2,0);grd.position.set(0,-0.012,0.028);const trig=new THREE.Mesh(new THREE.BoxGeometry(0.007,0.024,0.011),dkM);trig.position.set(0,-0.010,0.024);const ham=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.022,0.016),dkM);ham.position.set(0,0.028,-0.072);ham.rotation.x=-0.45;const sStop=new THREE.Mesh(new THREE.BoxGeometry(0.056,0.009,0.032),dkM);sStop.position.set(0,0.022,0.015);const slide=new THREE.Group();slide.position.set(0,0.037,0.054);const slMain=new THREE.Mesh(new THREE.BoxGeometry(0.053,0.044,0.248),slM);const slTop=new THREE.Mesh(new THREE.BoxGeometry(0.042,0.008,0.244),slM);slTop.position.set(0,0.024,0);const ejPort=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.022,0.052),dkM);ejPort.position.set(0.023,0.008,0.012);const brl=new THREE.Mesh(new THREE.CylinderGeometry(0.013,0.013,0.264,12),dkM);brl.rotation.x=Math.PI/2;brl.position.set(0,0.002,0.012);const muz=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.01,10),new THREE.MeshBasicMaterial({color:0x07080a}));muz.rotation.x=Math.PI/2;muz.position.set(0,0.002,0.145);const fS=new THREE.Mesh(new THREE.BoxGeometry(0.007,0.014,0.016),dkM);fS.position.set(0,0.032,0.106);const fD=new THREE.Mesh(new THREE.SphereGeometry(0.003,6,6),dotM);fD.position.set(0,0.034,0.098);const rS=new THREE.Mesh(new THREE.BoxGeometry(0.028,0.013,0.014),dkM);rS.position.set(0,0.032,-0.108);slide.add(slMain,slTop,ejPort,brl,muz,fS,fD,rS);for(let sr=0;sr<5;sr++){const g1=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.034,0.004),dkM);g1.position.set(0,0.002,-0.095+sr*0.011);const g2=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.034,0.004),dkM);g2.position.set(0,0.002,0.068+sr*0.010);slide.add(g1,g2);}new Array(-1,1).forEach(sd=>{const sc1=new THREE.Mesh(new THREE.CylinderGeometry(0.0045,0.0045,0.058,8),dkM);sc1.rotation.z=Math.PI/2;sc1.position.set(0,-0.026,-0.018);const sc2=sc1.clone();sc2.position.set(0,-0.082,-0.034);g.add(sc1,sc2);});g.add(grip,panel,magBase,frm,rail,grd,trig,ham,sStop,slide);window.__PISTOL_PARTS={slide,trig,ham,slT:0}; g.scale.setScalar(0.76); g.position.set(0, 0.036, 0.022); } else if (weaponId === 'rifle') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.42), darkMetal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), steel);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.015, 0.34);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.095, 0.22), wood);
      stock.position.set(0, -0.015, -0.30);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.17, 0.065), steel);
      mag.rotation.x = 0.22; mag.position.set(0, -0.10, 0.06);
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.035, 0.14), steel);
      scope.position.set(0, 0.062, -0.02);
      g.add(body, barrel, stock, mag, scope);
    } else if (weaponId === 'shotgun') {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.08, 0.28), darkMetal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 10), steel);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.022, 0.32);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 8), darkMetal);
      tube.rotation.x = Math.PI / 2; tube.position.set(0, -0.008, 0.28);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.06, 0.16), wood);
      pump.position.set(0, -0.01, 0.26);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.10, 0.25), wood);
      stock.position.set(0, -0.02, -0.24);
      g.add(receiver, barrel, tube, pump, stock);
    }
    g.traverse(c => { if (c.isMesh) c.castShadow = true; });
    return g;
  };
  const style = document.createElement('style');
  style.textContent = `
    #minimapBox { position: fixed; top: 6px; left: 6px; z-index: 25; display: flex; flex-direction: column; align-items: center; gap: 3px; pointer-events: none; }
    #minimapWrap { width: 118px; height: 118px; border-radius: 10px; background: rgba(14, 18, 24, 0.40); border: 1.5px solid rgba(175, 185, 198, 0.55); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.65), inset 0 0 10px rgba(0, 0, 0, 0.45); overflow: hidden; opacity: 0.4; }
    #minimapCanvas { width: 100%; height: 100%; display: block; }
    #coordsLabel { font-size: 10px; font-family: monospace; color: rgba(235, 244, 255, 0.85); background: rgba(6, 10, 16, 0.58); padding: 2px 7px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.12); }
    #bottomCenterHud { position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%); z-index: 25; display: flex; flex-direction: column; align-items: center; gap: 5px; }
    #hpGoldFrame { width: 246px; height: 8px; background: #000000; border: 1.5px solid #d4af37; border-radius: 4px; padding: 1px; box-shadow: 0 2px 10px rgba(0,0,0,0.6); pointer-events: none; }
    #hpNeonFill { width: 100%; height: 100%; border-radius: 2px; background: #39ff14; box-shadow: 0 0 8px #39ff14; transition: width 0.14s ease, background-color 0.2s ease, box-shadow 0.2s ease; }
    #hotbar { display: flex; align-items: center; gap: 5px; background: rgba(8, 12, 18, 0.42); padding: 4px 7px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); backdrop-filter: blur(6px); }
    .hb-slot { position: relative; width: 34px; height: 34px; border-radius: 7px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15); display: flex; flex-direction: column; align-items: center; justify-content: center; color: #eef6ff; font-size: 8px; cursor: pointer; user-select: none; transition: 0.12s; }
    .hb-slot:hover { border-color: rgba(255,255,255,0.45); background: rgba(255,255,255,0.14); }
    .hb-slot.active { border-color: #d4af37; background: rgba(212, 175, 55, 0.22); box-shadow: 0 0 8px rgba(212,175,55,0.35); }
    .hb-slot.empty { opacity: 0.52; }
    .hb-key { position: absolute; top: 1px; left: 3px; font-size: 7.5px; font-weight: 700; color: #cbd5e0; }
    .hb-icon { font-size: 14px; line-height: 1; margin-top: 2px; }
    .hb-sub { font-size: 6.5px; opacity: 0.85; max-width: 31px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hb-sep { width: 1px; height: 22px; background: rgba(255,255,255,0.14); margin: 0 1px; }
    .corner-btn { position: fixed; bottom: 12px; z-index: 25; width: 40px; height: 40px; border-radius: 10px; background: rgba(8, 12, 18, 0.48); border: 1px solid rgba(255,255,255,0.18); backdrop-filter: blur(6px); color: #f0f6fc; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; user-select: none; }
    .corner-btn:hover { background: rgba(255,255,255,0.16); border-color: rgba(255,255,255,0.42); }
    #cornerBackpack { left: 14px; }
    #cornerGrenade { right: 14px; } .corner-key { position: absolute; top: 2px; left: 4px; font-size: 8px; font-weight: 700; color: #cbd5e0; }
    .corner-icon { font-size: 16px; line-height: 1; }
    .corner-cnt { font-size: 8px; font-weight: 700; opacity: 0.9; margin-top: 1px; }
    #backpackModal { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; background: rgba(6, 10, 16, 0.65); backdrop-filter: blur(5px); }
    #backpackModal.open { display: flex; }
    .bp-window { box-sizing: border-box; position: relative; width: 520px; max-width: 92vw; margin: auto; background: linear-gradient(145deg, rgba(28, 34, 44, 0.56), rgba(16, 20, 28, 0.68)); backdrop-filter: blur(22px) saturate(1.35); -webkit-backdrop-filter: blur(22px) saturate(1.35); color: #f8fafc; border-radius: 18px; padding: 20px; border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.18); font-family: 'Segoe UI', system-ui, sans-serif; } #cornerBackpack { width: 54px !important; height: 54px !important; background: transparent !important; border: none !important; backdrop-filter: none !important; box-shadow: none !important; filter: drop-shadow(0 5px 10px rgba(0,0,0,0.75)); transition: transform 0.16s ease; } #cornerBackpack:hover { transform: scale(1.07); } #cornerBackpack .corner-key { top: 6px; left: 50%; transform: translateX(-50%); background: rgba(9, 10, 15, 0.85); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.28); padding: 0 5px; border-radius: 4px; font-size: 9px; z-index: 2; } .bp-close { position: absolute; top: 10px; right: 12px; width: 20px; height: 20px; border: none; background: transparent; color: #94a3b8; font-size: 16px; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center; border-radius: 6px; opacity: 0.75; transition: opacity 0.15s, color 0.15s, background 0.15s; } .bp-close:hover { opacity: 1; color: #e2e8f0; background: rgba(255,255,255,0.08); } .bp-top { padding-right: 22px; display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.10); } .bp-money { display: inline-flex; align-items: center; justify-content: center; gap: 6px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(212, 175, 55, 0.42); box-shadow: 0 0 10px rgba(212, 175, 55, 0.12); color: #f3d27a; text-shadow: 0 0 6px rgba(212, 175, 55, 0.35); padding: 5px 12px; border-radius: 10px; font-weight: 700; font-size: 14.5px; letter-spacing: 0.4px; } .bp-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; width: 100%; box-sizing: border-box; } .bp-item { box-sizing: border-box; width: 100%; aspect-ratio: 1 / 1; border-radius: 12px; background: rgba(255, 255, 255, 0.045); border: 1px solid rgba(255, 255, 255, 0.11); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6px 4px; text-align: center; cursor: pointer; position: relative; color: #f1f5f9; font-size: 11px; font-weight: 400; letter-spacing: 0.25px; line-height: 1.32; transition: background 0.15s, border-color 0.15s, transform 0.12s; } .bp-item svg { width: 30px; height: 30px; margin-bottom: 3px; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.65)); } .bp-item.has:hover { background: rgba(255, 255, 255, 0.11); border-color: rgba(255, 255, 255, 0.32); transform: translateY(-1px); } .bp-item.equipped { border-color: rgba(104, 211, 145, 0.65); background: rgba(72, 187, 120, 0.14); } .bp-badge { position: absolute; top: 4px; right: 6px; font-size: 9px; font-weight: 700; color: #86efac; }
    .bp-bike-tip{position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%) translateY(4px);background:rgba(10,14,22,0.92);border:1px solid rgba(250,204,21,0.75);box-shadow:0 6px 18px rgba(0,0,0,0.65),0 0 10px rgba(250,204,21,0.3);color:#fef08a;padding:4px 10px;border-radius:8px;font-size:11.5px;font-weight:700;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 0.16s ease,transform 0.16s ease;z-index:10;}.bp-item:hover .bp-bike-tip{opacity:1;transform:translateX(-50%) translateY(0);}#toastMsg { position: fixed; bottom: 102px; left: 50%; transform: translateX(-50%); z-index: 40; background: rgba(10, 14, 22, 0.42); backdrop-filter: blur(4px); color: #fff; padding: 5px 13px; border-radius: 16px; font-size: 11.5px; border: 1px solid rgba(255,255,255,0.16); opacity: 0; transition: opacity 0.2s; pointer-events: none; }
  `;
  document.head.appendChild(style);
  window.initGameUIAndInventory = function(scene, player, camera) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="minimapBox"><div id="minimapWrap"><canvas id="minimapCanvas" width="118" height="118"></canvas></div><div id="coordsLabel">X:0 Z:0</div></div>
      <div id="toastMsg"></div>
      <div id="cornerBackpack" class="corner-btn" title="T — Рюкзак"><span class="corner-key">T</span><span class="corner-icon" style="display:flex;align-items:center;justify-content:center;width:48px;height:48px;">${window.ITEM_ICONS_SVG.backpack.replace('width="22" height="22"','width="54" height="54"')}</span></div>
      <div id="bottomCenterHud">
        <div id="hpGoldFrame"><div id="hpNeonFill"></div></div>
        <div id="hotbar">
          <div class="hb-slot empty" data-slot="0"><span class="hb-key">1</span><div class="hb-icon"></div><div class="hb-sub">Пусто</div></div>
          <div class="hb-slot empty" data-slot="1"><span class="hb-key">2</span><div class="hb-icon"></div><div class="hb-sub">Пусто</div></div>
          <div class="hb-slot empty" data-slot="2"><span class="hb-key">3</span><div class="hb-icon"></div><div class="hb-sub">Пусто</div></div>
          <div class="hb-slot empty" data-slot="3"><span class="hb-key">4</span><div class="hb-icon"></div><div class="hb-sub">Пусто</div></div>
          <div class="hb-sep"></div>
          <div class="hb-slot empty" id="slotE"><span class="hb-key">E</span><div class="hb-icon"></div><div class="hb-sub">Лечение</div></div>
          <div class="hb-slot active" id="slotH"><span class="hb-key">H</span><div class="hb-icon">✊</div><div class="hb-sub">Руки</div></div>
          <div class="hb-slot" id="slotQ"><span class="hb-key">Q</span><div class="hb-icon">⚡</div><div class="hb-sub" id="qState">Скил</div></div>
        </div>
      </div>
      <div id="cornerGrenade" class="corner-btn" title="G — Граната"><span class="corner-key">G</span><span class="corner-icon" style="display:flex;">${window.ITEM_ICONS_SVG.grenade}</span><span class="corner-cnt" id="gCount">x2</span></div>
      <div id="backpackModal"><div class="bp-window"><button type="button" class="bp-close" id="bpCloseBtn" title="Закрыть (T / Esc)">✕</button><div class="bp-top"><div><b style="font-size:16px;display:inline-flex;align-items:center;gap:8px;color:#f8fafc;font-weight:600;letter-spacing:0.3px;">${window.ITEM_ICONS_SVG.backpack}<span>Рюкзак</span></b><div style="font-size:10.5px;opacity:0.7;">Клик по оружию — в слот 1-4 | Клик по еде/аптечке — лечиться</div></div><div class="bp-money" id="bpMoney">🪙 100</div></div><div class="bp-grid" id="bpGrid"></div></div></div>
    `);

    const state = {
      money: 100, hp: 100, maxHp: 100, weaponSlots: [null, null, null, null], activeSlot: -1, skillCooldown: 0, backpackOpen: false,
      items: new Array()
    };
    window.GAME_STATE = state;

    const toastEl = document.getElementById('toastMsg');
    let toastTimer = null;
    function showToast(txt) { toastEl.textContent = txt; toastEl.style.opacity = '1'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, 1600); }

    const handWeaponHolder = new THREE.Group();
    handWeaponHolder.position.set(0, -0.258, 0.008);
    handWeaponHolder.rotation.set(1.18, 0, 0);
    (player.forearmLPivot || player.armLPivot).add(handWeaponHolder);
    window.addEventListener('keydown', e => { if (e.code === 'KeyX') setTimeout(() => { if (window.syncWeaponHandSide) window.syncWeaponHandSide(); }, 10); });
    window.syncWeaponHandSide = function() {
      const isLeft = (window.__SHOULDER_SIDE || 1) > 0;
      const targetParent = isLeft ? (player.forearmLPivot || player.armLPivot) : (player.forearmRPivot || player.armRPivot);
      if (handWeaponHolder.parent !== targetParent) targetParent.add(handWeaponHolder);
    };
    window.PLAYER_WEAPON_HOLDER = handWeaponHolder;
    let currentHandWeaponId = null;
    function syncHandWeaponModel(w) { if (window.syncWeaponHandSide) window.syncWeaponHandSide();
      const nextId = w ? w.id : null;
      if (nextId === currentHandWeaponId) return;
      currentHandWeaponId = nextId;
      while (handWeaponHolder.children.length) handWeaponHolder.remove(handWeaponHolder.children[0]);
      if (player.armLPivot) player.armLPivot.visible = true; if (player.armRPivot) player.armRPivot.visible = true; if (nextId) handWeaponHolder.add(window.buildWeapon3DModel(nextId));
    }

    let prevHpVal=100;const vigEl=document.createElement("div");vigEl.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:28;opacity:0;transition:opacity 0.22s ease-out;";document.body.appendChild(vigEl);function flashVignette(isHeal){vigEl.style.background=isHeal?"radial-gradient(circle,transparent 58%,rgba(34,197,94,0.34) 100%)":"radial-gradient(circle,transparent 54%,rgba(220,38,38,0.46) 100%)";vigEl.style.opacity="1";clearTimeout(vigEl._t);vigEl._t=setTimeout(()=>{vigEl.style.opacity="0";},220);}function updateHpBar() { if(typeof prevHpVal==="number"&&state.hp!==prevHpVal){flashVignette(state.hp>prevHpVal);}prevHpVal=state.hp;
      const fill = document.getElementById('hpNeonFill');
      if (!fill) return;
      const pct = Math.max(0, Math.min(1, state.hp / state.maxHp));
      fill.style.width = Math.round(pct * 100) + '%';
      const col = `hsl(${Math.round(pct * 115)}, 100%, 52%)`;
      fill.style.backgroundColor = col; fill.style.boxShadow = `0 0 8px ${col}`;
    }
    updateHpBar();

    function getBestHealItem() {
      let best = null;
      for (const it of state.items) if (it.type === 'heal' && it.count > 0 && (!best || it.heal > best.heal)) best = it;
      return best;
    }

            window.WEAPON_GRADE_STYLES = {
      1: { border: '#22c55e', bg: 'rgba(34,197,94,0.16)',  glow: 'rgba(34,197,94,0.38)',  bonus: '' },
      2: { border: '#3b82f6', bg: 'rgba(59,130,246,0.20)', glow: 'rgba(59,130,246,0.45)', bonus: '+10% Урон' },
      3: { border: '#a855f7', bg: 'rgba(168,85,247,0.22)', glow: 'rgba(168,85,247,0.48)', bonus: '+20% Урон' },
      4: { border: '#eab308', bg: 'rgba(234,179,8,0.22)',  glow: 'rgba(234,179,8,0.50)',  bonus: '+35% Урон' },
      5: { border: '#ef4444', bg: 'rgba(239,68,68,0.24)',  glow: 'rgba(239,68,68,0.55)',  bonus: '+50% Урон' }
    };
    window.getWeaponAmmoText = function(wId) { if (wId === 'viking_sword' || wId === 'wooden_stick' || wId === 'rusty_shovel' || wId === 'super_shovel') return 'Ближний бой';
      const mag = (window.__MAG_AMMO && typeof window.__MAG_AMMO[wId] === 'number') ? window.__MAG_AMMO[wId] : 0;
      const res = (state.ammo && typeof state.ammo[wId] === 'number') ? state.ammo[wId] : 0;
      return mag + '/' + res + ' патр.';
    };
    function refreshHotbar() {
      document.querySelectorAll('.hb-slot[data-slot]').forEach(el => {
        const idx = Number(el.dataset.slot), w = state.weaponSlots[idx];
        el.classList.toggle('empty', !w); el.classList.toggle('active', state.activeSlot === idx && !!w);
        el.querySelector('.hb-icon').innerHTML = w ? window.getItemIconHtml(w) : '';
        const subEl = el.querySelector('.hb-sub');
        if (w) {
          const g = Math.max(1, Math.min(5, w.grade || 1));
          const st = window.WEAPON_GRADE_STYLES[g] || window.WEAPON_GRADE_STYLES[1];
          el.style.borderColor = st.border;
          el.style.background = st.bg;
          el.style.boxShadow = state.activeSlot === idx ? ('0 0 12px ' + st.glow) : 'none';
          subEl.innerHTML = w.name + '<br><span style="font-size:9px;opacity:0.88;">' + window.getWeaponAmmoText(w.id) + '</span>';
        } else {
          el.style.borderColor = ''; el.style.background = ''; el.style.boxShadow = '';
          subEl.textContent = 'Пусто';
        }
      });
      document.getElementById('slotH').classList.toggle('active', state.activeSlot === -1);
      if (window.syncWeaponHandSide) window.syncWeaponHandSide(); syncHandWeaponModel(state.activeSlot !== -1 ? state.weaponSlots[state.activeSlot] : null);
      const bestHeal = getBestHealItem(), slotE = document.getElementById('slotE');
      slotE.classList.toggle('empty', !bestHeal); slotE.querySelector('.hb-icon').innerHTML = bestHeal ? window.getItemIconHtml(bestHeal) : ''; slotE.querySelector('.hb-sub').textContent = bestHeal ? `+${bestHeal.heal}` : 'Пусто';
      const gren = state.items.find(i => i.type === 'grenade'), gCnt = gren ? gren.count : 0;
      document.getElementById('gCount').textContent = 'x' + gCnt; document.getElementById('cornerGrenade').style.opacity = gCnt > 0 ? '1' : '0.45';
    }

    document.querySelectorAll('.hb-slot[data-slot]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.slot);
        if (state.weaponSlots[idx]) { if (window.__IS_MOBILE_VIEW && state.activeSlot !== idx) { state.activeSlot = idx; refreshHotbar(); showToast(`Выбрано: ${state.weaponSlots[idx].name}`); return; } const rem = state.weaponSlots[idx]; state.weaponSlots[idx] = null; if (state.activeSlot === idx) state.activeSlot = -1; refreshHotbar(); if (state.backpackOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderBackpack(); } showToast(`Убрано: ${rem.name}`); }
      });
    });

    window.assignOrPickWeapon = function(item) {
      const ex = state.weaponSlots.findIndex(w => w && w.id === item.id);
      if (ex !== -1) { state.weaponSlots[ex] = null; if (state.activeSlot === ex) state.activeSlot = -1; showToast(`${item.name} снят`); }
      else { const fr = state.weaponSlots.findIndex(w => w === null); if (fr === -1) { showToast('Слоты 1–4 заняты!'); return; } state.weaponSlots[fr] = item; state.activeSlot = fr; showToast(`${item.name} -> слот ${fr + 1}`); }
      refreshHotbar(); if (state.backpackOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderBackpack(); }
    };
    function useBestHeal() {
      const best = getBestHealItem();
      if (!best) { showToast('Нет еды/аптечек!'); return; }
      if (state.hp >= state.maxHp) { showToast('ХП 100%!'); return; }
      state.hp = Math.min(state.maxHp, state.hp + best.heal); best.count--;
      if (best.count <= 0) state.items = state.items.filter(i => i !== best);
      updateHpBar(); refreshHotbar(); if (state.backpackOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderBackpack(); } showToast(`+${best.heal} HP (${best.name})`);
    }

    const activeGrenades = [];
    function throwGrenade() {
      const gren = state.items.find(i => i.type === 'grenade' && i.count > 0);
      if (!gren) { showToast('Нет гранат!'); return; }
      gren.count--; refreshHotbar(); if (state.backpackOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderBackpack(); }
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshStandardMaterial({ color: 0x2f4f2f, roughness: 0.5 }));
      const dir = new THREE.Vector3(Math.sin(player.root.rotation.y), 0.55, Math.cos(player.root.rotation.y)).normalize();
      mesh.position.copy(player.root.position).add(new THREE.Vector3(0, 1.45, 0)); scene.add(mesh);
      activeGrenades.push({ mesh, vel: dir.multiplyScalar(14), timer: 1.8 }); showToast('💣 Бросок!');
    }

    window.__FLY_MODE = false; const pinBox=document.createElement("div"); pinBox.style.cssText="position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:55;display:none;align-items:center;gap:6px;padding:7px 10px;border-radius:12px;background:rgba(10,14,24,0.88);backdrop-filter:blur(10px);border:1.5px solid #38bdf8;box-shadow:0 0 18px rgba(56,189,248,0.45);"; pinBox.innerHTML='<span style="font-size:12px;color:#bae6fd;font-weight:700;">🔐 Код:</span><input id="qPinInp" type="password" maxlength="10" placeholder="••••" style="width:74px;padding:3px 7px;border-radius:6px;border:1px solid rgba(56,189,248,0.5);background:#090d16;color:#fff;font-weight:800;font-size:13px;outline:none;text-align:center;"><button id="qPinOk" style="padding:3px 8px;border-radius:6px;border:none;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer;">OK</button><button id="qPinNo" style="padding:2px 6px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:#94a3b8;font-size:11px;cursor:pointer;">✕</button>'; document.body.appendChild(pinBox); const pinInp=document.getElementById("qPinInp"); function closePin(fail){ pinBox.style.display="none"; window.__UI_MODAL_OPEN=state.backpackOpen||window.__GAME_PAUSED; if(fail){ state.skillCooldown=1200; showToast("🔒 Неверный код! Откат скилла 20 мин."); } const cvs=document.querySelector("canvas"); if(cvs&&cvs.requestPointerLock&&!window.__UI_MODAL_OPEN)cvs.requestPointerLock(); } function checkPin(){ if(["vnik","мтшл"].includes(pinInp.value.trim().toLowerCase())){ window.__Q_PIN_UNLOCKED=true; window.__HAS_BONE_BIKE=true; window.__POISON_CRAFTED=true; if(!state.items.some(x=>x&&x.id==="bone_bike"))state.items.push({id:"bone_bike",name:"Костяной Мотоцикл",desc:"Кликните по иконке в рюкзаке или нажмите B",type:"vehicle",icon:"🏍️",count:1,noDrop:true}); if(!state.items.some(x=>x&&x.id==="viking_sword"))state.items.push({id:"viking_sword",name:"Ядовитый Меч Викингов",type:"weapon",icon:"⚔️",count:1,grade:5,poisoned:true}); refreshHotbar(); if(state.backpackOpen)renderBackpack(); pinBox.style.display="none"; activateFlyNow(); showTesterNote(); } else { closePin(true); } } document.getElementById("qPinOk").onclick=checkPin; document.getElementById("qPinNo").onclick=()=>closePin(true); pinInp.onkeydown=e=>{ e.stopPropagation(); if(e.key==="Enter")checkPin(); else if(e.key==="Escape")closePin(true); };
    function triggerSkill() { if(!window.__FLY_MODE && !window.__Q_PIN_UNLOCKED){ if(state.skillCooldown>0){ const m=Math.ceil(state.skillCooldown/60); showToast("⏳ Скилл на откате: ~"+m+" мин."); return; } pinInp.value=""; pinBox.style.display="flex"; window.__UI_MODAL_OPEN=true; if(document.pointerLockElement)document.exitPointerLock(); setTimeout(()=>pinInp.focus(),20); return; } activateFlyNow(); } const noteMod=document.createElement("div"); noteMod.style.cssText="position:fixed;inset:0;z-index:92;display:none;align-items:center;justify-content:center;background:rgba(8,10,16,0.58);backdrop-filter:blur(7px);"; noteMod.innerHTML='<div id="noteCard" style="width:min(490px,92vw);padding:26px 28px;border-radius:16px;background:linear-gradient(155deg,#f5ead2,#e4cfa3);border:2px solid #926c34;box-shadow:0 22px 60px rgba(0,0,0,0.75),inset 0 0 28px rgba(146,108,52,0.35);color:#2b1d0e;font-family:Georgia,serif;text-align:left;position:relative;"><button id="closeTesterNote" style="position:absolute;top:12px;right:14px;background:transparent;border:none;color:#5c3811;font-size:18px;font-weight:900;cursor:pointer;line-height:1;">✕</button><div style="font-size:18px;font-weight:900;color:#5c3811;margin-bottom:12px;border-bottom:1px solid rgba(92,56,17,0.28);padding-bottom:8px;">📜 Внимание тестировщикам:</div><p style="font-size:15px;line-height:1.58;margin-bottom:12px;">«За горами у побережья был замечен дрейфующий плот с кладом.»</p><p style="font-size:15px;line-height:1.58;margin-bottom:4px;">«Желающим раздобыть костяной транспорт следует разобраться с мамонтом, покоящимся у подножия горы, но осторожнее — он недолго будет дремать.»</p><p style="font-size:15px;line-height:1.58;margin-bottom:4px;">«Также на пляже появилась змеиная нора — обитающая там змея очень ценная.»</p></div>'; document.body.appendChild(noteMod); function closeTesterScroll(){ noteMod.style.display="none"; window.__UI_MODAL_OPEN=state.backpackOpen||window.__GAME_PAUSED; const cvs=document.querySelector("canvas"); if(cvs&&cvs.requestPointerLock&&!window.__UI_MODAL_OPEN)cvs.requestPointerLock(); } function showTesterNote(){ noteMod.style.display="flex"; noteMod.style.cursor="default"; window.__UI_MODAL_OPEN=true; if(document.pointerLockElement)document.exitPointerLock(); } document.getElementById("closeTesterNote").onclick=closeTesterScroll; noteMod.onclick=e=>{ if(e.target===noteMod)closeTesterScroll(); }; function activateFlyNow() {
      window.__FLY_MODE = !window.__FLY_MODE;
      const slotQ = document.getElementById('slotQ');
      const qState = document.getElementById('qState');
      if (slotQ) slotQ.classList.toggle('active', window.__FLY_MODE);
      if (qState) qState.textContent = window.__FLY_MODE ? 'Полёт' : 'Скил';
      if (window.__FLY_MODE) { state.activeSlot = -1; refreshHotbar();
        window.__FLY_CATCH_TIMER = 0.48; if (player.onGround) { player.vy = 6.8; player.onGround = false; } else { player.vy = Math.max(-14.0, (player.vy || -4.0) * 0.85); }
        showToast('🕊️ Режим полёта ВКЛ (W/S — по камере, Space/C — высота)');
      } else {
        showToast('🪂 Режим полёта ВЫКЛ');
      }
    }

    const bpModal = document.getElementById('backpackModal'), bpGrid = document.getElementById('bpGrid');
    function tryCombineBearFeed(){const arr=state.items;for(let i=0;i<arr.length-1;i++){const a=arr[i],b=arr[i+1];if(!a||!b)continue;if((a.id==="rusty_shovel"&&b.id==="wooden_stick")||(a.id==="wooden_stick"&&b.id==="rusty_shovel")){const maxG=Math.max(a.grade||1,b.grade||1);for(let s=0;s<4;s++)if(state.weaponSlots[s]&&(state.weaponSlots[s].id==="rusty_shovel"||state.weaponSlots[s].id==="wooden_stick")){state.weaponSlots[s]=null;if(state.activeSlot===s)state.activeSlot=-1;}const clean=arr.filter((_,idx)=>idx!==i&&idx!==i+1);clean.splice(i,0,{id:"super_shovel",name:"Усиленная лопата",type:"weapon",icon:"⛏️",count:1,grade:maxG});state.items=clean;if(window.GAME_STATE)window.GAME_STATE.items=clean;currentHandWeaponId=null;refreshHotbar();showToast("⛏️✨ Объединено в «Усиленную лопату» (Грейд "+maxG+")!");return true;}}for(let i=0;i<arr.length;i++){const g=arr[i];if(g&&g.id==="poison_gland"&&(g.count||0)>=30){g.count-=30;const clean=arr.filter(x=>x&&(x.count||0)>0);clean.splice(Math.min(i,clean.length),0,{id:"potent_poison",name:"Мощный яд",desc:"Положите рядом с мечом",type:"poison",count:1,icon:"🧪"});state.items=clean;if(window.GAME_STATE)window.GAME_STATE.items=clean;window.__POISON_CRAFTED=true;showToast("☣️ Собрано 30 желез! Получен «Мощный яд»! Между палатками доступна Лопата!");return true;}if(g&&g.id==="potent_poison"&&(g.count||0)>0){const nb=[arr[i-1],arr[i+1]].find(x=>x&&x.id==="viking_sword");if(nb&&!nb.poisoned){nb.poisoned=true;nb.name="Ядовитый Меч Викингов";nb.grade=5;g.count-=1;const clean=arr.filter(x=>x&&(x.count||0)>0);state.items=clean;if(window.GAME_STATE)window.GAME_STATE.items=clean;currentHandWeaponId=null;refreshHotbar();showToast("⚔️☣️ Меч Викингов отравлен! Урон x2, Рывок x2, Откат x2 + Яд!");return true;}}}for(let i=0;i<arr.length-1;i++){const a=arr[i],b=arr[i+1];if(!a||!b)continue;if((a.id==="pork_meat"&&b.id==="apple")||(a.id==="apple"&&b.id==="pork_meat")){const m=a.id==="pork_meat"?a:b,ap=a.id==="apple"?a:b,craft=Math.min(m.count||1,ap.count||1);m.count-=craft;ap.count-=craft;const clean=arr.filter(x=>x&&(x.count||0)>0);const ex=clean.find(x=>x.id==="bear_feed");if(ex)ex.count+=craft;else clean.splice(Math.min(i,clean.length),0,{id:"bear_feed",name:"Корм",desc:"Вкусная каша для мишки",type:"feed",count:craft,icon:"🥣"});state.items=clean;if(window.GAME_STATE)window.GAME_STATE.items=clean;showToast("🥣 Объединено: Корм (Вкусная каша для мишки) x"+craft);return true;}}return false;}let dragSlot=-1;function renderBackpack(){tryCombineBearFeed();document.getElementById("bpMoney").innerHTML="<span style=\"display:flex;align-items:center;\">"+window.ITEM_ICONS_SVG.money+"</span><span style=\"line-height:1;\">"+state.money.toLocaleString("ru-RU")+"</span>";bpGrid.innerHTML="";for(let i=0;i<15;i++){const it=state.items[i],div=document.createElement("div");div.dataset.idx=i;if(!it){div.className="bp-item";bpGrid.appendChild(div);continue;}const sNum=state.weaponSlots.findIndex(w=>w&&w.id===it.id);div.className="bp-item has"+(sNum!==-1?" equipped":"");div.draggable=true;if(it.desc||it.id==="bear_feed")div.title=it.desc||"Вкусная каша для мишки";let subInfo="";if(it.type==="weapon"){const g=Math.max(1,Math.min(5,it.grade||1)),st=window.WEAPON_GRADE_STYLES[g]||window.WEAPON_GRADE_STYLES[1];div.style.borderColor=st.border;div.style.background=st.bg;div.style.boxShadow="inset 0 0 10px "+st.glow;subInfo=window.getWeaponAmmoText(it.id)+(st.bonus?"<br><span style=\"color:"+st.border+";font-weight:500;\">"+st.bonus+"</span>":"");}else if(it.type==="heal"){subInfo="+"+it.heal+" HP (x"+it.count+")"+(it.id==="pork_meat"?" • с 🍎=Корм":"");}else if(it.id==="bear_feed"){subInfo="Для мишки (x"+it.count+")";}else if(it.id==="bone_bike"){div.style.borderColor="#facc15";div.style.boxShadow="0 0 16px rgba(250,204,21,0.85), inset 0 0 12px rgba(250,204,21,0.35)";div.style.background="rgba(250,204,21,0.14)";subInfo="";div.insertAdjacentHTML("beforeend",'<div class="bp-bike-tip">("B" - сесть)</div>');}else if(it.id==="potent_poison"){div.style.borderColor="#39ff14";div.style.boxShadow="0 0 14px rgba(57,255,20,0.75), inset 0 0 10px rgba(57,255,20,0.35)";div.style.background="rgba(34,197,94,0.22)";subInfo="Положите рядом с мечом";}else{subInfo="x"+it.count;}div.innerHTML=(sNum!==-1?"<span class=\"bp-badge\">["+(sNum+1)+"]</span>":"")+"<span style=\"display:flex;align-items:center;justify-content:center;height:22px;\">"+window.getItemIconHtml(it)+"</span>"+(it.id==="bone_bike"?"<b style='color:#ffffff;font-size:13px;text-shadow:0 0 8px #ffffff,0 0 14px #e0f2fe;letter-spacing:0.5px;'>Мотик</b><span style='margin-top:3px;padding:2px 9px;border-radius:6px;background:rgba(9,11,16,0.88);border:1px solid rgba(255,255,255,0.22);color:#ffffff;font-weight:700;font-size:11px;letter-spacing:0.4px;'>Сесть</span>":"<b>"+it.name+"</b><small style=\"line-height:1.2;\">"+subInfo+"</small>");div.addEventListener("dragstart",()=>{dragSlot=i;});div.addEventListener("dragover",e=>e.preventDefault());div.addEventListener("drop",e=>{e.preventDefault();if(dragSlot>=0&&dragSlot!==i&&state.items[dragSlot]&&state.items[i]){const tmp=state.items[dragSlot];state.items[dragSlot]=state.items[i];state.items[i]=tmp;dragSlot=-1;renderBackpack();}});div.addEventListener("click",()=>{if(it.id==="bone_bike"){if(window.toggleBoneBike)window.toggleBoneBike();if(state.backpackOpen)toggleBackpack();return;}if(it.type==="weapon")window.assignOrPickWeapon(it);else if(it.type==="outfit"){const OUTFIT_CATALOG={outfit_maroon:{id:"outfit_maroon",name:"Бордовая рубашка",type:"outfit",icon:"👕",count:1},outfit_blue:{id:"outfit_blue",name:"Голубая футболка",type:"outfit",icon:"👕",count:1}},prevId=(window.__PLAYER_OUTFIT&&window.__PLAYER_OUTFIT.currentId)||"outfit_maroon";if(prevId===it.id)return;if(window.setPlayerOutfit)window.setPlayerOutfit(it.id);const idx=state.items.indexOf(it);if(idx!==-1)state.items[idx]=Object.assign({},OUTFIT_CATALOG[prevId]||OUTFIT_CATALOG.outfit_maroon);renderBackpack();showToast("Надето: "+it.name);}else if(it.type==="heal"){if(state.hp>=state.maxHp){showToast("ХП 100%!");return;}state.hp=Math.min(state.maxHp,state.hp+it.heal);it.count--;if(it.count<=0)state.items=state.items.filter(x=>x!==it);updateHpBar();refreshHotbar();renderBackpack();showToast("+"+it.heal+" HP");}else if(it.id==="bear_feed"){showToast("🥣 Вкусная каша для мишки — покорми медвежонка на F!");}else if(it.id==="message_bottle"&&window.openMessageBottleModal){window.openMessageBottleModal(it);}});bpGrid.appendChild(div);}}window.dropBackpackItem = function(idx) { const it = state.items[idx]; if (!it) return; const dropObj = Object.assign({}, it, { count: 1 }); if (it.type === "weapon") { const wIdx = state.weaponSlots.findIndex(w => w && w.id === it.id); if (wIdx !== -1) { state.weaponSlots[wIdx] = null; if (state.activeSlot === wIdx) state.activeSlot = -1; } state.items.splice(idx, 1); } else if ((it.count || 1) > 1) { it.count -= 1; } else { state.items.splice(idx, 1); } if (window.GAME_STATE && window.GAME_STATE !== state) window.GAME_STATE.items = state.items; if (window.spawnWorldLoot && player && player.root) { const yaw = player.root.rotation.y, dx = player.root.position.x + Math.sin(yaw) * 1.15 + (Math.random() - 0.5) * 0.45, dz = player.root.position.z + Math.cos(yaw) * 1.15 + (Math.random() - 0.5) * 0.45; window.spawnWorldLoot(dx, dz, dropObj); } refreshHotbar(); renderBackpack(); showToast("Выброшено: " + (dropObj.icon || "") + " " + dropObj.name); }; bpModal.addEventListener("dragover", e => { if (!e.target.closest(".bp-window")) e.preventDefault(); }); bpModal.addEventListener("drop", e => { if (!e.target.closest(".bp-window") && dragSlot >= 0) { e.preventDefault(); const idx = dragSlot; dragSlot = -1; window.dropBackpackItem(idx); } }); function toggleBackpack() { state.backpackOpen = !state.backpackOpen; window.__UI_MODAL_OPEN = state.backpackOpen || window.__GAME_PAUSED; bpModal.classList.toggle('open', state.backpackOpen); if (state.backpackOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderBackpack(); } }
    document.getElementById('cornerBackpack').addEventListener('click', toggleBackpack); document.getElementById('bpCloseBtn').addEventListener('click', toggleBackpack);
    document.getElementById('cornerGrenade').addEventListener('click', () => { if (window.throwPlayerGrenade) window.throwPlayerGrenade(); refreshHotbar(); });
    document.getElementById('slotE').addEventListener('click', useBestHeal);
    document.getElementById('slotH').addEventListener('click', () => { state.activeSlot = -1; refreshHotbar(); });
    document.getElementById('slotQ').addEventListener('click', triggerSkill);

    window.addEventListener('keydown', (e) => {
      if (window.__GAME_PAUSED) return;
      if (e.code === 'KeyT') { e.preventDefault(); toggleBackpack(); return; }
      if (e.code === 'Escape' && state.backpackOpen) { toggleBackpack(); return; }
      if (state.backpackOpen) return;
      if (player && player.__ON_BONE_BIKE) return; if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (state.weaponSlots[idx]) { state.activeSlot = idx; refreshHotbar(); } else showToast(`Слот ${idx + 1} пуст`);
      } else if (e.code === 'KeyH') { state.activeSlot = -1; refreshHotbar(); }
      else if (e.code === 'KeyE') useBestHeal();
      else if (e.code === 'KeyQ' && !e.repeat) { e.preventDefault(); triggerSkill(); }
      else if (e.code === 'KeyG') {
        e.preventDefault();
        if (window.throwPlayerGrenade) window.throwPlayerGrenade();
        refreshHotbar();
        return;
      }
    });

    const mmCanvas = document.getElementById('minimapCanvas'), mmCtx = mmCanvas.getContext('2d'), coordsEl = document.getElementById('coordsLabel');
    const bgMap = document.createElement('canvas'); bgMap.width = 240; bgMap.height = 240;
    const bgCtx = bgMap.getContext('2d'), imgData = bgCtx.createImageData(240, 240);
    for (let py = 0; py < 240; py++) for (let px = 0; px < 240; px++) {
      const wx = ((px / 240) * 2 - 1) * window.ISLAND_RADIUS, wz = ((py / 240) * 2 - 1) * window.ISLAND_RADIUS, h = window.getTerrainHeight(wx, wz), idx = (py * 240 + px) * 4;
      if (h < 0) { imgData.data[idx] = 24; imgData.data[idx+1] = 105; imgData.data[idx+2] = 165; } else if (h < 2.2) { imgData.data[idx] = 185; imgData.data[idx+1] = 155; imgData.data[idx+2] = 95; } else if (h < 14) { imgData.data[idx] = 48; imgData.data[idx+1] = 105; imgData.data[idx+2] = 36; } else { imgData.data[idx] = 75; imgData.data[idx+1] = 72; imgData.data[idx+2] = 70; }
      imgData.data[idx+3] = 255;
    }
    bgCtx.putImageData(imgData, 0, 0); refreshHotbar(); window.GAME_UI_API = { refreshHotbar, renderBackpack, showToast, updateHpBar };

    return function updateUI(dt, camYaw) {
      if (state.skillCooldown > 0) { state.skillCooldown = Math.max(0, state.skillCooldown - dt); document.getElementById('qState').textContent = state.skillCooldown > 0 ? state.skillCooldown.toFixed(1) + 'с' : 'Скил'; }
      for (let i = activeGrenades.length - 1; i >= 0; i--) {
        const g = activeGrenades[i]; g.vel.y -= 18 * dt; g.mesh.position.addScaledVector(g.vel, dt);
        const gy = window.getTerrainHeight(g.mesh.position.x, g.mesh.position.z);
        if (g.mesh.position.y <= gy + 0.12) { g.mesh.position.y = gy + 0.12; g.vel.multiplyScalar(0.45); g.vel.y = Math.abs(g.vel.y) * 0.3; }
        g.timer -= dt;
        if (g.timer <= 0) { const flash = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffa500, transparent: true, opacity: 0.85 })); flash.position.copy(g.mesh.position); scene.add(flash); setTimeout(() => scene.remove(flash), 180); scene.remove(g.mesh); activeGrenades.splice(i, 1); }
      }
      const pxPos = player.root.position; coordsEl.textContent = `X:${Math.round(pxPos.x)} Z:${Math.round(pxPos.z)}`;
      mmCtx.clearRect(0, 0, 118, 118); mmCtx.save(); mmCtx.translate(59, 59); mmCtx.rotate(camYaw);
      const scale = 240 / (window.ISLAND_RADIUS * 2);
      mmCtx.drawImage(bgMap, -(pxPos.x + window.ISLAND_RADIUS) * scale * 2.2, -(pxPos.z + window.ISLAND_RADIUS) * scale * 2.2, 240 * 2.2, 240 * 2.2);
      mmCtx.restore(); mmCtx.fillStyle = '#fff'; mmCtx.beginPath(); mmCtx.moveTo(59, 52); mmCtx.lineTo(63, 63); mmCtx.lineTo(59, 60); mmCtx.lineTo(55, 63); mmCtx.closePath(); mmCtx.fill();
    };
  };
})();
