// =============================================================================
// [LAYER 05: CINEMATIC GRENADES, SHOCKWAVE, TINNITUS SFX & AOE DESTRUCTION]
// =============================================================================
(function() {
  const BLAST_SPHERE_GEO = new THREE.SphereGeometry(0.65, 14, 12), BLAST_RING_GEO = new THREE.RingGeometry(0.35, 1.15, 28), BLAST_SMOKE_GEO = new THREE.SphereGeometry(0.62, 8, 8), BLAST_SPARK_GEO = new THREE.BoxGeometry(0.09, 0.09, 0.22); BLAST_RING_GEO.rotateX(-Math.PI / 2);
  const GRENADE_SPEC = {
    dmg: 240,
    radius: 15.0,
    fuse: 2.35,
    throwSpeed: 23.5,
    throwArc: 5.2
  };
  if (window.WEAPON_SPECS) window.WEAPON_SPECS.grenade = GRENADE_SPEC;

  let gAudioCtx = null;
  function getAudio() {
    if (!gAudioCtx) gAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (gAudioCtx.state === 'suspended') gAudioCtx.resume();
    return gAudioCtx;
  }

  // Кинематографический звук взрыва + хлопок ударной волны + остаточный звон в ушах в зависимости от дистанции
  function playCinematicExplosionSound(distToPlayer) {
    const baseVol = typeof window.GAME_VOLUME === 'number' ? window.GAME_VOLUME : 0.7;
    if (baseVol <= 0.01) return;
    try {
      const ctx = getAudio();
      const now = ctx.currentTime;
      const distFactor = Math.max(0.12, 1.0 - Math.min(distToPlayer, 65) / 65);
      const vol = Math.min(1.6, baseVol * 1.45 * distFactor);

      // 1. Ударный хлопок взрывной волны (резкий транзиент)
      const clapBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
      const clapData = clapBuf.getChannelData(0);
      for (let i = 0; i < clapData.length; i++) {
        clapData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
      }
      const clapSrc = ctx.createBufferSource(); clapSrc.buffer = clapBuf;
      const clapFilter = ctx.createBiquadFilter(); clapFilter.type = 'bandpass'; clapFilter.frequency.value = 520; clapFilter.Q.value = 0.6;
      const clapGain = ctx.createGain();
      clapGain.gain.setValueAtTime(vol * 1.35, now);
      clapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      clapSrc.connect(clapFilter); clapFilter.connect(clapGain); clapGain.connect(ctx.destination);
      clapSrc.start(now);

      // 2. Глубокий суббасовый удар взрыва (115 Гц -> 22 Гц)
      const subOsc = ctx.createOscillator(), subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(115, now);
      subOsc.frequency.exponentialRampToValueAtTime(22, now + 0.65);
      subGain.gain.setValueAtTime(vol * 1.4, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      subOsc.connect(subGain); subGain.connect(ctx.destination);
      subOsc.start(now); subOsc.stop(now + 0.74);

      // 3. Раскатистый низкочастотный грохот и разлёт осколков (1.6 сек)
      const rumbleLen = Math.floor(ctx.sampleRate * 1.65);
      const rumbleBuf = ctx.createBuffer(1, rumbleLen, ctx.sampleRate);
      const rData = rumbleBuf.getChannelData(0);
      for (let i = 0; i < rumbleLen; i++) {
        const env = Math.exp(-i / (ctx.sampleRate * 0.42));
        const crackle = (Math.random() > 0.965) ? (Math.random() * 2 - 1) * 0.65 : 0;
        rData[i] = ((Math.random() * 2 - 1) * 0.8 + crackle) * env;
      }
      const rumbleSrc = ctx.createBufferSource(); rumbleSrc.buffer = rumbleBuf;
      const lowPass = ctx.createBiquadFilter(); lowPass.type = 'lowpass';
      lowPass.frequency.setValueAtTime(880, now);
      lowPass.frequency.exponentialRampToValueAtTime(110, now + 1.45);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(vol * 1.25, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      rumbleSrc.connect(lowPass); lowPass.connect(rGain); rGain.connect(ctx.destination);
      rumbleSrc.start(now);

      // 4. Остаточный звон контузии в ушах, если взорвалось ближе 15 метров (чем ближе — тем громче и дольше)
      if (distToPlayer < GRENADE_SPEC.radius) {
        const proximity = Math.pow(1.0 - distToPlayer / GRENADE_SPEC.radius, 1.15);
        const ringDur = 1.6 + proximity * 3.4;
        const ringOsc = ctx.createOscillator(), ringGain = ctx.createGain();
        ringOsc.type = 'sine';
        ringOsc.frequency.setValueAtTime(3280, now + 0.06);
        ringOsc.frequency.linearRampToValueAtTime(3190, now + ringDur);
        const ringPeak = Math.min(0.42, baseVol * 0.48 * proximity);
        ringGain.gain.setValueAtTime(0.0001, now);
        ringGain.gain.linearRampToValueAtTime(ringPeak, now + 0.14);
        ringGain.gain.exponentialRampToValueAtTime(0.0001, now + ringDur);
        ringOsc.connect(ringGain); ringGain.connect(ctx.destination);
        ringOsc.start(now + 0.05); ringOsc.stop(now + ringDur + 0.05);
      }
    } catch (_) {}
  }

  function createGrenadeMesh() {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x2f3e2e, roughness: 0.55, metalness: 0.45 })
    );
    body.scale.set(0.88, 1.25, 0.88);
    body.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 0.032, 10),
      new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.3, metalness: 0.85 })
    );
    cap.position.y = 0.062;
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xff9800 })
    );
    spark.position.y = 0.082;
    grp.add(body, cap, spark);
    grp.userData.spark = spark;
    return grp;
  }

  window.initGrenadeSystem = function(scene, player, camera) {
    const activeGrenades = [], fxList = [];
    let throwAnimTimer = 0, pendingThrowDir = null, grenadeReleased = false, camShake = 0;
    const THROW_ANIM_DUR = 0.34, THROW_RELEASE_T = 0.16;

    const blastLight = new THREE.PointLight(0xff9800, 0, 28, 1.6); scene.add(blastLight); const BLAST_SPHERE_GEO = new THREE.SphereGeometry(0.65, 14, 12), BLAST_RING_GEO = new THREE.RingGeometry(0.35, 1.15, 28); BLAST_RING_GEO.rotateX(-Math.PI / 2); const BLAST_SMOKE_GEO = new THREE.SphereGeometry(0.62, 8, 8), BLAST_SPARK_GEO = new THREE.BoxGeometry(0.09, 0.09, 0.22);
    const handGrenadeMesh = createGrenadeMesh();
    handGrenadeMesh.visible = false;
    scene.add(handGrenadeMesh);

    const raycaster = new THREE.Raycaster();
    function getThrowTargetDir() {
      const targets = window.FIXED_ISLAND ? [window.FIXED_ISLAND] : [];
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 65;
      const hits = raycaster.intersectObjects(targets, true);
      const aimPt = hits.length > 0 ? hits[0].point : raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 32);
      const startPos = player.root.position.clone().add(new THREE.Vector3(0, 1.48, 0));
      const dir = aimPt.sub(startPos);
      if (dir.lengthSq() < 0.01) camera.getWorldDirection(dir);
      return dir.normalize();
    }

    function spawnThrownGrenade(startPos, dir) {
      const mesh = createGrenadeMesh();
      mesh.position.copy(startPos);
      scene.add(mesh);
      activeGrenades.push({
        mesh, pos: startPos.clone(),
        vel: new THREE.Vector3(dir.x * GRENADE_SPEC.throwSpeed, Math.max(2.2, dir.y * GRENADE_SPEC.throwSpeed + GRENADE_SPEC.throwArc), dir.z * GRENADE_SPEC.throwSpeed),
        fuse: GRENADE_SPEC.fuse, spin: new THREE.Vector3(8 + Math.random() * 5, 4, 6)
      });
    }

    function detonateGrenade(pos) {
      const distToPlayer = pos.distanceTo(player.root.position);
      playCinematicExplosionSound(distToPlayer);
      if (distToPlayer < GRENADE_SPEC.radius * 1.4) {
        camShake = Math.max(camShake, (1.0 - Math.min(distToPlayer, GRENADE_SPEC.radius * 1.4) / (GRENADE_SPEC.radius * 1.4)) * 0.55);
      }

      blastLight.intensity = 14; blastLight.position.copy(pos).add(new THREE.Vector3(0, 0.8, 0)); fxList.push({ type: 'light', obj: blastLight, life: 0.22, maxLife: 0.22 });

      const fireSphere = new THREE.Mesh(BLAST_SPHERE_GEO, new THREE.MeshBasicMaterial({ color: 0xffb74d, transparent: true, opacity: 0.95, depthWrite: false }));
      fireSphere.position.copy(pos).add(new THREE.Vector3(0, 0.45, 0));
      scene.add(fireSphere);
      fxList.push({ type: 'fireball', obj: fireSphere, life: 0.42, maxLife: 0.42 });

      const ringMesh = new THREE.Mesh(BLAST_RING_GEO, new THREE.MeshBasicMaterial({ color: 0xfff3e0, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      ringMesh.position.copy(pos).add(new THREE.Vector3(0, 0.14, 0));
      scene.add(ringMesh);
      fxList.push({ type: 'shockwave', obj: ringMesh, life: 0.46, maxLife: 0.46, targetRadius: GRENADE_SPEC.radius });

      for (let s = 0; s < 14; s++) {
        const smoke = new THREE.Mesh(BLAST_SMOKE_GEO, new THREE.MeshBasicMaterial({ color: s % 3 === 0 ? 0x3b332b : 0x1e2229, transparent: true, opacity: 0.72, depthWrite: false }));
        const ang = (s / 14) * Math.PI * 2 + Math.random() * 0.4, rad = 0.4 + Math.random() * 2.2;
        smoke.position.copy(pos).add(new THREE.Vector3(Math.cos(ang) * rad, 0.4 + Math.random() * 1.1, Math.sin(ang) * rad));
        scene.add(smoke);
        fxList.push({ type: 'smoke', obj: smoke, life: 1.35 + Math.random() * 0.55, maxLife: 1.9, vel: new THREE.Vector3(Math.cos(ang) * (1.8 + Math.random() * 2.5), 2.4 + Math.random() * 2.6, Math.sin(ang) * (1.8 + Math.random() * 2.5)) });
      }

      for (let d = 0; d < 18; d++) {
        const spark = new THREE.Mesh(BLAST_SPARK_GEO, new THREE.MeshBasicMaterial({ color: d % 2 === 0 ? 0xff7043 : 0xffca28 }));
        spark.position.copy(pos).add(new THREE.Vector3(0, 0.35, 0));
        const a = Math.random() * Math.PI * 2, spd = 7 + Math.random() * 14;
        scene.add(spark);
        fxList.push({ type: 'debris', obj: spark, life: 0.65 + Math.random() * 0.35, maxLife: 1.0, vel: new THREE.Vector3(Math.cos(a) * spd, 5.5 + Math.random() * 8.5, Math.sin(a) * spd) });
      }

      const allTargets = Array.isArray(window.__DAMAGEABLE_TARGETS) ? [...window.__DAMAGEABLE_TARGETS] : [];
      scene.traverse(obj => {
        if (obj.userData && (typeof obj.userData.hp === 'number' || typeof obj.userData.durability === 'number' || typeof obj.userData.onDamage === 'function')) {
          if (!allTargets.includes(obj)) allTargets.push(obj);
        }
      });

      for (const t of allTargets) {
        if (t.alive === false) continue;
        const tPos = t.position ? t.position : (t.getWorldPosition ? t.getWorldPosition(new THREE.Vector3()) : null);
        if (!tPos) continue;
        const dist = pos.distanceTo(tPos);
        if (dist <= GRENADE_SPEC.radius) {
          const dmg = Math.max(1, Math.round(GRENADE_SPEC.dmg * Math.pow(1.0 - dist / GRENADE_SPEC.radius, 1.35)));
          if (typeof t.onDamage === 'function') t.onDamage(dmg, pos, 'grenade');
          else if (t.userData) {
            if (typeof t.userData.onDamage === 'function') t.userData.onDamage(dmg, pos, 'grenade');
            else if (typeof t.userData.hp === 'number') { t.userData.hp -= dmg; if (t.userData.hp <= 0 && t.parent) t.parent.remove(t); }
            else if (typeof t.userData.durability === 'number') { t.userData.durability -= dmg; if (t.userData.durability <= 0 && t.parent) t.parent.remove(t); }
          }
        }
      }

      if (distToPlayer < GRENADE_SPEC.radius && window.GAME_STATE) {
        const selfDmg = Math.round(GRENADE_SPEC.dmg * 0.65 * Math.pow(1.0 - distToPlayer / GRENADE_SPEC.radius, 1.45));
        if (selfDmg > 0) {
          window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - selfDmg); if(window.GAME_STATE.hp<=0){ if(window.triggerPlayerDeathScreen)window.triggerPlayerDeathScreen(player); window.GAME_STATE.hp=window.GAME_STATE.maxHp; if(window.GAME_UI_API&&window.GAME_UI_API.updateHpBar)window.GAME_UI_API.updateHpBar(); if(player&&player.root)player.root.position.set(0,(window.getTerrainHeight?window.getTerrainHeight(0,0):0)+0.1,4.2); }
          if (window.GAME_UI_API) window.GAME_UI_API.showToast(`Контузия от взрыва: -${selfDmg} HP`);
        }
      }
    }

    window.detonateGrenadeAt = detonateGrenade; window.fireLightningOrb = function(startPos, dir) { const grp = new THREE.Group(); const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: 0xe0f2fe })); const aura = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })); grp.add(core, aura); grp.position.copy(startPos); scene.add(grp); activeGrenades.push({ mesh: grp, pos: startPos.clone(), vel: dir.clone().normalize().multiplyScalar(58.0), fuse: 2.2, spin: new THREE.Vector3(18, 22, 16), isLightning: true }); }; window.throwPlayerGrenade = function() {
      const st = window.GAME_STATE;
      if (!st || throwAnimTimer > 0) return false;
      const gren = Array.isArray(st.items) ? st.items.find(i => i.type === 'grenade' && i.count > 0) : null;
      if (!gren) {
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('Нет гранат!');
        return false;
      }
      gren.count--;
      if (window.GAME_UI_API && window.GAME_UI_API.refreshHotbar) window.GAME_UI_API.refreshHotbar();
      throwAnimTimer = THROW_ANIM_DUR;
      grenadeReleased = false;
      pendingThrowDir = getThrowTargetDir();
      player.root.rotation.y = Math.atan2(pendingThrowDir.x, pendingThrowDir.z);
      return true;
    };

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyG' && !window.__GAME_PAUSED && !window.__UI_MODAL_OPEN) {
        e.preventDefault();
        window.throwPlayerGrenade();
      }
    });

    return function updateGrenades(dt) {
      window.__THROWING_GRENADE = throwAnimTimer > 0; if (throwAnimTimer > 0) {
        throwAnimTimer = Math.max(0, throwAnimTimer - dt);
        const elapsed = THROW_ANIM_DUR - throwAnimTimer;
        const p = elapsed / THROW_ANIM_DUR;

        const side = (window.__SHOULDER_SIDE || 1) > 0 ? 1 : -1;
        const freeArm = side > 0 ? player.armRPivot : player.armLPivot;
        const freeForearm = side > 0 ? player.forearmRPivot : player.forearmLPivot;

        if (freeArm) {
          let armPitch, elbowPitch;
          if (p < 0.45) {
            const k = p / 0.45;
            armPitch = 0.65 * k;
            elbowPitch = -1.45 * k;
          } else {
            const k = (p - 0.45) / 0.55;
            armPitch = 0.65 - 2.35 * Math.sin(k * Math.PI * 0.75);
            elbowPitch = -1.45 * (1.0 - k * 0.85);
          }
          freeArm.rotation.x = armPitch;
          freeArm.rotation.y = 0.18 * side;
          if (freeForearm) freeForearm.rotation.x = elbowPitch;

          if (!grenadeReleased && freeForearm) {
            handGrenadeMesh.visible = true;
            player.root.updateMatrixWorld(true);
            handGrenadeMesh.position.copy(freeForearm.localToWorld(new THREE.Vector3(0, -0.25, 0.02)));
          }
        }

        if (!grenadeReleased && elapsed >= THROW_RELEASE_T) {
          grenadeReleased = true;
          handGrenadeMesh.visible = false;
          const releasePos = handGrenadeMesh.position.lengthSq() > 0.01
            ? handGrenadeMesh.position.clone()
            : player.root.position.clone().add(new THREE.Vector3(0, 1.55, 0));
          spawnThrownGrenade(releasePos, pendingThrowDir || getThrowTargetDir());
        }
        if (throwAnimTimer === 0) handGrenadeMesh.visible = false;
      }

      for (let i = activeGrenades.length - 1; i >= 0; i--) {
        const gItem = activeGrenades[i];
        gItem.fuse -= dt;
        gItem.vel.y -= 19.5 * dt;
        const stepVec = gItem.vel.clone().multiplyScalar(dt);
        const stepDist = stepVec.length();
        if (stepDist > 0.001) {
          const stepDir = stepVec.clone().divideScalar(stepDist);
          const wallTargets = Array.isArray(window.__DAMAGEABLE_TARGETS)
            ? window.__DAMAGEABLE_TARGETS.filter(d => d.alive && d.mesh).map(d => d.mesh)
            : [];
          raycaster.set(gItem.pos, stepDir);
          raycaster.near = 0;
          raycaster.far = stepDist + 0.08;
          const wHits = raycaster.intersectObjects(wallTargets, true);
          if (wHits.length > 0 && wHits[0].face) {
            const wNorm = wHits[0].face.normal.clone().transformDirection(wHits[0].object.matrixWorld).normalize();
            gItem.pos.copy(wHits[0].point).addScaledVector(wNorm, 0.09);
            gItem.vel.reflect(wNorm).multiplyScalar(0.45);
          } else {
            gItem.pos.add(stepVec);
          }
        }
        gItem.mesh.rotation.x += gItem.spin.x * dt;
        gItem.mesh.rotation.z += gItem.spin.z * dt;
        if (gItem.mesh.userData.spark) gItem.mesh.userData.spark.visible = Math.sin(gItem.fuse * 38) > 0;

        const groundY = window.getTerrainHeight ? window.getTerrainHeight(gItem.pos.x, gItem.pos.z) + 0.06 : 0.06;
        if (gItem.pos.y <= groundY || (gItem.isLightning && gItem.vel.lengthSq() < 1600)) { if (gItem.isLightning) { gItem.fuse = 0; } 
          gItem.pos.y = groundY;
          if (Math.abs(gItem.vel.y) > 1.4) {
            gItem.vel.y = -gItem.vel.y * 0.38; gItem.vel.x *= 0.62; gItem.vel.z *= 0.62;
          } else {
            gItem.vel.y = 0; gItem.vel.x *= 0.85; gItem.vel.z *= 0.85;
          }
        }

        gItem.mesh.position.copy(gItem.pos);
        if (gItem.fuse <= 0) {
          scene.remove(gItem.mesh); detonateGrenade(gItem.pos); activeGrenades.splice(i, 1);
        }
      }

      for (let i = fxList.length - 1; i >= 0; i--) {
        const fx = fxList[i]; fx.life -= dt;
        const t = 1.0 - Math.max(0, fx.life / fx.maxLife);
        if (fx.type === 'light') fx.obj.intensity = 14 * (1.0 - t);
        else if (fx.type === 'fireball') { fx.obj.scale.setScalar(1.0 + Math.sin(t * Math.PI * 0.7) * 5.2); fx.obj.material.opacity = 0.95 * (1.0 - t); }
        else if (fx.type === 'shockwave') { const curR = 0.5 + t * fx.targetRadius; fx.obj.scale.set(curR, 1, curR); fx.obj.material.opacity = 0.85 * Math.pow(1.0 - t, 1.35); }
        else if (fx.type === 'smoke') { fx.obj.position.addScaledVector(fx.vel, dt); fx.vel.multiplyScalar(0.96); fx.obj.scale.addScalar(dt * 1.6); fx.obj.material.opacity = 0.72 * (1.0 - t); }
        else if (fx.type === 'debris') { fx.vel.y -= 22 * dt; fx.obj.position.addScaledVector(fx.vel, dt); fx.obj.rotation.x += 12 * dt; }
        if (fx.life <= 0) { if (fx.type === 'light') { fx.obj.intensity = 0; } else { scene.remove(fx.obj); if (fx.obj.material && fx.obj.material.transparent) fx.obj.material.dispose(); } fxList.splice(i, 1); }
      }

      if (camShake > 0.001) {
        camera.position.x += (Math.random() - 0.5) * camShake;
        camera.position.y += (Math.random() - 0.5) * camShake;
        camShake *= Math.pow(0.02, dt);
      }
    };
  };
})();









