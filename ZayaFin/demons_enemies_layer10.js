// =============================================================================
// [LAYER 10: ROUNDED ANATOMICAL DEMONS (3 CLASSES), BURROWS & 3-WAVE AI]
// =============================================================================
(function() {
  window.initDemonsLayer = function(scene, player) {
        const CHUNK_GEO = new THREE.DodecahedronGeometry(0.16, 0);
    const activeChunks = [];
    function spawnDemonBurstChunks(pos, kind) {
      const grp = new THREE.Group();
      const mainCol = kind === 'mage' ? 0x5821a8 : (kind === 'brute' ? 0x7f1d1d : 0xb91c1c);
      const cMat = new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.65 });
      const bMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45 });
      const list = [];
      const count = kind === 'brute' ? 18 : 13;
      for (let i = 0; i < count; i++) {
        const isHorn = (i < 3);
        const m = new THREE.Mesh(isHorn ? GEO.hornSeg1 : CHUNK_GEO, isHorn ? bMat : cMat);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.7, pos.y + 0.5 + Math.random() * 1.1, pos.z + (Math.random() - 0.5) * 0.7);
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        const sc = isHorn ? 0.9 : (0.65 + Math.random() * 0.95);
        m.scale.set(sc * 1.2, sc * 0.85, sc);
        grp.add(m);
        const a = Math.random() * Math.PI * 2, spd = 3.2 + Math.random() * 5.8;
        list.push({ mesh: m, vx: Math.cos(a) * spd, vy: 3.6 + Math.random() * 4.8, vz: Math.sin(a) * spd, rx: (Math.random() - 0.5) * 12 });
      }
      scene.add(grp);
      activeChunks.push({ grp, list, age: 0 });
      if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(grp, { duration: 4.5, blinkStart: 2.6 });
    }
        // Универсальный ИИ-навигатор для всех мобов: приоритет — спокойный обход домов/препятствий; при тупике — разрушение стены
    window.steerMobWithAvoidanceAndBreak = function(mobState, pos, goalX, goalZ, speed, sepX, sepZ, dt) {
      const dx = goalX - pos.x, dz = goalZ - pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const baseAng = Math.atan2(dx, dz);
      const cols = window.getNearbyColliders ? window.getNearbyColliders(pos.x, pos.z) : (window.WORLD_COLLIDERS || []);
      const mobR = (mobState.col && mobState.col.r) ? mobState.col.r : 0.48;

      function isAngleClear(ang, checkDist) {
        const sx = Math.sin(ang), sz = Math.cos(ang);
        for (let step = 0.85; step <= checkDist; step += 0.85) {
          const px = pos.x + sx * step, pz = pos.z + sz * step;
          for (let i = 0; i < cols.length; i++) {
            const c = cols[i];
            if (!c || c === mobState.col) continue;
            if (pos.y >= (c.topY || 2.0) - 0.15) continue;
            const md = (c.r || 0.4) + mobR + 0.12;
            const cdx = px - c.x, cdz = pz - c.z;
            if (cdx * cdx + cdz * cdz < md * md) return false;
          }
        }
        return true;
      }

      // Проверяем углы веером: 0°, ±28°, ±58°, ±92°, ±128° (приоритет плавному обходу домов)
      const candOffsets = [0, 0.48, -0.48, 1.02, -1.02, 1.60, -1.60, 2.25, -2.25];
      let chosenAng = null;
      for (let i = 0; i < candOffsets.length; i++) {
        const testAng = baseAng + candOffsets[i];
        if (isAngleClear(testAng, 2.6)) { chosenAng = testAng; break; }
      }

      const prevX = pos.x, prevZ = pos.z;
      if (chosenAng !== null) {
        pos.x += (Math.sin(chosenAng) * speed + sepX) * dt;
        pos.z += (Math.cos(chosenAng) * speed + sepZ) * dt;
      } else {
        // Все углы перекрыты — идём прямо и готовимся разнести стену
        pos.x += (Math.sin(baseAng) * speed * 0.5 + sepX) * dt;
        pos.z += (Math.cos(baseAng) * speed * 0.5 + sepZ) * dt;
      }

      // Жёсткое выталкивание из оставшихся коллайдеров (чтобы не проходить сквозь неразрушимые объекты)
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (!c || c === mobState.col) continue;
        if (pos.y >= (c.topY || 2.0) - 0.15) continue;
        const cdx = pos.x - c.x, cdz = pos.z - c.z;
        const md = (c.r || 0.4) + mobR, dSq = cdx * cdx + cdz * cdz;
        if (dSq < md * md && dSq > 0.00001) {
          const d = Math.sqrt(dSq), push = (md - d) / d;
          pos.x += cdx * push;
          pos.z += cdz * push;
        }
      }

      // Если моб упёрся в разрушаемую стену/ящик и стоит почти на месте > 1.1с — он ломает препятствие и проходит сквозь него!
      const moved = Math.hypot(pos.x - prevX, pos.z - prevZ);
      if (moved < speed * dt * 0.28 || chosenAng === null) {
        mobState.stuckTimer = (mobState.stuckTimer || 0) + dt;
        if (mobState.stuckTimer >= 1.15) {
          mobState.stuckTimer = 0;
          if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
            const smashPt = new THREE.Vector3(pos.x + Math.sin(baseAng) * 1.4, pos.y + 1.1, pos.z + Math.cos(baseAng) * 1.4);
            const list = window.__DAMAGEABLE_TARGETS.slice();
            for (let i = 0; i < list.length; i++) {
              const t = list[i];
              if (!t || !t.alive || !t.position || t.mesh === mobState.rig.root) continue;
              if (smashPt.distanceTo(t.position) <= 4.6 && typeof t.onDamage === 'function') {
                t.onDamage(220, smashPt, 'grenade');
              }
            }
          }
        }
      } else {
        mobState.stuckTimer = Math.max(0, (mobState.stuckTimer || 0) - dt * 0.5);
      }
    };
    const activeDemons = [];
    const activeFireballs = [];
    const activeBurrows = [];

    const GEO = {
      hornSeg1: new THREE.ConeGeometry(0.052, 0.24, 10),
      hornSeg2: new THREE.ConeGeometry(0.036, 0.26, 10),
      clawCone: new THREE.ConeGeometry(0.018, 0.14, 7),
      eyeSph:   new THREE.SphereGeometry(0.030, 8, 8),
      jointSph: new THREE.SphereGeometry(0.085, 10, 8),
      tailSeg:  new THREE.CylinderGeometry(0.016, 0.030, 0.34, 8),
      tailTip:  new THREE.ConeGeometry(0.055, 0.16, 6),
      fbCore:   new THREE.SphereGeometry(0.20, 12, 10),
      fbHalo:   new THREE.SphereGeometry(0.36, 12, 10)
    };

    const MAT_SHARED = {
      hornBone:   new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.42, metalness: 0.25 }),
      clawMat:    new THREE.MeshStandardMaterial({ color: 0x090a0f, roughness: 0.30 }),
      eyeGlow:    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      mageEye:    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      fireCore:   new THREE.MeshBasicMaterial({ color: 0xffedd5 }),
      fireOuter:  new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.86 }),
      burrowRim:  new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.95 }),
      burrowHole: new THREE.MeshBasicMaterial({ color: 0x09090b })
    };

    // Округлённая органическая 3D-модель чёрта (без квадратных блоков!)
    function buildDemonRig(kind) {
      const root = new THREE.Group();
      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const isImp = (kind === 'imp');
      const isMage = (kind === 'mage');
      const isBrute = (kind === 'brute');

      // Индивидуальный материал кожи на каждого чёрта (исключает общее затухание живых врагов)
      const skinColor = isImp ? 0xa31d1d : (isMage ? 0x5821a8 : 0x7f1d1d);
      const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.58 });
      const scale = isImp ? 0.88 : (isMage ? 1.12 : 1.42);
      bodyPivot.scale.setScalar(scale);

      // Округлый таз и мускулистый торс (CapsuleGeometry / сферы)
      const torsoR = isBrute ? 0.38 : (isMage ? 0.19 : 0.23);
      const torsoH = isBrute ? 0.52 : (isMage ? 0.62 : 0.42);
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(torsoR * 0.92, 12, 10), skinMat);
      pelvis.scale.set(1.05, 0.72, 0.82);
      pelvis.position.y = 0.82;
      bodyPivot.add(pelvis);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(torsoR, torsoH, 8, 14), skinMat);
      torso.scale.set(1.12, 1.0, isBrute ? 0.88 : 0.76);
      torso.position.y = 0.86 + torsoH * 0.65;
      torso.castShadow = true;
      bodyPivot.add(torso);

      // Округлые грудные мышцы / наплечные рога
      [-1, 1].forEach(s => {
        const pec = new THREE.Mesh(new THREE.SphereGeometry(torsoR * 0.55, 10, 8), skinMat);
        pec.position.set(s * torsoR * 0.48, 0.92 + torsoH * 0.85, torsoR * 0.46);
        bodyPivot.add(pec);

        const spike = new THREE.Mesh(GEO.hornSeg1, MAT_SHARED.hornBone);
        spike.position.set(s * (torsoR * 1.15), 0.95 + torsoH * 1.05, 0);
        spike.rotation.z = -s * 0.78;
        bodyPivot.add(spike);
      });

      if (isMage) {
        const robeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.85 });
        const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.44, 0.92, 14), robeMat);
        robe.position.y = 0.52;
        bodyPivot.add(robe);
      }

      // Округлая демоническая голова, подвижная челюсть с клыками и 4 изогнутых сегмента рогов
      const headY = 0.92 + torsoH * 1.25 + 0.16;
      const headPivot = new THREE.Group();
      headPivot.position.set(0, headY, 0.05);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(isBrute ? 0.22 : 0.17, 12, 10), skinMat);
      cranium.scale.set(0.95, 1.08, 1.12);
      headPivot.add(cranium);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(isBrute ? 0.14 : 0.11, 10, 8), skinMat);
      snout.scale.set(1.0, 0.75, 1.25);
      snout.position.set(0, -0.04, 0.13);
      headPivot.add(snout);

      // Подвижная нижняя челюсть с белыми клыками
      const jawPivot = new THREE.Group();
      jawPivot.position.set(0, -0.08, 0.04);
      const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(isBrute ? 0.065 : 0.05, 0.11, 6, 8), skinMat);
      jaw.rotation.x = Math.PI * 0.5;
      jaw.position.set(0, 0, 0.09);
      jawPivot.add(jaw);
      [-0.055, 0.055].forEach(fx => {
        const fang = new THREE.Mesh(GEO.clawCone, MAT_SHARED.hornBone);
        fang.scale.setScalar(0.6);
        fang.position.set(fx, 0.045, 0.15);
        jawPivot.add(fang);
      });
      headPivot.add(jawPivot);

      const eMat = isMage ? MAT_SHARED.mageEye : MAT_SHARED.eyeGlow;
      [-0.075, 0.075].forEach(ex => {
        const eye = new THREE.Mesh(GEO.eyeSph, eMat);
        eye.position.set(ex, 0.03, 0.17);
        headPivot.add(eye);
      });

      [-1, 1].forEach(s => {
        const h1 = new THREE.Mesh(GEO.hornSeg1, MAT_SHARED.hornBone);
        h1.position.set(s * 0.13, 0.16, -0.02);
        h1.rotation.set(-0.30, 0, -s * 0.52);
        const h2 = new THREE.Mesh(GEO.hornSeg2, MAT_SHARED.hornBone);
        h2.position.set(s * 0.22, 0.31, -0.09);
        h2.rotation.set(0.32, 0, -s * 0.14);
        headPivot.add(h1, h2);
      });
      bodyPivot.add(headPivot);

      // Округлые руки с плечевым суставом, предплечьем и 3 когтями
      const armLPivot = new THREE.Group(); armLPivot.position.set(-(torsoR * 1.15), 0.90 + torsoH * 1.05, 0);
      const armRPivot = new THREE.Group(); armRPivot.position.set(torsoR * 1.15, 0.90 + torsoH * 1.05, 0);
      [armLPivot, armRPivot].forEach(ap => {
        const shoulder = new THREE.Mesh(GEO.jointSph, skinMat);
        shoulder.scale.setScalar(isBrute ? 1.35 : 0.95);
        ap.add(shoulder);

        const armCap = new THREE.Mesh(new THREE.CapsuleGeometry(isBrute ? 0.095 : 0.06, 0.52, 6, 10), skinMat);
        armCap.position.y = -0.32;
        ap.add(armCap);

        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(GEO.clawCone, MAT_SHARED.clawMat);
          claw.position.set(c * 0.032, -0.64, 0.03);
          claw.rotation.x = Math.PI + 0.28;
          ap.add(claw);
        }
        if (isMage) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), MAT_SHARED.fireOuter);
          orb.position.y = -0.64;
          ap.add(orb);
        }
      });
      bodyPivot.add(armLPivot, armRPivot);

      // Округлые мускулистые ноги с копытами
      const legLPivot = new THREE.Group(); legLPivot.position.set(-torsoR * 0.52, 0.78, 0);
      const legRPivot = new THREE.Group(); legRPivot.position.set(torsoR * 0.52, 0.78, 0);
      [legLPivot, legRPivot].forEach(lp => {
        const legCap = new THREE.Mesh(new THREE.CapsuleGeometry(isBrute ? 0.115 : 0.072, 0.58, 6, 10), skinMat);
        legCap.position.y = -0.36;
        lp.add(legCap);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(isBrute ? 0.09 : 0.06, isBrute ? 0.11 : 0.075, 0.12, 8), MAT_SHARED.clawMat);
        hoof.position.set(0, -0.72, 0.02);
        lp.add(hoof);
      });
      bodyPivot.add(legLPivot, legRPivot);

      // Гибкий хвост с острым наконечником
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.84, -torsoR * 0.78);
      const t1 = new THREE.Mesh(GEO.tailSeg, skinMat); t1.position.set(0, -0.07, -0.15); t1.rotation.x = -1.1;
      const t2 = new THREE.Mesh(GEO.tailSeg, skinMat); t2.position.set(0, -0.01, -0.41); t2.rotation.x = -1.65;
      const tip = new THREE.Mesh(GEO.tailTip, MAT_SHARED.hornBone); tip.position.set(0, 0.05, -0.62); tip.rotation.x = -Math.PI * 0.5;
      tailPivot.add(t1, t2, tip);
      bodyPivot.add(tailPivot);

      return { root, bodyPivot, headPivot, jawPivot, armLPivot, armRPivot, legLPivot, legRPivot, tailPivot, scale };
    }
    function createBurrow(bx, bz) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(bx, bz) : 0;
      const bRoot = new THREE.Group();
      bRoot.position.set(bx, gy, bz);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.45, 10, 20), MAT_SHARED.burrowRim);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.14;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.35, 20), MAT_SHARED.burrowHole);
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.06;
      bRoot.add(rim, hole);

      if (window.LocationManager) window.LocationManager.registerObject(bRoot); else scene.add(bRoot);
      activeBurrows.push(bRoot);
      setTimeout(() => {
        if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(bRoot, { duration: 4.5, blinkStart: 2.8 });
      }, 18000);
    }

    function damagePlayer(amount, pushDir, pushPower = 1.4) {
      if (!window.GAME_STATE || !window.GAME_UI_API) return;
      window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - amount);
      window.GAME_UI_API.updateHpBar();
      if (pushDir && player && player.root) {
        player.root.position.x += pushDir.x * pushPower;
        player.root.position.z += pushDir.z * pushPower;
      }
      if (window.GAME_STATE.hp <= 0) {
        window.GAME_UI_API.showToast('Вы повержены чертями! Возрождение у костра...');
        window.GAME_STATE.hp = window.GAME_STATE.maxHp;
        window.GAME_UI_API.updateHpBar();
        if (player && player.root) player.root.position.set(0, (window.getTerrainHeight ? window.getTerrainHeight(0, 0) : 0) + 0.1, 0);
      }
    }

    const fbRay = new THREE.Raycaster();
    function spawnFireball(startPos, targetPos) {
      const grp = new THREE.Group(); grp.position.copy(startPos);
      const core = new THREE.Mesh(GEO.fbCore, MAT_SHARED.fireCore);
      const halo = new THREE.Mesh(GEO.fbHalo, MAT_SHARED.fireOuter);
      grp.add(core, halo); scene.add(grp);
      // Летит прямо в точку, где игрок стоял при касте (без самонаведения — можно легко отойти в сторону!)
      const dir = targetPos.clone().sub(startPos).normalize();
      activeFireballs.push({ mesh: grp, halo, vel: dir.multiplyScalar(10.5), life: 6.0 });
    }

    let waveState = { active: false, currentWave: 0, totalWaves: 3, breakTimer: 0 };

    function spawnSingleDemon(kind, sx, sz, flankAngle) {
      const rig = buildDemonRig(kind);
      const gy = window.getTerrainHeight ? window.getTerrainHeight(sx, sz) : 0;
      rig.root.position.set(sx, gy - 1.35, sz);

      const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x090a0f, side: THREE.DoubleSide }));
      const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
      hpFill.position.z = 0.005;
      const hpBar = new THREE.Group();
      hpBar.position.y = (kind === 'brute' ? 2.95 : (kind === 'mage' ? 2.55 : 2.05));
      hpBar.add(hpBg, hpFill);
      rig.root.add(hpBar);

      if (window.LocationManager) window.LocationManager.registerObject(rig.root); else scene.add(rig.root);

      // Не сквозной коллайдер для каждого чёрта (обновляется каждый кадр по его позиции)
      const colRadius = kind === 'brute' ? 0.72 : (kind === 'mage' ? 0.48 : 0.42);
      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x: sx, z: sz, r: colRadius, topY: gy + 2.4 }) : null;

      const maxHp = kind === 'brute' ? 360 : (kind === 'mage' ? 130 : 90);
      const demon = {
        kind, rig, hpBar, hpFill, col, flankAngle,
        hp: maxHp, maxHp, alive: true,
        emergeDur: 1.85, emergeTimer: 1.85,
        vy: 0, onGround: true, walkPhase: Math.random() * 6.28,
        actionCooldown: 1.0 + Math.random() * 1.2,
        attackAnim: 0, chargeState: 'idle', chargeTimer: 0, chargeDir: new THREE.Vector3(), chargeHitDone: false
      };

      const dmgTarget = {
        alive: true, isNpc: true, mesh: rig.root, position: rig.root.position,
        onDamage(dmg) {
          if (!demon.alive) return;
          demon.hp -= dmg;
          const pct = Math.max(0, demon.hp / demon.maxHp);
          demon.hpFill.scale.x = Math.max(0.001, pct);
          demon.hpFill.position.x = -(1.04 * (1 - pct)) * 0.5;

          if (demon.hp <= 0) {
            demon.alive = false;
            dmgTarget.alive = false;
            demon.hpBar.visible = false;
            if (demon.col && window.removeDynamicCollider) { window.removeDynamicCollider(demon.col); demon.col = null; }
            demon.rig.bodyPivot.rotation.x = Math.PI * 0.48;
            demon.rig.bodyPivot.position.y = 0.25;

            // С каждого чёрта выпадают деньги и аптечки!
            if (window.spawnWorldLoot) {
              const rx = demon.rig.root.position.x, rz = demon.rig.root.position.z;
              const cashAmt = kind === 'brute' ? 350 : (kind === 'mage' ? 220 : 140);
              window.spawnWorldLoot(rx - 0.35, rz, { id: 'cash_' + Math.random(), type: 'money', icon: '💵', name: 'Купюры', amount: cashAmt });
              if (kind === 'brute' || Math.random() < 0.55) {
                window.spawnWorldLoot(rx + 0.4, rz + 0.2, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 });
              }
            }

            if (window.scheduleFadeAndDispose) {
              window.scheduleFadeAndDispose(rig.root, { duration: 5.0, blinkStart: 3.0 });
            }
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgTarget);
      activeDemons.push(demon);
    }

    function launchWaveNumber(wNum) {
      waveState.currentWave = wNum;
      waveState.breakTimer = 0;
      if (window.GAME_UI_API) {
        window.GAME_UI_API.showToast('😈 Волна ' + wNum + ' из ' + waveState.totalWaves + '! Черти выползают из нор вдалеке!');
      }
      // Чем выше волна, тем больше нор и чертей
      const burrowCount = wNum === 1 ? 2 : (wNum === 2 ? 3 : 4);
      for (let b = 0; b < burrowCount; b++) {
        const ang = (b / burrowCount) * Math.PI * 2 + wNum * 0.55;
        const dist = 66 + (b % 2) * 6;
        const bx = Math.cos(ang) * dist, bz = Math.sin(ang) * dist;
        createBurrow(bx, bz);

        // Расставляем чертей вокруг норы с индивидуальными углами окружения (flankAngle)
        spawnSingleDemon('imp', bx + 1.4, bz, ang - 0.5);
        spawnSingleDemon('imp', bx - 1.4, bz + 1.1, ang + 0.5);
        if (wNum >= 2 || b === 0) spawnSingleDemon('mage', bx, bz - 1.5, ang + 0.2);
        if (wNum >= 2 && b % 2 === 0) spawnSingleDemon('brute', bx + 0.8, bz + 1.6, ang - 0.25);
        if (wNum === 3) {
          spawnSingleDemon('imp', bx - 1.6, bz - 1.0, ang + 0.85);
          if (b === 1) spawnSingleDemon('brute', bx - 0.9, bz + 1.8, ang - 0.85);
        }
      }
    }

    window.spawnDemonWave = function() {
      const aliveCnt = activeDemons.filter(d => d.alive).length;
      if (aliveCnt > 0 || waveState.breakTimer > 0) {
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('Бой уже идёт! Волна ' + waveState.currentWave + '/' + waveState.totalWaves);
        return;
      }
      waveState.active = true; if (window.spawnVikingSwordTent) window.spawnVikingSwordTent();
      launchWaveNumber(1);
    };
    return function updateDemons(dt, elapsed) {
      if (!player || !player.root) return;
      for (let i = activeChunks.length - 1; i >= 0; i--) {
        const c = activeChunks[i]; c.age += dt;
        if (c.age >= 4.5 || !c.grp.parent) { activeChunks.splice(i, 1); continue; }
        for (let j = 0; j < c.list.length; j++) {
          const p = c.list[j]; p.vy -= 17.5 * dt;
          p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += p.rx * dt;
          const gy = (window.getTerrainHeight ? window.getTerrainHeight(p.mesh.position.x, p.mesh.position.z) : 0) + 0.08;
          if (p.mesh.position.y < gy) { p.mesh.position.y = gy; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.6; p.vz *= 0.6; }
        }
      }
      const pPos = player.root.position;

      if (waveState.active) {
        const aliveCnt = activeDemons.filter(d => d.alive).length;
        if (aliveCnt === 0 && waveState.breakTimer === 0) {
          if (waveState.currentWave < waveState.totalWaves) {
            waveState.breakTimer = 16.0;
            if (window.GAME_UI_API) window.GAME_UI_API.showToast('✨ Волна ' + waveState.currentWave + ' отбита! 16 сек на сбор лута и подготовку...');
          } else {
            waveState.active = false;
            if (window.GAME_UI_API) window.GAME_UI_API.showToast('🏆 Все 3 волны чертей разгромлены!');
          }
        } else if (waveState.breakTimer > 0) {
          waveState.breakTimer -= dt;
          if (waveState.breakTimer <= 0) { waveState.breakTimer = 0; launchWaveNumber(waveState.currentWave + 1); }
        }
      }

      for (let i = activeFireballs.length - 1; i >= 0; i--) {
        const fb = activeFireballs[i]; fb.life -= dt;
        const step = fb.vel.clone().multiplyScalar(dt), stepLen = step.length();
        let hitBuilding = false;
        if (stepLen > 0.001 && Array.isArray(window.__DAMAGEABLE_TARGETS)) {
          const wallMeshes = window.__DAMAGEABLE_TARGETS.filter(t => t.alive && t.mesh && !activeDemons.some(dm => dm.rig.root === t.mesh)).map(t => t.mesh);
          fbRay.set(fb.mesh.position, step.clone().divideScalar(stepLen));
          fbRay.near = 0; fbRay.far = stepLen + 0.15;
          const hits = fbRay.intersectObjects(wallMeshes, true);
          if (hits.length > 0) {
            hitBuilding = true;
            const hitObj = hits[0].object;
            for (const t of window.__DAMAGEABLE_TARGETS) {
              if (!t.alive || !t.mesh) continue;
              let cur = hitObj, matched = false;
              while (cur) { if (cur === t.mesh) { matched = true; break; } cur = cur.parent; }
              if (matched && typeof t.onDamage === 'function') { t.onDamage(220, hits[0].point, 'grenade'); break; }
            }
          }
        }
        fb.mesh.position.add(step);
        fb.halo.scale.setScalar(0.95 + Math.sin(elapsed * 22 + i) * 0.18);
        const gy = window.getTerrainHeight ? window.getTerrainHeight(fb.mesh.position.x, fb.mesh.position.z) : 0;
        const hitPlayer = fb.mesh.position.distanceTo(pPos.clone().add(new THREE.Vector3(0, 1.1, 0))) < 0.82;
        if (hitPlayer) {
          damagePlayer(32, fb.vel.clone().normalize(), 1.6);
          if (window.GAME_UI_API) window.GAME_UI_API.showToast('🔥 Попадание фаерболом! (-32 HP)');
        }
        if (hitPlayer || hitBuilding || fb.life <= 0 || fb.mesh.position.y <= gy + 0.1) { scene.remove(fb.mesh); activeFireballs.splice(i, 1); }
      }

      for (let i = activeDemons.length - 1; i >= 0; i--) {
        const d = activeDemons[i];
        if (!d.rig.root.parent) { activeDemons.splice(i, 1); continue; }
        if (!d.alive) continue;

        const pos = d.rig.root.position;
        if (d.col) { d.col.x = pos.x; d.col.z = pos.z; }
        d.hpBar.lookAt(pPos.x, pos.y + 2.5, pPos.z);
        const gy = window.getTerrainHeight ? window.getTerrainHeight(pos.x, pos.z) : 0;

        if (d.emergeTimer > 0) {
          d.emergeTimer = Math.max(0, d.emergeTimer - dt);
          const prog = 1.0 - (d.emergeTimer / d.emergeDur);
          pos.y = gy - (1.0 - prog) * 1.35;
          d.rig.bodyPivot.rotation.x = (1.0 - prog) * 0.45;
          d.walkPhase += dt * 10;
          d.rig.armLPivot.rotation.x = -0.8 + Math.sin(d.walkPhase) * 0.45;
          d.rig.armRPivot.rotation.x = -0.8 - Math.sin(d.walkPhase) * 0.45;
          continue;
        }

        let sepX = 0, sepZ = 0;
        for (let j = 0; j < activeDemons.length; j++) {
          if (i === j || !activeDemons[j].alive) continue;
          const other = activeDemons[j].rig.root.position;
          const dx = pos.x - other.x, dz = pos.z - other.z, dd = Math.hypot(dx, dz);
          if (dd > 0.01 && dd < 2.6) { const push = (2.6 - dd) / 2.6; sepX += (dx / dd) * push * 3.8; sepZ += (dz / dd) * push * 3.8; }
        }

        const rawDist = Math.hypot(pPos.x - pos.x, pPos.z - pos.z) || 0.001;
        const flankRadius = rawDist > 6.5 ? Math.min(5.5, rawDist * 0.35) : 0;
        const goalX = pPos.x + Math.cos(d.flankAngle) * flankRadius, goalZ = pPos.z + Math.sin(d.flankAngle) * flankRadius;
        const toGoalX = goalX - pos.x, toGoalZ = goalZ - pos.z, goalDist = Math.hypot(toGoalX, toGoalZ) || 0.001;
        const moveDirX = toGoalX / goalDist, moveDirZ = toGoalZ / goalDist;
        const directDir = new THREE.Vector3((pPos.x - pos.x) / rawDist, 0, (pPos.z - pos.z) / rawDist);
        d.actionCooldown = Math.max(0, d.actionCooldown - dt);
        d.rig.tailPivot.rotation.y = Math.sin(elapsed * 6.5 + i) * 0.38;
        if (!d.onGround) { d.vy -= 17.5 * dt; pos.y += d.vy * dt; if (pos.y <= gy) { pos.y = gy; d.vy = 0; d.onGround = true; } } else pos.y = gy;
        if (d.kind === 'imp') {
          d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
          if (!d.onGround) {
            pos.x += d.chargeDir.x * 10.2 * dt; pos.z += d.chargeDir.z * 10.2 * dt;
            d.rig.bodyPivot.rotation.x = 0.58; d.rig.jawPivot.rotation.x = 0.55;
            d.rig.armLPivot.rotation.x = -2.1; d.rig.armRPivot.rotation.x = -2.1;
            d.rig.legLPivot.rotation.x = 0.65; d.rig.legRPivot.rotation.x = 0.65;
          } else {
            d.rig.bodyPivot.rotation.x *= 0.82;
            if (rawDist > 1.85) {
              window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 3.1, sepX, sepZ, dt);
              if (rawDist > 4.5 && rawDist < 10.5 && d.actionCooldown <= 0) {
                d.vy = 6.2; d.onGround = false; d.actionCooldown = 2.6; d.chargeDir.copy(directDir);
              }
            } else if (d.actionCooldown <= 0) { d.attackAnim = 0.48; d.actionCooldown = 1.15; damagePlayer(14, directDir, 0.9); }

            d.walkPhase += dt * 8.5;
            d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.55; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.55;
            if (d.attackAnim > 0) {
              d.attackAnim = Math.max(0, d.attackAnim - dt);
              const p = 1.0 - (d.attackAnim / 0.48), slash = Math.sin(p * Math.PI);
              d.rig.bodyPivot.rotation.x = slash * 0.35; d.rig.jawPivot.rotation.x = slash * 0.78;
              d.rig.armLPivot.rotation.x = -2.2 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
              d.rig.armRPivot.rotation.x = -2.2 * Math.sin(Math.max(0, (p - 0.25) * 1.35) * Math.PI);
            } else {
              d.rig.jawPivot.rotation.x = 0.08;
              d.rig.armLPivot.rotation.x = -0.25 + Math.cos(d.walkPhase) * 0.32; d.rig.armRPivot.rotation.x = -0.25 - Math.cos(d.walkPhase) * 0.32;
            }
          }
        } else if (d.kind === 'mage') {
          d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
          if (rawDist > 18.0) { window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 2.8, sepX, sepZ, dt); }
          else if (rawDist < 11.5) { pos.x += (-directDir.x * 2.4 + sepX) * dt; pos.z += (-directDir.z * 2.4 + sepZ) * dt; }
          else { pos.x += sepX * dt; pos.z += sepZ * dt; }
          d.walkPhase += dt * 6.5;
          d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.35; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.35;

          if (rawDist < 27.0 && d.actionCooldown <= 0) {
            d.attackAnim = 0.65; d.actionCooldown = 3.1;
            spawnFireball(pos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(directDir, 0.75), pPos.clone().add(new THREE.Vector3(0, 1.15, 0)));
          }
          if (d.attackAnim > 0) {
            d.attackAnim = Math.max(0, d.attackAnim - dt);
            const lift = Math.sin((d.attackAnim / 0.65) * Math.PI) * 2.3;
            d.rig.armLPivot.rotation.x = -lift; d.rig.armRPivot.rotation.x = -lift;
          } else {
            d.rig.armLPivot.rotation.x = -0.35 + Math.sin(elapsed * 3) * 0.15; d.rig.armRPivot.rotation.x = -0.35 - Math.sin(elapsed * 3) * 0.15;
          }
        } else if (d.kind === 'brute') {
          if (d.chargeState === 'idle') {
            d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
            d.rig.bodyPivot.rotation.x *= 0.85; d.rig.bodyPivot.position.y *= 0.85;
            if (rawDist > 14.0) {
              window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 2.5, sepX, sepZ, dt);
              d.walkPhase += dt * 5.8;
              d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.42; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.42;
            } else if (d.actionCooldown <= 0) { d.chargeState = 'windup'; d.chargeTimer = 0.85; d.chargeDir.copy(directDir); }
          } else if (d.chargeState === 'windup') {
            d.chargeTimer -= dt; d.rig.bodyPivot.rotation.x = 0.30;
            d.rig.armLPivot.rotation.x = -1.2; d.rig.armRPivot.rotation.x = -1.2;
            if (d.chargeTimer <= 0) { d.chargeState = 'charging'; d.chargeTimer = 1.15; d.chargeHitDone = false; }
          } else if (d.chargeState === 'charging') {
            d.chargeTimer -= dt; pos.x += d.chargeDir.x * 13.5 * dt; pos.z += d.chargeDir.z * 13.5 * dt;
            if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
              const list = window.__DAMAGEABLE_TARGETS.slice();
              for (let w = 0; w < list.length; w++) {
                const t = list[w];
                if (!t || !t.alive || !t.position || t.mesh === d.rig.root) continue;
                if (pos.distanceTo(t.position) <= 4.4 && typeof t.onDamage === 'function') {
                  t.onDamage(240, pos, 'grenade');
                }
              }
            }
            d.rig.bodyPivot.rotation.x = 0.46; d.walkPhase += dt * 20;
            d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.85; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.85;
            if (!d.chargeHitDone && rawDist < 2.05) {
              d.chargeHitDone = true; damagePlayer(42, d.chargeDir, 3.2);
              if (window.GAME_UI_API) window.GAME_UI_API.showToast('💥 Толстый чёрт сбил вас с ног! (-42 HP)');
            }
            if (d.chargeTimer <= 0) { d.chargeState = 'fallen'; d.chargeTimer = 3.0; }
          } else if (d.chargeState === 'fallen') {
            d.chargeTimer -= dt;
            const standT = d.chargeTimer < 0.8 ? (1.0 - d.chargeTimer / 0.8) : 0.0;
            d.rig.bodyPivot.rotation.x = (1.0 - standT) * (Math.PI * 0.47); d.rig.bodyPivot.position.y = (1.0 - standT) * 0.36;
            if (d.chargeTimer <= 0) { d.chargeState = 'idle'; d.actionCooldown = 1.6; }
          }
        }
      }
    };
  };
})();




