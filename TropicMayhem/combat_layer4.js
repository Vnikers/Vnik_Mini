// =============================================================================
// [LAYER 04: CLEAN COMBAT & BALLISTICS — CROSSHAIR, BULLETS, TRACERS & SFX]
// =============================================================================
(function() {
  const WEAPON_SPECS = {
    pistol:  { dmg: 34, range: 95, cooldown: 0.24, auto: false, pellets: 1, spread: 0.012, mag: 12, reloadTime: 1.05 },
    rifle:   { dmg: 52, range: 58, cooldown: 0.11, auto: true,  pellets: 1, spread: 0.022, mag: 30, reloadTime: 1.25 },
    shotgun: { dmg: 155, range: 26, cooldown: 0.68, auto: false, pellets: 7, spread: 0.080, mag: 6,  reloadTime: 1.15 },
    melee:   { dmg: 22, range: 2.8, cooldown: 0.38, auto: false, pellets: 1, spread: 0.0,   mag: 0,  reloadTime: 0 },
    wooden_stick: { dmg: 40, range: 3.1, cooldown: 0.44, auto: false, pellets: 1, spread: 0.0, mag: 0, reloadTime: 0 }
  };
  window.WEAPON_SPECS = WEAPON_SPECS;const pShells=new Array(),shGeo=new THREE.CylinderGeometry(0.009,0.009,0.032,7),shMat=new THREE.MeshStandardMaterial({color:0xfbbf24,metalness:0.9,roughness:0.18});window.spawnPistolShell=function(sc,wp,yaw){if(!sc||!wp)return;const m=new THREE.Mesh(shGeo,shMat);m.position.copy(wp);m.rotation.set(Math.random()*3,yaw,Math.random()*3);sc.add(m);const rx=Math.cos(yaw),rz=-Math.sin(yaw);pShells.push({m,vx:rx*(2.2+Math.random()*1.1),vy:2.4+Math.random()*0.9,vz:rz*(2.2+Math.random()*1.1),rx:(Math.random()-0.5)*28,rz:(Math.random()-0.5)*28,t:0.95});};window.updatePistolAnim=function(dt,el){for(let i=pShells.length-1;i>=0;i--){const s=pShells.at(i);s.t-=dt;s.vy-=13.5*dt;s.m.position.x+=s.vx*dt;s.m.position.y+=s.vy*dt;s.m.position.z+=s.vz*dt;s.m.rotation.x+=s.rx*dt;s.m.rotation.z+=s.rz*dt;if(s.t<=0){if(s.m.parent)s.m.parent.remove(s.m);pShells.splice(i,1);}}const pd=window.__PISTOL_PARTS;if(pd&&pd.slide){if(pd.slT>0)pd.slT=Math.max(0,pd.slT-dt);const k=pd.slT>0?Math.sin((pd.slT/0.12)*Math.PI):0;pd.slide.position.z=0.054-k*0.084;if(pd.trig)pd.trig.rotation.x=k*0.58;if(pd.ham)pd.ham.rotation.x=-0.45-k*0.55;}};

  const style = document.createElement('style');
  style.textContent = `
    #combatCrosshair { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 0; height: 0; z-index: 30; pointer-events: none; display: none; }
    #chDot { position: absolute; width: 3.5px; height: 3.5px; left: -1.75px; top: -1.75px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 5px rgba(239,68,68,0.85); }
    .ch-line { position: absolute; background: #090a0f; box-shadow: 0 0 2px rgba(255,255,255,0.85); transition: transform 0.07s ease-out; }
    #chTop { width: 1.8px; height: 6px; left: -0.9px; top: -12px; }
    #chBot { width: 1.8px; height: 6px; left: -0.9px; top: 6px; }
    #chLeft { width: 6px; height: 1.8px; left: -12px; top: -0.9px; }
    #chRight { width: 6px; height: 1.8px; left: 6px; top: -0.9px; }
  `;
  document.head.appendChild(style);

  let audioCtx = null;
  function playShotSound(kind) {
    const vol = (window.getMasterVol ? window.getMasterVol(1.0) : 0.08);
    if (vol <= 0.01) return;
    try {
      if (!audioCtx) audioCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new (window.AudioContext || window.webkitAudioContext)());
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      if (kind === 'melee' || kind === 'wooden_stick') {
        const dur = 0.14;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
        const src = audioCtx.createBufferSource(); src.buffer = buf;
        const flt = audioCtx.createBiquadFilter(); flt.type = 'bandpass';
        flt.frequency.setValueAtTime(kind === 'wooden_stick' ? 320 : 430, now);flt.frequency.exponentialRampToValueAtTime(180, now + dur);
        flt.Q.value = 1.4;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(vol * 0.34, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
        src.start(now);
        return;
      }
      const isSg = kind === 'shotgun', isRf = kind === 'rifle', echoBus = audioCtx.createGain(), dly1 = audioCtx.createDelay(1.0), dly2 = audioCtx.createDelay(1.0), fbG = audioCtx.createGain(), airLp = audioCtx.createBiquadFilter(); echoBus.gain.value = isSg ? 0.35 : (isRf ? 0.30 : 0.25); dly1.delayTime.value = 0.13; dly2.delayTime.value = 0.26; fbG.gain.value = 0.26; airLp.type = 'lowpass'; airLp.frequency.value = 740; echoBus.connect(dly1); dly1.connect(airLp); airLp.connect(audioCtx.destination); airLp.connect(dly2); dly2.connect(fbG); fbG.connect(airLp); dly2.connect(audioCtx.destination); const bClap = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.045), audioCtx.sampleRate), dClap = bClap.getChannelData(0); for (let i = 0; i < dClap.length; i++) dClap.set([(Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.007))], i); const sClap = audioCtx.createBufferSource(); sClap.buffer = bClap; const fClap = audioCtx.createBiquadFilter(); fClap.type = 'bandpass'; fClap.frequency.setValueAtTime(isSg ? 1950 : 2850, now); fClap.frequency.exponentialRampToValueAtTime(520, now + 0.04); fClap.Q.value = 0.85; const gClap = audioCtx.createGain(); gClap.gain.setValueAtTime(0.001, now); gClap.gain.linearRampToValueAtTime(vol * (isSg ? 6.5 : 5.5), now + 0.0004); gClap.gain.exponentialRampToValueAtTime(0.001, now + 0.044); sClap.connect(fClap); fClap.connect(gClap); gClap.connect(audioCtx.destination); gClap.connect(echoBus); sClap.start(now); const bodyDur = isSg ? 0.34 : 0.21, bBody = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * bodyDur), audioCtx.sampleRate), dBody = bBody.getChannelData(0); for (let i = 0; i < dBody.length; i++) dBody.set([(Math.random() * 2 - 1) * Math.exp(-i / (bodyDur * audioCtx.sampleRate * 0.22))], i); const sBody = audioCtx.createBufferSource(); sBody.buffer = bBody; const fBody = audioCtx.createBiquadFilter(); fBody.type = 'lowpass'; fBody.frequency.setValueAtTime(isSg ? 1450 : 2100, now); fBody.frequency.exponentialRampToValueAtTime(220, now + bodyDur); const gBody = audioCtx.createGain(); gBody.gain.setValueAtTime(vol * (isSg ? 5.6 : 4.6), now); gBody.gain.exponentialRampToValueAtTime(0.001, now + bodyDur); sBody.connect(fBody); fBody.connect(gBody); gBody.connect(audioCtx.destination); gBody.connect(echoBus); sBody.start(now); const po = audioCtx.createOscillator(), pg = audioCtx.createGain(); po.type = 'sine'; po.frequency.setValueAtTime(isSg ? 132 : 168, now); po.frequency.exponentialRampToValueAtTime(isSg ? 22 : 28, now + (isSg ? 0.042 : 0.028)); pg.gain.setValueAtTime(vol * (isSg ? 6.4 : 4.8), now); pg.gain.exponentialRampToValueAtTime(0.0001, now + (isSg ? 0.045 : 0.030)); po.connect(pg); pg.connect(audioCtx.destination); po.start(now); po.stop(now + 0.15); const ro = audioCtx.createOscillator(), rg = audioCtx.createGain(); ro.type = 'triangle'; ro.frequency.setValueAtTime(isSg ? 2200 : (isRf ? 2950 : 3450), now); ro.frequency.exponentialRampToValueAtTime(isSg ? 740 : 1080, now + 0.055); rg.gain.setValueAtTime(vol * 1.55, now); rg.gain.exponentialRampToValueAtTime(0.001, now + 0.06); ro.connect(rg); rg.connect(audioCtx.destination); rg.connect(echoBus); ro.start(now); ro.stop(now + 0.065); } catch (_) {} }

  function playReloadSound(kind) { const vol = (window.getMasterVol ? window.getMasterVol(1.0) : 0.08); if (vol <= 0.01) return; try { if (!audioCtx) audioCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new (window.AudioContext || window.webkitAudioContext)()); if (audioCtx.state === 'suspended') audioCtx.resume(); const now = audioCtx.currentTime, clicks = kind === 'shotgun' ? new Array(0.16, 0.34, 0.56) : new Array(0.18, 0.44); clicks.forEach((dl, idx) => { const dN = 0.042, bSz = Math.floor(audioCtx.sampleRate * dN), bf = audioCtx.createBuffer(1, bSz, audioCtx.sampleRate), dt = bf.getChannelData(0); for (let i = 0; i < bSz; i++) dt.set([(Math.random() * 2 - 1) * Math.exp(-i / (bSz * 0.18))], i); const ns = audioCtx.createBufferSource(); ns.buffer = bf; const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = idx % 2 === 0 ? 3100 : 3850; bp.Q.value = 3.2; const ng = audioCtx.createGain(); ng.gain.setValueAtTime(vol * 0.72, now + dl); ng.gain.exponentialRampToValueAtTime(0.001, now + dl + dN); ns.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination); ns.start(now + dl); const mt = audioCtx.createOscillator(), mg = audioCtx.createGain(); mt.type = 'triangle'; mt.frequency.setValueAtTime(idx % 2 === 0 ? 1580 : 2150, now + dl); mt.frequency.exponentialRampToValueAtTime(540, now + dl + 0.032); mg.gain.setValueAtTime(vol * 0.42, now + dl); mg.gain.exponentialRampToValueAtTime(0.001, now + dl + 0.035); mt.connect(mg); mg.connect(audioCtx.destination); mt.start(now + dl); mt.stop(now + dl + 0.038); }); } catch (_) {} }

  window.initCombatSystem = function(scene, player, camera, renderer) {
    document.body.insertAdjacentHTML('beforeend', `<div id="combatCrosshair"><div id="chDot"></div><div id="chTop" class="ch-line"></div><div id="chBot" class="ch-line"></div><div id="chLeft" class="ch-line"></div><div id="chRight" class="ch-line"></div><div id="chHit" style="position:absolute;inset:-9px;border:2px solid #ef4444;border-radius:50%;opacity:0;transform:scale(0.6);transition:opacity 0.08s,transform 0.12s;pointer-events:none;"></div></div>`); window.__triggerHitMarker=function(){const h=document.getElementById("chHit");if(!h)return;h.style.opacity="0.95";h.style.transform="scale(1.15)";clearTimeout(h._t);h._t=setTimeout(()=>{h.style.opacity="0";h.style.transform="scale(0.6)";},130);};
    const crossEl = document.getElementById('combatCrosshair');
    const damageables = window.__DAMAGEABLE_TARGETS = window.__DAMAGEABLE_TARGETS || [];
    window.registerDamageable = function(target) { damageables.push(target); return target; };

        const bloodDrops = [];
    const bloodPuddles = [];
    const BLOOD_AIR_GEO = new THREE.SphereGeometry(0.022, 5, 5);
    const BLOOD_DROP_GEO = new THREE.CircleGeometry(0.055, 8);
    BLOOD_DROP_GEO.rotateX(-Math.PI / 2);
    const bloodAirMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

    window.playNpcHitSound = function(hitPos) { if (hitPos && player && player.root && Math.hypot(player.root.position.x - hitPos.x, player.root.position.z - hitPos.z) > 22) return; const tNow = performance.now(); if (window.__LAST_HIT_SFX && tNow - window.__LAST_HIT_SFX < 85) return; window.__LAST_HIT_SFX = tNow;
      const vol = (window.getMasterVol ? window.getMasterVol(1.0) : 0.08);
      if (vol <= 0.01) return;
      try {
        if (!audioCtx) audioCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new (window.AudioContext || window.webkitAudioContext)());
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const dur = 0.09;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25));
        const src = audioCtx.createBufferSource(); src.buffer = buf;
        const flt = audioCtx.createBiquadFilter(); flt.type = 'lowpass';
        flt.frequency.setValueAtTime(680, now);
        flt.frequency.exponentialRampToValueAtTime(140, now + dur);
        const gn = audioCtx.createGain();
        gn.gain.setValueAtTime(vol * 0.24, now);
        gn.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(gn); gn.connect(audioCtx.destination);
        src.start(now);
      } catch (_) {}
    };

    window.spawnBloodSplatter = function(pos, count = 9) {
      if (!pos) return;
      window.playNpcHitSound(pos);
      const total = Math.max(14, Math.round(count * 2.2)); for (let i = 0; i < total; i++) {
        const m = new THREE.Mesh(BLOOD_AIR_GEO, bloodAirMat);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.25, pos.y + (Math.random() - 0.3) * 0.35, pos.z + (Math.random() - 0.5) * 0.25);
        const sc = 0.45 + Math.random() * 0.65;
        m.scale.setScalar(sc);
        scene.add(m);
        const a = Math.random() * Math.PI * 2, spd = 1.8 + Math.random() * 4.2;
        bloodDrops.push({ mesh: m, vx: Math.cos(a) * spd, vy: 1.5 + Math.random() * 2.8, vz: Math.sin(a) * spd, life: 1.2 });
      }
    };

    function spawnGroundBloodDrop(x, z) {
      const gy = (window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0) + 0.048;
      if(!window.__BLOOD_PUD_MAT)window.__BLOOD_PUD_MAT=new THREE.MeshBasicMaterial({color:0x881313,transparent:true,opacity:0.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});const pMat=window.__BLOOD_PUD_MAT.clone();
      const puddle = new THREE.Mesh(BLOOD_DROP_GEO, pMat);
      puddle.position.set(x, gy, z);
      const rSc = 0.65 + Math.random() * 1.15;
      puddle.scale.set(rSc, 1, rSc * (0.75 + Math.random() * 0.5));
      scene.add(puddle);
      bloodPuddles.push({ mesh: puddle, mat: pMat, age: 0, maxAge: 6.5 });
    }
    const bullets = [], impacts = [];
        const stickTrails = [];
    const STICK_TRAIL_GEO = new THREE.RingGeometry(0.55, 1.45, 18, 1, -Math.PI * 0.35, Math.PI * 0.70);
    STICK_TRAIL_GEO.rotateX(-Math.PI * 0.5);
    function spawnStickSwingTrail(pos, yaw, comboIdx) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(STICK_TRAIL_GEO, mat);
      arc.position.set(pos.x, pos.y + 1.15, pos.z);
      arc.rotation.y = yaw - Math.PI * 0.5;
      arc.rotation.z = comboIdx === 0 ? 0.38 : -0.38;
      scene.add(arc);
      stickTrails.push({ mesh: arc, mat, life: 0.18 });
    }
    let fireTimer = 0, mouseDown = false, spreadBloom = 0, punchAnim = 0, hipFireHold = 0, stickSwingTimer = 0, stickCombo = 0;
    let reloadTimer = 0, reloadDuration = 0, reloadWeaponId = null;
    const magAmmoMap = { pistol: 12, rifle: 30, shotgun: 6 }; window.__MAG_AMMO = magAmmoMap;
    const magPropMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.11, 0.048),
      new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.4, metalness: 0.75 })
    );
    magPropMesh.visible = false;
    scene.add(magPropMesh);

    function startReload() {
      const st = window.GAME_STATE;
      if (!st || reloadTimer > 0) return;
      const w = (st.activeSlot >= 0) ? st.weaponSlots[st.activeSlot] : null;
      if (!w || !WEAPON_SPECS[w.id] || !WEAPON_SPECS[w.id].mag) return;
      const maxMag = WEAPON_SPECS[w.id].mag;
      const reserve = (st.ammo && st.ammo[w.id]) ? st.ammo[w.id] : 0;
      if (reserve <= 0) {
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('Нет патронов в запасе!');
        return;
      }
      if ((magAmmoMap[w.id] || 0) >= maxMag) {
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('Магазин полон');
        return;
      }
      reloadWeaponId = w.id;
      reloadDuration = WEAPON_SPECS[w.id].reloadTime;
      reloadTimer = reloadDuration;
      playReloadSound(w.id);
      if (window.GAME_UI_API) {
        const label = w.id === 'shotgun' ? 'Перезарядка дробовика...' : (w.id === 'rifle' ? 'Передёргивание затвора...' : 'Смена обоймы пистолета...');
        window.GAME_UI_API.showToast(label);
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyR' && !window.__GAME_PAUSED && !window.__UI_MODAL_OPEN) {
        startReload();
      }
    });
    const raycaster = new THREE.Raycaster();
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffe066 }), FLASH_MATS = new Array(new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.20, depthWrite: false }), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96, depthWrite: false }), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.90, depthWrite: false })); const SPARK_GEO = new THREE.SphereGeometry(0.032, 6, 6), FLASH_GEO = (()=>{ const pts = new Array(new THREE.Vector2(0.001, 0), new THREE.Vector2(0.052, 0.03), new THREE.Vector2(0.064, 0.08), new THREE.Vector2(0.044, 0.16), new THREE.Vector2(0.018, 0.25), new THREE.Vector2(0.001, 0.34)); const g = new THREE.LatheGeometry(pts, 14); g.rotateX(Math.PI * 0.5); return g; })(), PUFF_GEO = new THREE.SphereGeometry(0.016, 5, 5);
    const impactMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 });

    function spawnFlyingBullet(startPos, targetPos, dmg, hitObj) {
      const dir = targetPos.clone().sub(startPos);
      const totalDist = dir.length();
      if (totalDist < 0.1) return;
      dir.normalize();
      if(!window.__BULLET_GEO){ window.__BULLET_GEO = new THREE.CylinderGeometry(0.022, 0.012, 0.75, 6); window.__BULLET_GEO.rotateX(Math.PI / 2); } const mesh = new THREE.Mesh(window.__BULLET_GEO, bulletMat);
      mesh.position.copy(startPos); mesh.lookAt(targetPos); scene.add(mesh);
      bullets.push({ mesh, dir, speed: 120.0, traveled: 0, maxDist: totalDist, dmg, hitObj, hitPoint: targetPos.clone() });
    }

    function spawnImpact(pos) {
      const spark = new THREE.Mesh(SPARK_GEO, impactMat);
      spark.position.copy(pos); scene.add(spark);
      impacts.push({ mesh: spark, life: 0.16 });
    }

    function spawnMuzzleFlash(pos, weaponId, preAim) { const aimPt = preAim || getAimWorldPoint(0).point, fwd = aimPt.clone().sub(pos).normalize(), scK = weaponId === 'shotgun' ? 1.40 : (weaponId === 'rifle' ? 1.12 : 0.95); new Array({c:0x0ea5e9,o:0.20,d:0.01,r:1.12,l:1.28},{c:0xfef08a,o:0.98,d:0.018,r:1.08,l:1.42},{c:0xef4444,o:0.90,d:0.02,r:0.54,l:0.78}).forEach((cfg, idx) => { const m = new THREE.Mesh(FLASH_GEO, FLASH_MATS.at(idx)); m.position.copy(pos).addScaledVector(fwd, cfg.d * scK); m.lookAt(aimPt); m.scale.set(cfg.r * scK, cfg.r * scK, cfg.l * scK); scene.add(m); impacts.push({ mesh: m, life: 0.055 + idx * 0.008, vy: 0, driftX: 0, isFlash: true }); }); }

    function getAimWorldPoint(spreadAmount) {
      const targets = damageables.filter(d => d.alive && d.mesh).map(d => d.mesh);
      if (window.FIXED_ISLAND) targets.push(window.FIXED_ISLAND);
      raycaster.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * spreadAmount, (Math.random() - 0.5) * spreadAmount), camera);
      raycaster.far = 120;
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) return { point: hits[0].point, object: hits[0].object };
      return { point: raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 95), object: null };
    }
    function performAttack() { if (window.__FLY_MODE || window.__BLOCK_ATTACK || (player && player.__ON_BONE_BIKE)) return;
      const st = window.GAME_STATE;
      if (!st || fireTimer > 0 || reloadTimer > 0) return;
      const activeWeapon = (st.activeSlot >= 0) ? st.weaponSlots[st.activeSlot] : null; const weaponId = activeWeapon ? activeWeapon.id : "melee";
      if (window.MELEE_WEAPONS_CFG && window.MELEE_WEAPONS_CFG[weaponId] && window.performMeleeWeaponAttack) { window.performMeleeWeaponAttack(activeWeapon); return; }
      const baseSpec = WEAPON_SPECS[weaponId] || WEAPON_SPECS.melee; if (baseSpec.mag > 0 && !window.__IS_AIMING) return;
      const upgLvl = (activeWeapon && activeWeapon.upgrade) ? activeWeapon.upgrade : 0;
      const spec = upgLvl > 0 ? Object.assign({}, baseSpec, { dmg: Math.round(baseSpec.dmg * (1 + upgLvl * 0.12)) }) : baseSpec;

      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const pFwd = new THREE.Vector3(Math.sin(player.root.rotation.y), 0, Math.cos(player.root.rotation.y));
      const camFlat = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
      // Строгий запрет стрельбы и звука выстрела, если герой стоит или бежит лицом на камеру (не в направлении взгляда камеры) и не зажат ПКМ
      if (spec.mag > 0 && !window.__IS_AIMING) return;

      if (spec.mag > 0) {
        if ((magAmmoMap[weaponId] || 0) <= 0) { startReload(); return; }
        magAmmoMap[weaponId]--; if (window.GAME_UI_API) window.GAME_UI_API.refreshHotbar();
      }

      fireTimer = spec.cooldown;
      spreadBloom = Math.min(6, spreadBloom + (weaponId === 'shotgun' ? 3.2 : 2.2)); window.__RECOIL_KICK = (weaponId === 'shotgun' ? 0.085 : 0.045);
      playShotSound(weaponId);
      player.root.rotation.y = Math.atan2(camDir.x, camDir.z); player.root.updateMatrixWorld(true);
      if (window.syncWeaponHandSide) window.syncWeaponHandSide();

      if (weaponId === 'melee' || weaponId === 'wooden_stick') {
        punchAnim = 0.24;
        const hitOrigin = player.root.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        for (const dObj of damageables) {
          if (dObj.alive && hitOrigin.distanceTo(dObj.position) <= spec.range && typeof dObj.onDamage === 'function') {
            dObj.onDamage(spec.dmg, dObj.position); if (dObj.isNpc && !dObj.noBlood && window.spawnBloodSplatter) window.spawnBloodSplatter(dObj.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 10);
            spawnImpact(dObj.position.clone().add(new THREE.Vector3(0, 1.0, 0)));
          }
        }
        return;
      }

      hipFireHold = 0.42;
      const pitchAngle = Math.asin(Math.max(-0.85, Math.min(0.85, camDir.y)));
      const activeArm = ((window.__SHOULDER_SIDE || 1) > 0) ? player.armLPivot : player.armRPivot;
      activeArm.rotation.x = -Math.PI / 2 - pitchAngle;
      player.root.updateMatrixWorld(true);

      const centerAim = getAimWorldPoint(0).point;
      if (window.PLAYER_WEAPON_HOLDER) {
        window.PLAYER_WEAPON_HOLDER.lookAt(centerAim);
        player.root.updateMatrixWorld(true);
      }

      if (weaponId === "pistol") { if (window.__PISTOL_PARTS) window.__PISTOL_PARTS.slT = 0.12; if (window.spawnPistolShell && window.PLAYER_WEAPON_HOLDER) { const ej = window.PLAYER_WEAPON_HOLDER.localToWorld(new THREE.Vector3(0.03, 0.05, 0.06)); window.spawnPistolShell(scene, ej, player.root.rotation.y); } } const tipDist = weaponId === 'pistol' ? 0.26 : (weaponId === 'rifle' ? 0.56 : 0.62);
      const barrelLiftY = weaponId === 'pistol' ? 0.028 : 0.036;
      const muzzlePos = window.PLAYER_WEAPON_HOLDER
        ? window.PLAYER_WEAPON_HOLDER.localToWorld(new THREE.Vector3(0, barrelLiftY, tipDist))
        : player.armRPivot.localToWorld(new THREE.Vector3(0, -0.52, 0.35));

      spawnMuzzleFlash(muzzlePos, weaponId, centerAim); if (weaponId === "pistol") { if (window.__PISTOL_PARTS) window.__PISTOL_PARTS.slT = 0.12; if (window.spawnPistolShell && window.PLAYER_WEAPON_HOLDER) { const ej = window.PLAYER_WEAPON_HOLDER.localToWorld(new THREE.Vector3(0.03, 0.05, 0.06)); window.spawnPistolShell(scene, ej, player.root.rotation.y); } }

      for (let s = 0; s < 2; s++) {
        const puff = new THREE.Mesh(
          PUFF_GEO,
          (window.__SMOKE_PUFF_MAT||(window.__SMOKE_PUFF_MAT=new THREE.MeshBasicMaterial({color:0xdbe2ea,transparent:true,opacity:0.18,depthWrite:false})))
        );
        puff.position.copy(muzzlePos).add(new THREE.Vector3((Math.random() - 0.5) * 0.015, s * 0.032, (Math.random() - 0.5) * 0.015));
        scene.add(puff);
        impacts.push({ mesh: puff, life: 0.55 + s * 0.08, vy: 0.40 + s * 0.05, driftX: (Math.random() - 0.5) * 0.07, isSmoke: true });
      }

      const finalSpread = window.__IS_AIMING ? spec.spread : (spec.spread * 3.2 + 0.035);
      for (let p = 0; p < spec.pellets; p++) {
        const aimHit = getAimWorldPoint(finalSpread);
        spawnFlyingBullet(muzzlePos, aimHit.point, Math.round(spec.dmg / spec.pellets), aimHit.object);
      }
      activeArm.rotation.x -= (weaponId === 'shotgun' ? 0.06 : 0.045);
    }

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0 && !window.__GAME_PAUSED && !window.__UI_MODAL_OPEN && (document.pointerLockElement===renderer.domElement||window.__IS_MOBILE_VIEW)) {
        mouseDown = true; performAttack();
      }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });

    return function updateCombat(dt) {
      if (fireTimer > 0) fireTimer = Math.max(0, fireTimer - dt);
      if (hipFireHold > 0) hipFireHold = Math.max(0, hipFireHold - dt * 2.8);
      spreadBloom = Math.max(0, spreadBloom - 24 * dt);

      const st = window.GAME_STATE;
      const activeSlotObj = (st && st.activeSlot >= 0) ? st.weaponSlots[st.activeSlot] : null;
      const isMeleeWeapon = !!activeSlotObj && (activeSlotObj.id === 'viking_sword' || activeSlotObj.id === 'wooden_stick' || activeSlotObj.id === 'rusty_shovel' || activeSlotObj.id === 'super_shovel');
      const hasGun = !!activeSlotObj && !isMeleeWeapon;
      const isAiming = !!window.__IS_AIMING && hasGun;
      const showCross = isAiming && !window.__GAME_PAUSED && !window.__UI_MODAL_OPEN && ((document.pointerLockElement===renderer.domElement||window.__IS_MOBILE_VIEW));
      crossEl.style.display = showCross ? 'block' : 'none';

      if (showCross) {
        document.getElementById('chTop').style.transform = `translateY(${-spreadBloom}px)`;
        document.getElementById('chBot').style.transform = `translateY(${spreadBloom}px)`;
        document.getElementById('chLeft').style.transform = `translateX(${-spreadBloom}px)`;
        document.getElementById('chRight').style.transform = `translateX(${spreadBloom}px)`;
      }
      if (mouseDown && hasGun && !window.__GAME_PAUSED && !window.__UI_MODAL_OPEN) {
        const w = st.weaponSlots[st.activeSlot];
        if (WEAPON_SPECS[w.id] && WEAPON_SPECS[w.id].auto && fireTimer <= 0) performAttack();
      }

      // Обработка таймера перезарядки на R и пополнение магазина по завершении
      if (reloadTimer > 0) {
        reloadTimer = Math.max(0, reloadTimer - dt);
        if (reloadTimer === 0 && reloadWeaponId && WEAPON_SPECS[reloadWeaponId]) {
          const maxM = WEAPON_SPECS[reloadWeaponId].mag;
          const curM = magAmmoMap[reloadWeaponId] || 0;
          const need = maxM - curM;
          const avail = (st.ammo && st.ammo[reloadWeaponId]) ? st.ammo[reloadWeaponId] : 0;
          const take = Math.min(need, avail);
          magAmmoMap[reloadWeaponId] = curM + take;
          if (st.ammo) st.ammo[reloadWeaponId] = avail - take;
          if (window.GAME_UI_API) window.GAME_UI_API.refreshHotbar();
          magPropMesh.visible = false;
          if (window.GAME_UI_API) window.GAME_UI_API.showToast(`Боезапас: ${magAmmoMap[reloadWeaponId]}/${WEAPON_SPECS[reloadWeaponId].mag}`);
          reloadWeaponId = null;
        }
      }

            const wasSwinging = !!window.__MELEE_SWING_BUSY; window.__MELEE_SWING_BUSY = !!window.__SWORD_SWING_BUSY;
      if (hasGun) {
        const wObj = st.weaponSlots[st.activeSlot];
        const wId = wObj ? wObj.id : 'pistol';
        const isHeavy = (wId === 'rifle' || wId === 'shotgun');
        const side = (window.__SHOULDER_SIDE || 1) > 0 ? 1 : -1;
        const gunArm = side > 0 ? player.armLPivot : player.armRPivot;
        const gunForearm = side > 0 ? player.forearmLPivot : player.forearmRPivot;
        const freeArm = side > 0 ? player.armRPivot : player.armLPivot;
        const freeForearm = side > 0 ? player.forearmRPivot : player.forearmLPivot;

        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        const pitchAngle = Math.asin(Math.max(-0.85, Math.min(0.85, camDir.y)));
        const armLerp = Math.min(1, 15 * dt);

        if (reloadTimer > 0 && reloadDuration > 0) {
          // Прогресс перезарядки t: 0 -> 1
          const p = 1.0 - (reloadTimer / reloadDuration);
          const pulse = Math.sin(p * Math.PI);

          const fastLerp = Math.min(1, 22 * dt);
          if (wId === 'shotgun') {
            // Дробовик: ствол вверх, свободная рука активно хватает сверху за ствольную коробку и делает два мощных рывка кверху!
            const yank = Math.sin(Math.min(1, Math.max(0, (p - 0.12) / 0.76)) * Math.PI * 2);
            gunArm.rotation.x += (-1.25 - yank * 0.12 - gunArm.rotation.x) * fastLerp;
            gunArm.rotation.y += (-0.36 * side - gunArm.rotation.y) * fastLerp;
            if (gunForearm) gunForearm.rotation.x += (-0.65 - gunForearm.rotation.x) * fastLerp;

            freeArm.rotation.x += (-1.92 - yank * 0.55 - freeArm.rotation.x) * fastLerp;
            freeArm.rotation.y += (0.68 * side - freeArm.rotation.y) * fastLerp;
            if (freeForearm) freeForearm.rotation.x += (-1.15 - yank * 0.65 - freeForearm.rotation.x) * fastLerp;
            magPropMesh.visible = false;
          } else if (wId === 'rifle') {
            // Автомат: приклад у плеча, свободная рука активно тянется к затвору, резко отводит его назад и отпускает!
            const boltPull = Math.sin(Math.min(1, Math.max(0, (p - 0.15) / 0.7)) * Math.PI);
            gunArm.rotation.x += (-1.22 + boltPull * 0.14 - gunArm.rotation.x) * fastLerp;
            gunArm.rotation.y += (-0.34 * side - gunArm.rotation.y) * fastLerp;
            if (gunForearm) gunForearm.rotation.x += (-0.52 - gunForearm.rotation.x) * fastLerp;

            freeArm.rotation.x += (-1.52 + boltPull * 0.68 - freeArm.rotation.x) * fastLerp;
            freeArm.rotation.y += (0.64 * side - freeArm.rotation.y) * fastLerp;
            if (freeForearm) freeForearm.rotation.x += (-1.35 - boltPull * 0.52 - freeForearm.rotation.x) * fastLerp;
            magPropMesh.visible = false;
          } else {
            // Пистолет: основная рука прижимает пистолет к груди, свободная рука активно тянется к поясу за обоймой и снизу вбивает её в пистолет!
            gunArm.rotation.x += (-0.95 - gunArm.rotation.x) * fastLerp;
            gunArm.rotation.y += (-0.68 * side - gunArm.rotation.y) * fastLerp;
            if (gunForearm) gunForearm.rotation.x += (-1.32 - gunForearm.rotation.x) * fastLerp;

            if (p < 0.44) {
              // Широкий размах свободной рукой к поясу за обоймой
              freeArm.rotation.x += (0.58 - freeArm.rotation.x) * fastLerp;
              freeArm.rotation.y += (0.34 * side - freeArm.rotation.y) * fastLerp;
              if (freeForearm) freeForearm.rotation.x += (-1.10 - freeForearm.rotation.x) * fastLerp;
            } else {
              // Активный подъём обоймы снизу в рукоятку пистолета у груди
              const slam = Math.sin(Math.min(1, (p - 0.44) / 0.56) * Math.PI);
              freeArm.rotation.x += (-1.18 - slam * 0.25 - freeArm.rotation.x) * fastLerp;
              freeArm.rotation.y += (0.66 * side - freeArm.rotation.y) * fastLerp;
              if (freeForearm) freeForearm.rotation.x += (-1.48 - slam * 0.22 - freeForearm.rotation.x) * fastLerp;
            }
            if (freeForearm) {
              magPropMesh.visible = pulse > 0.12;
              const handPos = freeForearm.localToWorld(new THREE.Vector3(0, -0.24, 0.02));
              magPropMesh.position.copy(handPos);
              magPropMesh.rotation.copy(player.root.rotation);
            }
          }
        } else {
          magPropMesh.visible = false;
          if (isAiming || hipFireHold > 0) {
            // Точное наведение оси ствола в центр перекрестия: сумма углов плеча и локтя = -Math.PI/2 - pitchAngle
            const aimPoint = getAimWorldPoint(0).point;
            const shoulderWorld = new THREE.Vector3();
            gunArm.getWorldPosition(shoulderWorld);
            const toTarget = aimPoint.clone().sub(shoulderWorld).normalize();
            const exactPitch = Math.asin(Math.max(-0.85, Math.min(0.85, toTarget.y)));
            const targetYawWorld = Math.atan2(toTarget.x, toTarget.z);
            let yawOffset = targetYawWorld - player.root.rotation.y;
            while (yawOffset > Math.PI) yawOffset -= Math.PI * 2;
            while (yawOffset < -Math.PI) yawOffset += Math.PI * 2;

            if (isHeavy) {
              const elbowBend = -0.34;
              if (window.__RECOIL_KICK > 0) window.__RECOIL_KICK = Math.max(0, window.__RECOIL_KICK - 0.38 * dt); const vib = window.__RECOIL_KICK ? Math.sin(performance.now() * 0.065) * window.__RECOIL_KICK * 0.45 - window.__RECOIL_KICK : 0; const armPitch = -Math.PI / 2 - exactPitch - elbowBend + vib;
              gunArm.rotation.x += (armPitch - gunArm.rotation.x) * armLerp;
              gunArm.rotation.y += ((yawOffset - 0.10 * side) - gunArm.rotation.y) * armLerp;
              if (gunForearm) gunForearm.rotation.x += (elbowBend - gunForearm.rotation.x) * armLerp;

              // Вторая рука поддерживает цевьё автомата/дробовика снизу
              freeArm.rotation.x += ((-Math.PI / 2 - exactPitch + 0.18) - freeArm.rotation.x) * armLerp;
              freeArm.rotation.y += ((yawOffset + 0.48 * side) - freeArm.rotation.y) * armLerp;
              if (freeForearm) freeForearm.rotation.x += (-0.62 - freeForearm.rotation.x) * armLerp;
            } else {
              const elbowBend = -0.05;
              if (window.__RECOIL_KICK > 0) window.__RECOIL_KICK = Math.max(0, window.__RECOIL_KICK - 0.38 * dt); const vib = window.__RECOIL_KICK ? Math.sin(performance.now() * 0.065) * window.__RECOIL_KICK * 0.45 - window.__RECOIL_KICK : 0; const armPitch = -Math.PI / 2 - exactPitch - elbowBend + vib;
              gunArm.rotation.x += (armPitch - gunArm.rotation.x) * armLerp;
              gunArm.rotation.y += ((yawOffset - 0.08 * side) - gunArm.rotation.y) * armLerp;
              if (gunForearm) gunForearm.rotation.x += (elbowBend - gunForearm.rotation.x) * armLerp;

              if (!window.__THROWING_GRENADE) { freeArm.rotation.y *= 0.85; }
              if (!window.__THROWING_GRENADE && freeForearm) freeForearm.rotation.x *= 0.85;
            }
            window.__GUN_BUSY = true;
            window.__IS_FIRING_SLOW = (hipFireHold > 0.05) || mouseDown;

            // Доворачиваем сам ствол оружия строго на 3D-точку центра перекрестия!
            if (window.PLAYER_WEAPON_HOLDER) {
              player.root.updateMatrixWorld(true);
              window.PLAYER_WEAPON_HOLDER.lookAt(aimPoint);
            }
          } else {
            window.__GUN_BUSY = false;
            window.__IS_FIRING_SLOW = false;
            if (window.PLAYER_WEAPON_HOLDER) {
              window.PLAYER_WEAPON_HOLDER.rotation.set(1.18, 0, 0);
            }
            // Сразу после стрельбы/ПКМ плавно опускаем руку с оружием в спокойное положение вдоль бедра
            gunArm.rotation.x += (-0.06 - gunArm.rotation.x) * Math.min(1, 12 * dt);
            gunArm.rotation.y += (0 - gunArm.rotation.y) * Math.min(1, 12 * dt);
            if (gunForearm) gunForearm.rotation.x += (-0.12 - gunForearm.rotation.x) * Math.min(1, 12 * dt);

            if (!window.__THROWING_GRENADE) { freeArm.rotation.y *= 0.85; }
            if (!window.__THROWING_GRENADE && freeForearm) freeForearm.rotation.x *= 0.85;
          }
        }
      } else if (!window.__MELEE_SWING_BUSY && !window.__IS_SMOKING) {
        magPropMesh.visible = false;
        player.armRPivot.rotation.y = 0;
        player.armLPivot.rotation.y = 0;
        if (player.forearmRPivot) player.forearmRPivot.rotation.x *= 0.85;
        if (player.forearmLPivot) player.forearmLPivot.rotation.x *= 0.85;
      }
      if (punchAnim > 0) { punchAnim = Math.max(0, punchAnim - dt); player.armRPivot.rotation.x = -Math.sin((punchAnim / 0.24) * Math.PI) * 1.45; }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i], step = b.speed * dt;
        b.mesh.position.addScaledVector(b.dir, step); b.traveled += step;
        if (b.traveled >= b.maxDist) {
          spawnImpact(b.hitPoint);
          if (b.hitObj) {
            for (const dObj of damageables) {
              if (!dObj.alive || !dObj.mesh) continue;
              let cur = b.hitObj, matched = false;
              while (cur) { if (cur === dObj.mesh) { matched = true; break; } cur = cur.parent; }
              if (matched && typeof dObj.onDamage === 'function') { dObj.onDamage(b.dmg, b.hitPoint); if (dObj.isNpc && !dObj.noBlood) { if (window.__triggerHitMarker) window.__triggerHitMarker(); if (window.spawnBloodSplatter) window.spawnBloodSplatter(b.hitPoint, 4); } break; }
            }
          }
          scene.remove(b.mesh); bullets.splice(i, 1);
        }
      }
            for (let i = bloodDrops.length - 1; i >= 0; i--) {
        const bd = bloodDrops[i]; bd.life -= dt;
        bd.vy -= 16.0 * dt;
        bd.mesh.position.x += bd.vx * dt; bd.mesh.position.y += bd.vy * dt; bd.mesh.position.z += bd.vz * dt;
        const gy = (window.getTerrainHeight ? window.getTerrainHeight(bd.mesh.position.x, bd.mesh.position.z) : 0) + 0.02;
        if (bd.mesh.position.y <= gy || bd.life <= 0) {
          if (bd.mesh.position.y <= gy) spawnGroundBloodDrop(bd.mesh.position.x, bd.mesh.position.z);
          scene.remove(bd.mesh);
          bloodDrops.splice(i, 1);
        }
      }
      for (let i = bloodPuddles.length - 1; i >= 0; i--) {
        const bp = bloodPuddles[i]; bp.age += dt;
        if (bp.age > bp.maxAge * 0.65) {
          bp.mat.opacity = Math.max(0, 0.86 * (1.0 - (bp.age - bp.maxAge * 0.65) / (bp.maxAge * 0.35)));
        }
        if (bp.age >= bp.maxAge) {
          scene.remove(bp.mesh); bp.mat.dispose(); bloodPuddles.splice(i, 1);
        }
      }
      for (let i = impacts.length - 1; i >= 0; i--) {
        const item = impacts[i]; item.life -= dt;
        if (item.isSmoke) { item.mesh.position.y += item.vy * dt; item.mesh.position.x += item.driftX * dt; item.mesh.scale.addScalar(dt * 0.85); item.mesh.material.opacity = Math.max(0, item.life * 0.34); }
        if (item.isFlash) { item.mesh.scale.multiplyScalar(0.94); item.mesh.scale.z *= 1.12; } if (item.life <= 0) { scene.remove(item.mesh); impacts.splice(i, 1); }
      }
    };
  };
})();
