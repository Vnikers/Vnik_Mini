// [LAYER 12: CUTE BROWN BEAR CUB WITH WHITE PAW TIPS]
(function() {
  window.initPolarBearLayer = function(scene, player) {
    const furBrown = new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.86, metalness: 0.02 });
    const furTan   = new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.88 });
    const pawWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
    const earPink  = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.85 });
    const noseMat  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.35 });
    const eyeMat   = new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.08, metalness: 0.75 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });
    const padMat   = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

    const bear = new THREE.Group();
    bear.scale.setScalar(0.32);
    const BASE_HIP_Y = 0.68;
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = BASE_HIP_Y;
    bear.add(bodyPivot);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), furBrown);
    torso.scale.set(0.95, 0.96, 1.38); const hump = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), furBrown); hump.position.set(0, 0.22, 0.34); hump.scale.set(0.92, 0.42, 0.95); hump.castShadow = true; bodyPivot.add(hump); torso.castShadow = true; torso.receiveShadow = true;
    bodyPivot.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.49, 18, 14), furBrown); chest.position.set(0, 0.03, 0.28); chest.scale.set(0.96, 0.94, 0.92); chest.castShadow = true; bodyPivot.add(chest); const belly = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), furTan); belly.position.set(0, -0.05, 0.06); belly.scale.set(0.84, 0.80, 1.24); bodyPivot.add(belly);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), furBrown);
    tail.position.set(0, 0.08, -0.74);
    bodyPivot.add(tail);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.24, 0.72);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), furBrown);
    head.scale.set(1.04, 0.96, 1.02); head.castShadow = true;
    headPivot.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), furTan);
    muzzle.position.set(0, -0.07, 0.30); muzzle.scale.set(0.95, 0.82, 1.05);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), noseMat);
    nose.position.set(0, -0.02, 0.49); nose.scale.set(1.2, 0.88, 0.8);
    headPivot.add(nose);

    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 14, Math.PI), mouthMat);
    mouth.rotation.x = Math.PI * 0.85;
    mouth.position.set(0, -0.10, 0.45);
    headPivot.add(mouth);

    [-1, 1].forEach(s => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), furBrown);
      ear.position.set(s * 0.27, 0.29, -0.02); ear.scale.set(1.0, 1.0, 0.52);
      headPivot.add(ear);
      const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), earPink);
      earIn.position.set(s * 0.27, 0.28, 0.025); earIn.scale.set(1.0, 1.0, 0.42);
      headPivot.add(earIn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), eyeMat);
      eye.position.set(s * 0.15, 0.07, 0.32);
      headPivot.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), glintMat); glint.position.set(s * 0.165, 0.088, 0.362); headPivot.add(glint); const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.07), noseMat); brow.position.set(s * 0.14, 0.145, 0.33); brow.rotation.z = -s * 0.15; brow.scale.setScalar(0.05); headPivot.add(brow); const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 6), pawWhite); fang.position.set(s * 0.075, -0.14, 0.43); fang.rotation.x = Math.PI; fang.scale.setScalar(0.05); headPivot.add(fang); if (!headPivot.userData.angryParts) headPivot.userData.angryParts = []; headPivot.userData.angryParts.push({ brow, fang, s });
    });

    // Плавно утопленные бурые лапки с белыми носочками на кончиках (подошва ровно на Y = 0)
    function createCuteLeg(x, z) {
      const hip = new THREE.Group();
      hip.position.set(x, -0.06, z);
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), furBrown); thigh.position.set(0, -0.11, 0); thigh.scale.set(0.82, 1.58, 0.88); thigh.castShadow = true; hip.add(thigh); const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.118, 0.34, 14), furBrown); shin.position.set(0, -0.34, 0.01); shin.castShadow = true; hip.add(shin); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), pawWhite); paw.position.set(0, -0.49, 0.06); paw.scale.set(0.92, 0.56, 1.32); paw.castShadow = true; hip.add(paw); const pad = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), padMat); pad.position.set(0, -0.55, 0.07); pad.scale.set(0.88, 0.22, 1.15); hip.add(pad); const claws = []; [-0.075, -0.025, 0.025, 0.075].forEach(cx => { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.09, 6), noseMat); cl.rotation.x = Math.PI * 0.48; cl.position.set(cx * 0.88, -0.51, 0.21); cl.scale.setScalar(0.01); hip.add(cl); claws.push(cl); }); hip.userData.claws = claws;
      bodyPivot.add(hip);
      return hip;
    }
    const legFL = createCuteLeg(-0.21, 0.44), legFR = createCuteLeg(0.21, 0.44); const legBL = createCuteLeg(-0.21, -0.44), legBR = createCuteLeg(0.21, -0.44);
    const waypoints = [{ x: 3.4, z: -4.0, pause: 1.4 }, { x: 8.2, z: 3.2, pause: 1.0 }];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2, hx = Math.cos(ang) * 32.0, hz = Math.sin(ang) * 32.0, rot = Math.atan2(-hx, -hz);
      const sinR = Math.sin(rot), cosR = Math.cos(rot), toW = (lx, lz) => ({ x: hx + lx * cosR + lz * sinR, z: hz - lx * sinR + lz * cosR });
      const st = toW(0, 7.2), pr = toW(0, 4.4), ins = toW(i % 2 === 0 ? -1.4 : 1.4, -0.6);
      waypoints.push({ x: st.x, z: st.z, pause: 1.2 });
      if (i % 2 === 0) { waypoints.push({ x: pr.x, z: pr.z, pause: 0.15 }, { x: ins.x, z: ins.z, pause: 2.8 }, { x: pr.x, z: pr.z, pause: 0.15 }, { x: st.x, z: st.z, pause: 0.5 }); }
      const pAng = ang + 0.31; waypoints.push({ x: Math.cos(pAng) * 14.5, z: Math.sin(pAng) * 14.5, pause: 1.3 });
    }
    let wpIdx = 0, pauseTimer = 1.0, walkPhase = 0, stuckTimer = 0, crouchBlend = 0;
    let interactState = 'none', interactTimer = 0, attackCd = 0, bearAudio = null;
    const initY = window.getTerrainHeight ? window.getTerrainHeight(waypoints[0].x, waypoints[0].z) : 0;
    bear.position.set(waypoints[0].x, initY, waypoints[0].z);
    if (window.LocationManager) window.LocationManager.registerObject(bear); else scene.add(bear);

    const bearCol = window.registerDynamicCollider
      ? window.registerDynamicCollider({ x: bear.position.x, z: bear.position.z, r: 0.24, topY: initY + 0.56 })
      : null;

    function playCuteBearSound(highPitch) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!bearAudio) bearAudio = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC()); if (bearAudio.state === 'suspended') bearAudio.resume();
        const bDist = (player && player.root) ? Math.hypot(player.root.position.x - bear.position.x, player.root.position.z - bear.position.z) : 0; if (bDist > 26) return; const ctx = bearAudio, t = ctx.currentTime, vol = ((window.getMasterVol ? window.getMasterVol(1.0) : 0.08)) * Math.pow(1 - bDist / 26, 1.5); if (vol <= 0.01) return;
        const osc = ctx.createOscillator(), gn = ctx.createGain();
        osc.type = 'triangle';
        const agePitch = 1.25 - (typeof bearGrowth === "number" ? bearGrowth * 0.055 : 0); osc.frequency.setValueAtTime((highPitch ? 320 : 165) * agePitch, t); osc.frequency.exponentialRampToValueAtTime((highPitch ? 460 : 210) * agePitch, t + 0.16); osc.frequency.exponentialRampToValueAtTime((highPitch ? 280 : 135) * agePitch, t + 0.42);
        gn.gain.setValueAtTime(0.001, t); gn.gain.linearRampToValueAtTime(vol * 0.22, t + 0.05); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gn); gn.connect(ctx.destination); osc.start(t); osc.stop(t + 0.46);
      } catch (_) {}
    }

    let bearGrowth = 0, pawSwipeTimer = 0;
    let targetScale = 0.32, currentScale = 0.32; const babyFurCol = new THREE.Color(0x854d27), adultFurCol = new THREE.Color(0x1c0d05); const babyTanCol = new THREE.Color(0xa47148), adultTanCol = new THREE.Color(0x4a2a16); furBrown.color.copy(babyFurCol);
    let chargeTimer = 0, chargeCd = 0, biteAnimTimer = 0;

    if (window.registerInteractable) {
      window.registerInteractable({
        position: bear.position,
        radius: 2.6,
        label: '🐻 Покормить / погладить медвежонка',
        onInteract() {
          const api = window.GAME_UI_API; const st = (api && api.getState) ? api.getState() : window.GAME_STATE; let foodItem = null; if (st && Array.isArray(st.items)) { if (api && api.renderBackpack) api.renderBackpack(); foodItem = st.items.find(it => it && (it.count || 0) > 0 && it.id === 'bear_feed'); } if (foodItem) { foodItem.count = (foodItem.count || 1) - 1; if (foodItem.count <= 0) st.items = st.items.filter(x => x && (x.count || 0) > 0); if (window.GAME_STATE && window.GAME_STATE !== st) window.GAME_STATE.items = st.items; if (api) { if (api.refreshHotbar) api.refreshHotbar(); if (st.backpackOpen && api.renderBackpack) api.renderBackpack(); } if (bearGrowth >= 10) { pawSwipeTimer = 0.42; interactState = "none"; playCuteBearSound(false); const dmg30 = Math.max(1, Math.round((st.maxHp || 100) * 0.30)); st.hp = Math.max(1, (st.hp || 100) - dmg30); if (window.GAME_STATE && window.GAME_STATE !== st) window.GAME_STATE.hp = st.hp; if (api && api.updateHpBar) api.updateHpBar(); if (window.spawnBloodSplatter && player && player.root) { window.spawnBloodSplatter(player.root.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 8); const kx = player.root.position.x - bear.position.x, kz = player.root.position.z - bear.position.z, kd = Math.max(0.1, Math.hypot(kx, kz)); player.root.position.x += (kx / kd) * 1.1; player.root.position.z += (kz / kd) * 1.1; } if (api && api.showToast) api.showToast(`💢 Взрослый медведь сыт (10/10) и злобно ударил лапой! (-${dmg30} HP)`); return; } bearGrowth = Math.min(10, bearGrowth + 1); targetScale = 0.32 + bearGrowth * 0.086; interactState = 'beg'; interactTimer = 2.6; playCuteBearSound(true); const biteDmgNow = Math.round(36 + bearGrowth * 5.5); const chSpdNow = (7.6 + bearGrowth * 0.42).toFixed(1); if (api && api.showToast) api.showToast(`🐻 Медвежонок съел «${foodItem.name}» и подрос! (Рост ${bearGrowth}/10 • Укус: ${biteDmgNow} • Чардж: ${chSpdNow} м/с)`);
          } else if (interactState === 'none') {
            interactState = 'sniff';
            interactTimer = 2.0;
            playCuteBearSound(false);
            if (api) api.showToast('🐻 Медвежонок обнюхивает вас... (Нужен «Корм» (положи Кусок мяса + Спелое яблоко рядом в рюкзаке)!)');
          } else {
            interactState = 'beg';
            interactTimer = 3.0;
            playCuteBearSound(true);
            if (api) api.showToast('🐻 Медвежонок встал на задние лапки и просит «Корм» (Мясо + Яблоко рядом в рюкзаке)!');
          }
        }
      });
    }
    function steerSmartAvoid(nx, nz, curY) {
      const cols = window.getNearbyColliders ? window.getNearbyColliders(nx, nz) : [];
      let pushX = 0, pushZ = 0, hit = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (!c || c === bearCol || curY >= (c.topY || 2.0) - 0.18) continue;
        const ox = nx - c.x, oz = nz - c.z, ang = c.isBox ? (c.rotY || 0) : -(c.rotY || 0), cs = ang ? Math.cos(ang) : 1, sn = ang ? Math.sin(ang) : 0;
        const lx = ox * cs - oz * sn, lz = ox * sn + oz * cs, rx = (c.rx || c.r) + 0.34, rz = (c.rz || c.r) + 0.34;
        if (c.isBox) {
          if (Math.abs(lx) < rx && Math.abs(lz) < rz) {
            const penX = rx - Math.abs(lx), penZ = rz - Math.abs(lz);
            let plx = 0, plz = 0; if (penX < penZ) plx = (lx >= 0 ? 1 : -1) * penX; else plz = (lz >= 0 ? 1 : -1) * penZ;
            pushX += plx * cs + plz * sn; pushZ += plz * cs - plx * sn; hit = true;
          }
        } else {
          const dSq = (lx / rx) * (lx / rx) + (lz / rz) * (lz / rz);
          if (dSq < 1 && dSq > 0.0001) {
            const d = Math.sqrt(dSq), p = (1 - d) * Math.min(rx, rz);
            pushX += ((lx / d) * p) * cs + ((lz / d) * p) * sn; pushZ += ((lz / d) * p) * cs - ((lx / d) * p) * sn; hit = true;
          }
        }
      }
      // Видим и мягко обходим игрока, не врезаясь в него
      if (player && player.root && Math.abs(player.root.position.y - curY) < 1.5) {
        const px = nx - player.root.position.x, pz = nz - player.root.position.z, pd = Math.hypot(px, pz);
        if (pd < 0.92 && pd > 0.001) {
          const pPush = 0.92 - pd;
          pushX += (px / pd) * pPush; pushZ += (pz / pd) * pPush; hit = true;
        }
      }
      return { x: nx + pushX, z: nz + pushZ, hit };
    }

    return function updatePolarBear(dt) {
      const tNow = performance.now() * 0.001;
      if (attackCd > 0) attackCd = Math.max(0, attackCd - dt);
      if (chargeCd > 0) chargeCd = Math.max(0, chargeCd - dt);
      if (chargeTimer > 0) chargeTimer = Math.max(0, chargeTimer - dt);
      if (biteAnimTimer > 0) biteAnimTimer = Math.max(0, biteAnimTimer - dt); if (pawSwipeTimer > 0) pawSwipeTimer = Math.max(0, pawSwipeTimer - dt);

      // Плавный рост и взросление облика при кормлении
      if (Math.abs(targetScale - currentScale) > 0.0005) {
        currentScale += (targetScale - currentScale) * Math.min(1, 3.2 * dt);
        bear.scale.setScalar(currentScale);
        const m = Math.max(0, Math.min(1, (currentScale - 0.32) / 0.86));
        furBrown.color.copy(babyFurCol).lerp(adultFurCol, m);
        furTan.color.copy(babyTanCol).lerp(adultTanCol, m);
        torso.scale.set(0.84 - m * 0.16, 0.84 - m * 0.14, 1.38 + m * 0.40);
        chest.scale.set(0.88 - m * 0.04, 0.88 - m * 0.04, 0.92 + m * 0.30);
        chest.position.set(0, 0.04 + m * 0.03, 0.32 + m * 0.16);
        belly.scale.set(0.76 - m * 0.24, 0.72 - m * 0.24, 1.24 + m * 0.28);
        belly.position.y = -0.04 + m * 0.07;
        hump.scale.set(0.78 - m * 0.04, 0.36 + m * 0.46, 0.95 + m * 0.45);
        hump.position.set(0, 0.20 + m * 0.11, 0.36 + m * 0.14);
        headPivot.position.set(0, 0.22 + m * 0.06, 0.74 + m * 0.20);
        head.scale.set(0.96 - m * 0.18, 0.90 - m * 0.14, 1.02 + m * 0.26);
        muzzle.scale.set(0.88 - m * 0.04, 0.76 - m * 0.04, 1.05 + m * 0.62);
        muzzle.position.z = 0.30 + m * 0.14;
        nose.position.z = 0.49 + m * 0.22;
        mouth.scale.setScalar(Math.max(0.01, 1.0 - m * 0.99));
        if (headPivot.userData.angryParts) {
          headPivot.userData.angryParts.forEach(ap => {
            ap.brow.scale.set(0.05 + m * 1.35, 0.05 + m * 1.45, 0.05 + m * 1.25);
            ap.brow.rotation.z = -ap.s * (0.16 + m * 0.42);
            ap.brow.position.set(ap.s * (0.14 - m * 0.025), 0.145 - m * 0.042, 0.34 + m * 0.04);
            ap.fang.scale.setScalar(0.05 + m * 1.35);
            ap.fang.position.set(ap.s * 0.068, -0.14 - m * 0.01, 0.43 + m * 0.18);
          });
        }
        const legStretch = 1.0 + m * 0.26;
        [legFL, legFR, legBL, legBR].forEach((lg, idx) => {
          lg.scale.set(1.0 - m * 0.14, legStretch, 1.0 - m * 0.08);
          lg.position.z = (idx < 2 ? 0.44 : -0.44) + (idx < 2 ? m * 0.12 : -m * 0.12);
          if (lg.userData.claws) lg.userData.claws.forEach(cl => cl.scale.setScalar(0.05 + m * 1.45));
        });
      }

      // 1. Поиск злых чертей, вошедших в деревню (r <= 46.5 м)
      let enemyTarget = null, bestEnemyDist = 20.0;
      if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
        const fwdX = Math.sin(bear.rotation.y), fwdZ = Math.cos(bear.rotation.y);
        for (let i = 0; i < window.__DAMAGEABLE_TARGETS.length; i++) {
          const t = window.__DAMAGEABLE_TARGETS[i];
          if (!t || !t.alive || !t.isNpc || !t.position) continue;
          if (Math.hypot(t.position.x, t.position.z) > 46.5) continue;
          const edx = t.position.x - bear.position.x, edz = t.position.z - bear.position.z, ed = Math.hypot(edx, edz);
          if (ed < bestEnemyDist) {
            const dot = (edx / Math.max(0.1, ed)) * fwdX + (edz / Math.max(0.1, ed)) * fwdZ;
            if (dot > 0.1 || ed < 9.5) { bestEnemyDist = ed; enemyTarget = t; }
          }
        }
      }

      let isMoving = false, standUpAmt = 0, isCharging = false;
      if (enemyTarget) {
        interactState = 'none';
        const edx = enemyTarget.position.x - bear.position.x, edz = enemyTarget.position.z - bear.position.z;
        let diff = Math.atan2(edx, edz) - bear.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        bear.rotation.y += diff * Math.min(1, 9.5 * dt);

        // Запуск рывка-чарджа на дистанции 3.5..16 м
        if (bestEnemyDist > 3.5 && bestEnemyDist < 16.0 && chargeCd <= 0 && chargeTimer <= 0) {
          chargeTimer = 0.68;
          chargeCd = 3.2;
          playCuteBearSound(false);
        }

        const reachDist = 0.95 + (currentScale - 0.32) * 1.25;
        if (bestEnemyDist > reachDist) {
          isMoving = true;
          isCharging = (chargeTimer > 0);
          const baseRun = 4.6 + bearGrowth * 0.16;
          const chargeSpd = 7.6 + bearGrowth * 0.38;
          const spd = isCharging ? chargeSpd : baseRun;
          const res = steerSmartAvoid(bear.position.x + Math.sin(bear.rotation.y) * spd * dt, bear.position.z + Math.cos(bear.rotation.y) * spd * dt, bear.position.y);
          bear.position.x = res.x; bear.position.z = res.z;
        } else {
          // Укус врага вблизи со слабеньким уроном (как от палки) и брызгами крови
          if (attackCd <= 0 && typeof enemyTarget.onDamage === 'function') {
            attackCd = 0.68;
            biteAnimTimer = 0.28;
            chargeTimer = 0;
            playCuteBearSound(false);
            const biteDmg = Math.round(36 + bearGrowth * 4.8);
            enemyTarget.onDamage(biteDmg, enemyTarget.position, 'brown_bear');
            if (window.spawnBloodSplatter) {
              window.spawnBloodSplatter(enemyTarget.position.clone().add(new THREE.Vector3(0, 0.85, 0)), 9 + Math.floor(bearGrowth * 0.5));
            }
          }
        }
      } else if (interactState !== 'none') {
        interactTimer -= dt;
        if (player && player.root) {
          const pdx = player.root.position.x - bear.position.x, pdz = player.root.position.z - bear.position.z, pDist = Math.hypot(pdx, pdz);
          let diff = Math.atan2(pdx, pdz) - bear.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
          bear.rotation.y += diff * Math.min(1, 6.5 * dt);
          if (interactState === 'sniff' && pDist > 1.25 && pDist < 5.0) {
            isMoving = true;
            const res = steerSmartAvoid(bear.position.x + Math.sin(bear.rotation.y) * 2.1 * dt, bear.position.z + Math.cos(bear.rotation.y) * 2.1 * dt, bear.position.y);
            bear.position.x = res.x; bear.position.z = res.z;
          }
        }
        if (interactState === 'sniff') {
          headPivot.rotation.x = -0.14 + Math.sin(tNow * 13.0) * 0.07;
          headPivot.rotation.y = Math.sin(tNow * 6.0) * 0.20;
          if (interactTimer <= 0) { interactState = 'beg'; interactTimer = 3.0; playCuteBearSound(true); }
        } else if (interactState === 'beg') {
          standUpAmt = 1.0;
          if (interactTimer <= 0) interactState = 'none';
        }
      } else {
        const target = waypoints[wpIdx], dx = target.x - bear.position.x, dz = target.z - bear.position.z, dist = Math.hypot(dx, dz);
        if (pauseTimer > 0) {
          pauseTimer = Math.max(0, pauseTimer - dt);
          if (pauseTimer === 0) { wpIdx = (wpIdx + 1) % waypoints.length; stuckTimer = 0; }
        } else if (dist > 0.42) {
          isMoving = true;
          let desiredYaw = Math.atan2(dx, dz);
          const lookX = bear.position.x + Math.sin(desiredYaw) * 1.25, lookZ = bear.position.z + Math.cos(desiredYaw) * 1.25;
          const probe = steerSmartAvoid(lookX, lookZ, bear.position.y);
          if (probe.hit) desiredYaw += 0.72;
          let diff = desiredYaw - bear.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
          bear.rotation.y += diff * Math.min(1, 5.8 * dt);

          const moveSpd = 2.45;
          const res = steerSmartAvoid(bear.position.x + Math.sin(bear.rotation.y) * moveSpd * dt, bear.position.z + Math.cos(bear.rotation.y) * moveSpd * dt, bear.position.y);
          const movedStep = Math.hypot(res.x - bear.position.x, res.z - bear.position.z);
          bear.position.x = res.x; bear.position.z = res.z;
          if (res.hit && movedStep < moveSpd * dt * 0.25) {
            stuckTimer += dt;
            if (stuckTimer > 1.1) { wpIdx = (wpIdx + 1) % waypoints.length; stuckTimer = 0; }
          } else { stuckTimer = Math.max(0, stuckTimer - dt); }
        } else { pauseTimer = target.pause || 1.2; }
      }

      // Строго на поверхности (без зависания в воздухе) и обновление коллайдера под текущий рост
      const targetGroundY = window.getTerrainHeight ? window.getTerrainHeight(bear.position.x, bear.position.z) : 0;
      bear.position.y += (targetGroundY - bear.position.y) * Math.min(1, 22 * dt);
      if (bearCol) {
        const sRatio = currentScale / 0.64; bearCol.x = bear.position.x; bearCol.z = bear.position.z; bearCol.r = Math.max(0.24, 0.44 * sRatio); bearCol.topY = bear.position.y + Math.max(0.56, 1.08 * sRatio);
      }

      // Плавная присядка, поза рывка-чарджа, выпад укуса и стойка на задних лапках
      const bitePulse = biteAnimTimer > 0 ? Math.sin((biteAnimTimer / 0.28) * Math.PI) : 0; const swipePulse = pawSwipeTimer > 0 ? Math.sin((pawSwipeTimer / 0.42) * Math.PI) : 0;
      crouchBlend += (((isMoving || isCharging) && standUpAmt < 0.1 ? 1.0 : 0.0) - crouchBlend) * Math.min(1, 7.0 * dt);
      const crouchDip = crouchBlend * (0.032 + (1.0 - Math.cos(walkPhase * 2.0)) * 0.014) + (isCharging ? 0.045 : 0);
      const targetPitch = -1.18 * standUpAmt + crouchBlend * 0.06 + (isCharging ? 0.18 : 0) + bitePulse * 0.22;
      bodyPivot.rotation.x += (targetPitch - bodyPivot.rotation.x) * Math.min(1, 8.0 * dt);
      const legLift = Math.max(Math.abs(legFL.rotation.x), Math.abs(legFR.rotation.x)) * 0.055; const growM = Math.max(0, Math.min(1, (currentScale - 0.32) / 0.86)); const dynHipY = BASE_HIP_Y + growM * 0.16; const targetHipY = dynHipY - crouchDip * 0.65 + legLift + 0.36 * standUpAmt;
      bodyPivot.position.y += (targetHipY - bodyPivot.position.y) * Math.min(1, 10.0 * dt);

      if (standUpAmt > 0.5) {
        legBL.rotation.x = 1.15; legBR.rotation.x = 1.15;
        legFL.rotation.x = -0.35 + Math.sin(tNow * 8.0) * 0.26;
        legFR.rotation.x = -0.35 - Math.sin(tNow * 8.0) * 0.26;
        headPivot.rotation.x = 0.85 + Math.sin(tNow * 4.0) * 0.12;
        headPivot.rotation.y = Math.sin(tNow * 2.5) * 0.18;
      } else if (isMoving) {
        walkPhase += dt * (isCharging ? 14.5 : (enemyTarget ? 10.2 : 6.8));
        const s1 = Math.sin(walkPhase) * (isCharging ? 0.58 : 0.44), s2 = Math.sin(walkPhase + Math.PI) * (isCharging ? 0.58 : 0.44);
        legFL.rotation.x = s1; legBR.rotation.x = s1; legFR.rotation.x = s2; legBL.rotation.x = s2;
        bodyPivot.rotation.z = Math.sin(walkPhase) * 0.035;
        headPivot.rotation.y = Math.sin(walkPhase * 0.5) * 0.10;
        headPivot.rotation.x = isCharging ? -0.18 : -0.04;
      } else {
        legFL.rotation.x *= 0.84; legFR.rotation.x *= 0.84; legBL.rotation.x *= 0.84; legBR.rotation.x *= 0.84;
        bodyPivot.rotation.z *= 0.84; bodyPivot.rotation.y *= 0.84; legFR.rotation.z *= 0.84;
        if (swipePulse > 0.01) { legFR.rotation.x = -1.65 * swipePulse; legFR.rotation.z = -0.35 * swipePulse; bodyPivot.rotation.y = 0.35 * swipePulse; headPivot.rotation.x = -0.22 * swipePulse; } else if (bitePulse > 0.01) {
          headPivot.rotation.x = -0.25 + bitePulse * 0.55;
          headPivot.position.z = 0.72 + bitePulse * 0.22;
        } else {
          headPivot.position.z += (0.72 - headPivot.position.z) * Math.min(1, 10 * dt);
          if (interactState === 'none') {
            headPivot.rotation.y = Math.sin(tNow * 1.1) * 0.34;
            headPivot.rotation.x = 0.04 + Math.cos(tNow * 0.8) * 0.06;
          }
        }
      }
    };
  };
})();
