// =============================================================================
// [LAYER 08B: EXPLOSIVE RED BARRELS & DESTRUCTIBLE LOOT CRATES]
// =============================================================================
(function() {
  window.initVillageBarrelsAndCrates = function(scene, player) {
    const shards = [];
    const SHARD_GEO = new THREE.BoxGeometry(0.28, 0.08, 0.14);

    const MAT = {
      crateWood:  new THREE.MeshStandardMaterial({ color: 0x85532a, roughness: 0.82 }),
      crateTrim:  new THREE.MeshStandardMaterial({ color: 0x4a2c14, roughness: 0.88 }),
      barrelRed:  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.55 }),
      barrelBand: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.35 }),
      barrelDark: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65, metalness: 0.70 }),
      charred:    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 })
    };

    const GEO = {
      crateBox:   new THREE.BoxGeometry(0.95, 0.95, 0.95),
      crateBeamH: new THREE.BoxGeometry(1.01, 0.12, 1.01),
      crateBeamV: new THREE.BoxGeometry(0.12, 0.98, 1.01),
      barrelBody: new THREE.CylinderGeometry(0.38, 0.38, 1.12, 14),
      barrelRib:  new THREE.TorusGeometry(0.385, 0.022, 6, 16),
      barrelCap:  new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8)
    };
    GEO.barrelRib.rotateX(Math.PI / 2);

    function spawnShards(pos, colorHex, count = 10) {
      const grp = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
      const list = [];
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(SHARD_GEO, sMat);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.7, pos.y + 0.35 + Math.random() * 0.6, pos.z + (Math.random() - 0.5) * 0.7);
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        grp.add(m);
        const a = Math.random() * Math.PI * 2, spd = 2.8 + Math.random() * 5.2;
        list.push({ mesh: m, vx: Math.cos(a) * spd, vy: 3.2 + Math.random() * 4.5, vz: Math.sin(a) * spd, rx: (Math.random() - 0.5) * 11 });
      }
      scene.add(grp);
      shards.push({ grp, list, age: 0 });
      if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(grp, { duration: 4.5, blinkStart: 2.6 });
    }

    let bAudioCtx = null; function playBarrelBoom(dist) { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!bAudioCtx) bAudioCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC()); if (bAudioCtx.state === 'suspended') bAudioCtx.resume(); const ctx = bAudioCtx;
        const now = ctx.currentTime;
        const vol = Math.max(0.05, 1.0 - dist / 65.0) * (window.getMasterVol ? window.getMasterVol(1.0) : 0.08);
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.65), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.24));
        const src = ctx.createBufferSource(); src.buffer = buf;
        const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(420, now); flt.frequency.exponentialRampToValueAtTime(55, now + 0.6);
        const gn = ctx.createGain(); gn.gain.setValueAtTime(vol * 1.1, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        src.connect(flt); flt.connect(gn); gn.connect(ctx.destination); src.start(now);
      } catch (_) {}
    }

    function makeBarrelDangerTex() {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#c81e1e'; ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 65; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(60,10,10,0.22)' : 'rgba(255,180,160,0.12)'; ctx.fillRect((i * 47) % 256, (i * 83) % 256, 14 + (i % 5) * 6, 3 + (i % 3) * 2); }
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 96, 256, 64);
      ctx.fillStyle = '#18181b';
      for (let x = -32; x < 288; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x + 12, 96); ctx.lineTo(x + 2, 110); ctx.lineTo(x - 10, 110); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x, 146); ctx.lineTo(x + 12, 146); ctx.lineTo(x + 2, 160); ctx.lineTo(x - 10, 160); ctx.fill();
      }
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.moveTo(128, 113); ctx.quadraticCurveTo(140, 126, 134, 141); ctx.quadraticCurveTo(128, 134, 122, 141); ctx.quadraticCurveTo(116, 126, 128, 113); ctx.fill();
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; return tex;
    }
    const barrelBodyMat = new THREE.MeshStandardMaterial({ map: makeBarrelDangerTex(), roughness: 0.38, metalness: 0.58 });
    function makeRealisticFlameTex() {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(64, 146, 6, 64, 112, 72);
      g.addColorStop(0.0, 'rgba(255, 255, 240, 1.0)');
      g.addColorStop(0.28, 'rgba(255, 215, 70, 0.92)');
      g.addColorStop(0.62, 'rgba(255, 105, 15, 0.62)');
      g.addColorStop(0.88, 'rgba(210, 35, 10, 0.22)');
      g.addColorStop(1.0, 'rgba(180, 20, 0, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(64, 12);
      ctx.bezierCurveTo(106, 68, 114, 134, 64, 182);
      ctx.bezierCurveTo(14, 134, 22, 68, 64, 12);
      ctx.fill();
      return new THREE.CanvasTexture(cv);
    }
    const flameTex = makeRealisticFlameTex();
    const fireZones = [], SMOKE_PUFF_GEO = new THREE.SphereGeometry(0.14, 7, 6);
    const oilSpillMat = new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.14, metalness: 0.68, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 });
    let playerBurnTimer = 0, playerBurnTick = 0, playerSmokeCd = 0;

    function spawnGroundFireZone(pos) {
      const grp = new THREE.Group();
      grp.position.set(pos.x, (window.getTerrainHeight ? window.getTerrainHeight(pos.x, pos.z) : pos.y) + 0.03, pos.z);
      const oilGrp = new THREE.Group();
      const puddleOffsets = [[0, 0, 1.15], [0.68, 0.35, 0.64], [-0.62, 0.42, 0.58], [0.35, -0.66, 0.62], [-0.48, -0.52, 0.54]];
      for (const [ox, oz, rad] of puddleOffsets) {
        const drop = new THREE.Mesh(new THREE.CircleGeometry(rad, 16), oilSpillMat);
        drop.rotation.x = -Math.PI / 2;
        drop.position.set(ox, 0.004, oz);
        oilGrp.add(drop);
      }
      grp.add(oilGrp);
      const flames = [];
      for (let i = 0; i < 9; i++) {
        const fm = new THREE.SpriteMaterial({ map: flameTex, color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
        const sp = new THREE.Sprite(fm);
        const a = (i / 9) * Math.PI * 2 + (i % 3) * 0.25, r = (i === 0 ? 0.05 : 0.22 + (i % 4) * 0.28);
        const w = 0.36 + (i % 3) * 0.14, h = 0.55 + (i % 3) * 0.22;
        sp.position.set(Math.cos(a) * r, h * 0.42, Math.sin(a) * r);
        sp.scale.set(w, h, 1);
        grp.add(sp);
        flames.push({ mesh: sp, mat: fm, phase: i * 1.35, baseW: w, baseH: h, baseX: sp.position.x, baseZ: sp.position.z });
      }
      scene.add(grp);
      fireZones.push({ grp, oilGrp, flames, puffs: [], pos: grp.position.clone(), life: 6.8, maxLife: 6.8, smokeCd: 0 });
    }
    function triggerBarrelExplosion(pos) {
      if (window.detonateGrenadeAt) window.detonateGrenadeAt(pos);
      else playBarrelBoom(player && player.root ? pos.distanceTo(player.root.position) : 99);
      spawnGroundFireZone(pos);
    }

    function spawnCrate(x, z, lootItem) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = Math.random() * Math.PI * 2;
      const box = new THREE.Mesh(GEO.crateBox, MAT.crateWood); box.position.y = 0.48; box.castShadow = true; box.receiveShadow = true; root.add(box);
      [-0.36, 0.36].forEach(by => { const bh = new THREE.Mesh(GEO.crateBeamH, MAT.crateTrim); bh.position.y = 0.48 + by; root.add(bh); });
      [-0.38, 0.38].forEach(bx => { const bv = new THREE.Mesh(GEO.crateBeamV, MAT.crateTrim); bv.position.set(bx, 0.48, 0); root.add(bv); });
      const __bm=new Map(),__rm=[];root.updateMatrixWorld(true);const __inv=root.matrixWorld.clone().invert();root.traverse(m=>{if(m.isMesh&&m.geometry&&m.material&&m.geometry!==GEO.barrelBody){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(__inv.clone().multiply(m.matrixWorld));if(!__bm.has(m.material))__bm.set(m.material,[]);__bm.get(m.material).push(g);__rm.push(m);}});__rm.forEach(m=>{if(m.parent)m.parent.remove(m);});__bm.forEach((gs,mat)=>{let tv=0;gs.forEach(g=>tv+=g.attributes.position.count);const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3);let off=0;gs.forEach(g=>{pos.set(g.attributes.position.array,off*3);nrm.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count;g.dispose();});const bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(pos,3));bg.setAttribute("normal",new THREE.BufferAttribute(nrm,3));const bm=new THREE.Mesh(bg,mat);bm.castShadow=false;root.add(bm);}); if (window.LocationManager) window.LocationManager.registerObject(root); else scene.add(root);
      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x, z, r: 0.64, topY: gy + 0.96 }) : null;
      const dmgObj = {
        alive: true, mesh: root, position: new THREE.Vector3(x, gy + 0.48, z), hp: 45,
        onDamage(dmg) {
          if (!dmgObj.alive) return; dmgObj.hp -= dmg;
          if (dmgObj.hp <= 0) {
            dmgObj.alive = false; if (col && window.removeDynamicCollider) window.removeDynamicCollider(col);
            if (root.parent) root.parent.remove(root); spawnShards(dmgObj.position, 0x85532a, 10);
            if (lootItem && window.spawnWorldLoot) { const drop = (lootItem.type === 'money' && Math.random() < 0.22) ? { id: 'banknote', type: 'money', icon: '💵', name: 'Редкая купюра', amount: 150 } : lootItem; window.spawnWorldLoot(x, z, drop); }
            if (window.bakeWorldShadows) window.bakeWorldShadows();
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgObj);
    }

    function spawnExplosiveBarrel(x, z) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = Math.random() * Math.PI * 2;
      const body = new THREE.Mesh(GEO.barrelBody, barrelBodyMat); body.position.y = 0.56; body.castShadow = false; body.receiveShadow = true; root.add(body);
      const topRim = new THREE.Mesh(GEO.barrelRib, MAT.barrelDark); topRim.position.y = 1.11; root.add(topRim);
      [0.24, 0.56, 0.88].forEach(ry => { const rib = new THREE.Mesh(GEO.barrelRib, MAT.barrelDark); rib.position.y = ry; root.add(rib); });
      const cap = new THREE.Mesh(GEO.barrelCap, MAT.barrelBand); cap.position.set(0.17, 1.14, 0.08); root.add(cap);
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 8), MAT.barrelDark); vent.position.set(-0.16, 1.135, -0.09); root.add(vent);
      const __bm=new Map(),__rm=[];root.updateMatrixWorld(true);const __inv=root.matrixWorld.clone().invert();root.traverse(m=>{if(m.isMesh&&m.geometry&&m.material&&m.geometry!==GEO.barrelBody){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(__inv.clone().multiply(m.matrixWorld));if(!__bm.has(m.material))__bm.set(m.material,[]);__bm.get(m.material).push(g);__rm.push(m);}});__rm.forEach(m=>{if(m.parent)m.parent.remove(m);});__bm.forEach((gs,mat)=>{let tv=0;gs.forEach(g=>tv+=g.attributes.position.count);const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3);let off=0;gs.forEach(g=>{pos.set(g.attributes.position.array,off*3);nrm.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count;g.dispose();});const bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(pos,3));bg.setAttribute("normal",new THREE.BufferAttribute(nrm,3));const bm=new THREE.Mesh(bg,mat);bm.castShadow=false;root.add(bm);}); if (window.LocationManager) window.LocationManager.registerObject(root); else scene.add(root);
      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x, z, r: 0.48, topY: gy + 1.14 }) : null;
      const dmgObj = {
        alive: true, mesh: root, position: new THREE.Vector3(x, gy + 0.56, z), hp: 35,
        onDamage(dmg) {
          if (!dmgObj.alive) return; dmgObj.hp -= dmg;
          if (dmgObj.hp <= 0) {
            dmgObj.alive = false; if (col && window.removeDynamicCollider) window.removeDynamicCollider(col);
            body.material = MAT.charred; spawnShards(dmgObj.position, 0xdc2626, 12); triggerBarrelExplosion(dmgObj.position);
            if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(root, { duration: 4.5, blinkStart: 2.8, onComplete: () => { if (window.bakeWorldShadows) window.bakeWorldShadows(); } });
            else if (root.parent) root.parent.remove(root);
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgObj);
    }
    // Расставляем ящики с лутом и взрывающиеся красные бочки между домами круговой деревни
    const CRATE_LOOT = [
      { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 },
      { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 1 },
      { id: 'gold_coin', type: 'money', icon: '🪙', name: 'Золотые монеты', amount: 16 },
      { id: 'apple', type: 'heal', icon: '🍎', name: 'Спелое яблоко', heal: 15, count: 2 }
    ];

    for (let i = 0; i < 10; i++) {
      // Промежутки между соседними домами круга (r = 31.5 м)
      const midAngle = ((i + 0.5) / 10) * Math.PI * 2;
      const bx = Math.cos(midAngle) * 31.5;
      const bz = Math.sin(midAngle) * 31.5;
      if (i % 2 === 0) {
        spawnExplosiveBarrel(bx, bz);
        spawnCrate(bx + Math.cos(midAngle + 1.3) * 1.4, bz + Math.sin(midAngle + 1.3) * 1.4, CRATE_LOOT[i % CRATE_LOOT.length]);
      } else {
        spawnCrate(bx, bz, CRATE_LOOT[i % CRATE_LOOT.length]);
        if (i === 3 || i === 7) spawnExplosiveBarrel(bx + 1.1, bz - 0.9);
      }
    }

    if (window.bakeWorldShadows) window.bakeWorldShadows();

    return function updateBarrelsAndCrates(dt) {
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i]; s.age += dt;
        if (s.age >= 4.5 || !s.grp.parent) { shards.splice(i, 1); continue; }
        for (let j = 0; j < s.list.length; j++) {
          const pt = s.list[j]; pt.vy -= 16.5 * dt;
          pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt; pt.mesh.rotation.x += pt.rx * dt;
          const gy = (window.getTerrainHeight ? window.getTerrainHeight(pt.mesh.position.x, pt.mesh.position.z) : 0) + 0.06;
          if (pt.mesh.position.y < gy) { pt.mesh.position.y = gy; pt.vy = Math.abs(pt.vy) * 0.25; pt.vx *= 0.6; pt.vz *= 0.6; }
        }
      }
      const nowT = performance.now() * 0.011;
      for (let i = fireZones.length - 1; i >= 0; i--) {
        const fz = fireZones[i]; fz.life -= dt;
        const fade = Math.max(0, Math.min(1, fz.life / 1.8));
        fz.oilGrp.children.forEach(c => { c.material.opacity = 0.88 * fade; });
        for (let k = 0; k < fz.flames.length; k++) {
          const fl = fz.flames[k];
          const flick = 0.78 + Math.sin(nowT + fl.phase) * 0.24 + Math.cos(nowT * 1.7 + fl.phase) * 0.10;
          fl.mesh.scale.set(fl.baseW * (0.9 + Math.sin(nowT * 1.3 + fl.phase) * 0.12) * fade, fl.baseH * flick * fade, 1);
          fl.mesh.position.set(fl.baseX + Math.sin(nowT * 0.9 + fl.phase) * 0.04, (fl.baseH * flick * 0.42) * fade, fl.baseZ + Math.cos(nowT * 0.8 + fl.phase) * 0.04);
          fl.mat.opacity = 0.86 * fade;
        }
        fz.smokeCd -= dt;
        if (fz.smokeCd <= 0 && fz.life > 0.6) {
          fz.smokeCd = 0.28;
          const smMat = new THREE.MeshBasicMaterial({ color: 0x3f3b38, transparent: true, opacity: 0.26 * fade, depthWrite: false });
          const sm = new THREE.Mesh(SMOKE_PUFF_GEO, smMat); sm.position.set((Math.random() - 0.5) * 0.85, 0.32, (Math.random() - 0.5) * 0.85); fz.grp.add(sm);
          fz.puffs.push({ mesh: sm, mat: smMat, vy: 0.82 + Math.random() * 0.4, life: 1.05, maxLife: 1.05 });
        }
        for (let j = fz.puffs.length - 1; j >= 0; j--) {
          const pf = fz.puffs[j]; pf.life -= dt; pf.mesh.position.y += pf.vy * dt; pf.mesh.scale.addScalar(dt * 0.9);
          pf.mat.opacity = Math.max(0, (pf.life / pf.maxLife) * 0.24 * fade);
          if (pf.life <= 0) { fz.grp.remove(pf.mesh); pf.mat.dispose(); fz.puffs.splice(j, 1); }
        }
        if (player && player.root && fz.life > 0.4) {
          if (Math.hypot(player.root.position.x - fz.pos.x, player.root.position.z - fz.pos.z) < 1.65 && Math.abs(player.root.position.y - fz.pos.y) < 2.2) {
            if (playerBurnTimer <= 0) {
              const st = window.GAME_STATE, api = window.GAME_UI_API;
              let droppedMsg = '';
              if (st && st.activeSlot >= 0 && st.weaponSlots[st.activeSlot]) {
                const wItem = st.weaponSlots[st.activeSlot];
                st.weaponSlots[st.activeSlot] = null;
                st.activeSlot = -1;
                const idx = st.items.indexOf(wItem);
                if (idx >= 0) st.items.splice(idx, 1);
                if (window.spawnWorldLoot) {
                  const yaw = player.root.rotation.y || 0;
                  window.spawnWorldLoot(player.root.position.x + Math.sin(yaw) * 0.85, player.root.position.z + Math.cos(yaw) * 0.85, Object.assign({}, wItem));
                }
                if (api) { api.refreshHotbar(); if (st.backpackOpen) api.renderBackpack(); }
                droppedMsg = ` И выронил «${wItem.name}»!`;
              }
              if (api) api.showToast('🔥 Вы загорелись от горящей лужи!' + droppedMsg);
            }
            playerBurnTimer = 3.6;
          }
        }
        if (fz.life <= 0) {
          fz.puffs.forEach(pf => { fz.grp.remove(pf.mesh); pf.mat.dispose(); }); fz.flames.forEach(fl => fl.mat.dispose());
          scene.remove(fz.grp); fireZones.splice(i, 1);
        }
      }
      if (playerBurnTimer > 0 && player && player.root && window.GAME_STATE) {
        playerBurnTimer = Math.max(0, playerBurnTimer - dt); playerBurnTick += dt; playerSmokeCd -= dt;
        if (!player.burnFxGroup) {
          const bg = new THREE.Group(); bg.userData.flames = []; bg.userData.puffs = [];
          for (let b = 0; b < 18; b++) {
            const bm = new THREE.SpriteMaterial({ map: flameTex, color: 0xffffff, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false });
            const bf = new THREE.Sprite(bm);
            const ang = (b * 2.39996), yPos = 0.44 + (b / 17) * 0.96;
            const rad = yPos > 1.26 ? 0.11 : (yPos > 0.86 ? 0.17 : 0.14);
            bf.position.set(Math.cos(ang) * rad, yPos, Math.sin(ang) * rad);
            const scW = 0.11 + (b % 3) * 0.025, scH = 0.17 + (b % 3) * 0.035;
            bf.scale.set(scW, scH, 1);
            bg.add(bf);
            bg.userData.flames.push({ mesh: bf, mat: bm, baseY: yPos, baseW: scW, baseH: scH, phase: b * 0.9 });
          }
          player.root.add(bg); player.burnFxGroup = bg;
        }
        const bg = player.burnFxGroup; bg.visible = true;
        const pFade = Math.min(1, playerBurnTimer / 0.85);
        for (let b = 0; b < bg.userData.flames.length; b++) {
          const fl = bg.userData.flames[b], fk = 0.72 + Math.sin(nowT * 1.45 + fl.phase) * 0.30;
          fl.mesh.scale.set(fl.baseW * pFade, fl.baseH * fk * pFade, 1);
          fl.mesh.position.y = fl.baseY + (fk - 0.85) * 0.04;
          fl.mat.opacity = 0.82 * pFade;
        }
        const sway = Math.sin(nowT * 0.52) * 0.14 * pFade;
        player.root.rotation.z = sway * 0.45;
        if (player.torsoPivot) player.torsoPivot.rotation.z = sway;

        if (playerSmokeCd <= 0) {
          playerSmokeCd = 0.08;
          for (let s = 0; s < 2; s++) {
            const smMat = new THREE.MeshBasicMaterial({ color: 0x3b3734, transparent: true, opacity: 0.32 * pFade, depthWrite: false });
            const sm = new THREE.Mesh(SMOKE_PUFF_GEO, smMat); sm.scale.setScalar(0.62 + Math.random() * 0.25);
            sm.position.set((Math.random() - 0.5) * 0.34, 0.75 + Math.random() * 0.55, (Math.random() - 0.5) * 0.34);
            bg.add(sm); bg.userData.puffs.push({ mesh: sm, mat: smMat, vx: (Math.random() - 0.5) * 0.25, vz: (Math.random() - 0.5) * 0.25, life: 0.95, maxLife: 0.95 });
          }
        }
        for (let j = bg.userData.puffs.length - 1; j >= 0; j--) {
          const pf = bg.userData.puffs[j]; pf.life -= dt;
          pf.mesh.position.y += 0.88 * dt; pf.mesh.position.x += pf.vx * dt; pf.mesh.position.z += pf.vz * dt;
          pf.mesh.scale.addScalar(dt * 0.55);
          pf.mat.opacity = Math.max(0, (pf.life / pf.maxLife) * 0.30);
          if (pf.life <= 0) { bg.remove(pf.mesh); pf.mat.dispose(); bg.userData.puffs.splice(j, 1); }
        }
        if (playerBurnTick >= 0.5) { playerBurnTick = 0; window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - 5); if (window.GAME_UI_API) window.GAME_UI_API.updateHpBar(); }
      } else if (player && player.burnFxGroup && player.burnFxGroup.visible) {
        player.burnFxGroup.visible = false;
        player.root.rotation.z = 0;
        if (player.torsoPivot) player.torsoPivot.rotation.z = 0;
      }
    };
  };
})();
