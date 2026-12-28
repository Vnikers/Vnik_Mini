// =============================================================================
// [LAYER 11: VIKING BROADSWORD TENT, 5000$ RACK UPGRADE & 5M DASH-CLEAVE]
// =============================================================================
(function() {
  // 1. Детализированная 3D-модель большого блестящего меча викингов с отражением и бликами
  window.buildVikingSword3D = function(forRack) {
    const grp = new THREE.Group();

    // Зеркальная полированная сталь с бликом
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x1e293b,
      emissiveIntensity: 0.22,
      metalness: 0.96,
      roughness: 0.08
    });
    const fullerMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.90,
      roughness: 0.18
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x451a03,
      emissiveIntensity: 0.18,
      metalness: 0.85,
      roughness: 0.25
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x3b1f10,
      roughness: 0.82
    });

    // Рукоять, обмотанная кожей + золотые кольца + массивное навершие викингов
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.24, 10), gripMat);
    grip.position.y = -0.14;
    grp.add(grip);

    [-0.08, -0.14, -0.20].forEach(ry => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 6, 12), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      grp.add(ring);
    });

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), goldMat);
    pommel.scale.set(1.35, 0.85, 0.75);
    pommel.position.y = -0.28;
    grp.add(pommel);

    // Изогнутая гарда викингов с узором
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.036, 0.055), goldMat);
    guard.position.y = -0.01;
    grp.add(guard);

    [-1, 1].forEach(s => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 7), goldMat);
      horn.position.set(s * 0.14, 0.015, 0);
      horn.rotation.z = -s * 0.55;
      grp.add(horn);
    });

    // Широкое длинное зеркальное лезвие (1.18 м) + кровосток (дол) + остриё
    const bladeLen = 1.05;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.095, bladeLen, 0.014), bladeMat);
    blade.position.y = bladeLen * 0.5 + 0.01;
    blade.castShadow = true;
    grp.add(blade);

    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.032, bladeLen * 0.82, 0.018), fullerMat);
    fuller.position.y = bladeLen * 0.46 + 0.01;
    grp.add(fuller);

    const tipGeo = new THREE.ConeGeometry(0.052, 0.18, 4);
    tipGeo.rotateY(Math.PI * 0.25);
    tipGeo.scale(1.3, 1.0, 0.22);
    const tip = new THREE.Mesh(tipGeo, bladeMat);
    tip.position.y = bladeLen + 0.095;
    grp.add(tip);

    // Если меч в руке героя — наклоняем клинок вперёд как боевое оружие
    if (!forRack) { grp.rotation.set(1.05, 0, 0); grp.position.set(0, 0.02, 0.06); }
    grp.userData.bladeMat = bladeMat;
    return grp;
  };

  window.initVikingSwordLayer = function(scene, player, camera) {
    // Регистрируем SVG-иконку меча викингов для рюкзака и нижней панели
    if (window.ITEM_ICONS_SVG) {
      window.ITEM_ICONS_SVG.viking_sword = `<svg viewBox="0 0 32 32" width="20" height="20"><path d="M25 4l3 3-14 14-3-3L25 4z" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/><path d="M24 6L13 17" stroke="#ffffff" stroke-width="1.4" opacity="0.8"/><path d="M8 17l7 7-2 2-7-7 2-2z" fill="#d97706" stroke="#78350f" stroke-width="1"/><path d="M5 24l3 3-2.5 2.5-3-3L5 24z" fill="#78350f"/><circle cx="3.5" cy="28.5" r="2" fill="#f59e0b"/></svg>`;
    }

    if (window.ITEM_ICONS_SVG) {
      window.ITEM_ICONS_SVG.wooden_stick = `<svg viewBox="0 0 32 32" width="20" height="20"><path d="M24 5l3 3L9 26l-3-3L24 5z" fill="#78350f" stroke="#451a03" stroke-width="1.4"/><circle cx="22" cy="10" r="1.2" fill="#451a03"/><circle cx="14" cy="18" r="1.2" fill="#451a03"/></svg>`;
    }

    function buildWoodenStick3D() {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.86 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 1.05, 8), woodMat);
      shaft.position.y = 0.34;
      shaft.castShadow = true;
      g.add(shaft);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.08, 5), woodMat);
      knot.position.set(0.025, 0.48, 0);
      knot.rotation.z = -0.6;
      g.add(knot);
      return g;
    }

    const prevBuildWeapon = window.buildWeapon3DModel;
    window.buildWeapon3DModel = function(id) {
      if (id === 'viking_sword') return window.buildVikingSword3D(false);
      if (id === 'wooden_stick') return buildWoodenStick3D();
      return prevBuildWeapon ? prevBuildWeapon(id) : new THREE.Group();
    };

    // Кладём стартовую палку на землю у костра (X: 2.3, Z: -5.4)
    if (window.spawnWorldLoot) {
      window.spawnWorldLoot(2.3, -5.4, { id: 'wooden_stick', name: 'Крепкая палка', type: 'weapon', icon: '🪵', count: 1, grade: 1 });
    }
    const origBuildWeapon = window.buildWeapon3DModel;
    window.buildWeapon3DModel = function(id) {
      if (id === 'viking_sword') return window.buildVikingSword3D(false);
      return origBuildWeapon ? origBuildWeapon(id) : new THREE.Group();
    };

        let swordTentUnlocked = false;
    let frontCurtainMesh = null;
    const entranceCols = [];
    let rackSwordMesh = null;

    function makeHeavyDirtyTex(baseHex, isFloor) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
      // Обильная размазанная грязь (широкие пятна, полосы и брызги)
      for (let i = 0; i < 145; i++) {
        const x = (i * 83) % 512;
        const y = isFloor ? ((i * 139) % 512) : (90 + ((i * 127) % 422));
        const len = 80 + (i % 8) * 34;
        const thick = 12 + (i % 6) * 8;
        const ang = isFloor ? ((i % 9) * 0.38) : ((i % 7 - 3) * 0.18);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        const grad = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        grad.addColorStop(0.0, 'rgba(46, 33, 20, 0.0)');
        grad.addColorStop(0.25, isFloor ? 'rgba(32, 22, 13, 0.56)' : 'rgba(48, 35, 22, 0.52)');
        grad.addColorStop(0.75, isFloor ? 'rgba(24, 16, 9, 0.62)' : 'rgba(38, 27, 16, 0.48)');
        grad.addColorStop(1.0, 'rgba(46, 33, 20, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.ellipse(0, 0, len * 0.5, thick, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (!isFloor) {
        const botGrad = ctx.createLinearGradient(0, 320, 0, 512);
        botGrad.addColorStop(0, 'rgba(38, 27, 16, 0.0)');
        botGrad.addColorStop(1, 'rgba(34, 24, 14, 0.78)');
        ctx.fillStyle = botGrad; ctx.fillRect(0, 320, 512, 192);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function buildVikingSwordTentImmediate() {
      const tx = -11.5, tz = -10.5;
      const rot = Math.atan2(-tx, -tz);
      const gy = window.getTerrainHeight ? window.getTerrainHeight(tx, tz) : 0;

      const root = new THREE.Group();
      root.position.set(tx, gy, tz);
      root.rotation.y = rot;

      const w = 6.2, d = 5.4, h = 2.65;
      const hw = w * 0.48, hd = d * 0.48;
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.75, roughness: 0.35 });
      const tarpMat = new THREE.MeshStandardMaterial({ map: makeHeavyDirtyTex('#656a73', false), roughness: 0.88, side: THREE.DoubleSide });
      const floorMat = new THREE.MeshStandardMaterial({ map: makeHeavyDirtyTex('#434850', true), roughness: 0.14, metalness: 0.24, polygonOffset: true, polygonOffsetFactor: -1 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.8 });

          function buildCleanPyramidTentShell(parent, w, d, h, peakH, poleMat, tarpMat, withFrontCurtain) {
      const hw = w * 0.5, hd = d * 0.5;
      const botY = -0.25, wallH = h - botY, midY = (h + botY) * 0.5;

      // 4 угловые стойки строго от земли до основания крыши
      [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([px, pz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, wallH, 8), poleMat);
        pole.position.set(px, midY, pz);
        pole.castShadow = true;
        parent.add(pole);
      });

      // Задняя и боковые стены строго от botY (-0.25) до h (2.65)
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), tarpMat);
      back.position.set(0, midY, -hd); back.castShadow = true; parent.add(back);

      [-1, 1].forEach(s => {
        const side = new THREE.Mesh(new THREE.PlaneGeometry(d, wallH), tarpMat);
        side.position.set(s * hw, midY, 0);
        side.rotation.y = Math.PI * 0.5;
        side.castShadow = true;
        parent.add(side);
      });

      let curtain = null;
      if (withFrontCurtain) {
        curtain = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), tarpMat);
        curtain.position.set(0, midY, hd);
        parent.add(curtain);
      }

      // Точная пирамидальная крыша по 4 углам стен (миллиметр в миллиметр, без перекосов)
      const pos = new Float32Array([
        -hw, h,  hd,   hw, h,  hd,   0, h + peakH, 0,
         hw, h,  hd,   hw, h, -hd,   0, h + peakH, 0,
         hw, h, -hd,  -hw, h, -hd,   0, h + peakH, 0,
        -hw, h, -hd,  -hw, h,  hd,   0, h + peakH, 0
      ]);
      const uvs = new Float32Array([
        0,0, 1,0, 0.5,1,
        0,0, 1,0, 0.5,1,
        0,0, 1,0, 0.5,1,
        0,0, 1,0, 0.5,1
      ]);
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      rGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      rGeo.computeVertexNormals();
      const roof = new THREE.Mesh(rGeo, tarpMat);
      roof.castShadow = true;
      parent.add(roof);
      return curtain;
    }
      frontCurtainMesh = buildCleanPyramidTentShell(root, w, d, h, 1.15, poleMat, tarpMat, true);

      // Деревянная стойка викингов с ГОРИЗОНТАЛЬНО установленным мечом
      const rackGroup = new THREE.Group();
      rackGroup.position.set(0, 0.085, -0.65);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.20, 0.62), woodMat);
      ped.position.y = 0.10; rackGroup.add(ped);
      [-0.52, 0.52].forEach(rx => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.92, 8), woodMat);
        post.position.set(rx, 0.56, 0); rackGroup.add(post);
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.14), woodMat);
        fork.position.set(rx, 1.02, 0); rackGroup.add(fork);
      });

      rackSwordMesh = window.buildVikingSword3D(true);
      rackSwordMesh.rotation.z = -Math.PI * 0.5;
      rackSwordMesh.position.set(-0.42, 1.07, 0);
      rackGroup.add(rackSwordMesh);
      root.add(rackGroup);

      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      function addCol(lx, lz, r) {
        return window.registerDynamicCollider
          ? window.registerDynamicCollider({ x: tx + lx * cosR + lz * sinR, z: tz - lx * sinR + lz * cosR, r, topY: gy + 2.4 })
          : null;
      }
      for (let lx = -hw; lx <= hw; lx += 0.65) addCol(lx, -hd, 0.25);
      for (let lz = -hd; lz <= hd; lz += 0.65) { addCol(-hw, lz, 0.25); addCol(hw, lz, 0.25); }
      addCol(0, -0.65, 0.68);
      // Временные коллайдеры закрытого входа (удаляются при нажатии «Нападающие черти»)
      for (let lx = -hw + 0.3; lx <= hw - 0.3; lx += 0.65) {
        const c = addCol(lx, hd, 0.32);
        if (c) entranceCols.push(c);
      }

      if (window.registerInteractable) {
        const rwx = tx + (-0.65) * sinR, rwz = tz + (-0.65) * cosR;
        const GRADE_NAMES = ['', 'Зелёный', 'Синий', 'Фиолетовый', 'Золотой', 'Красный'];
        window.registerInteractable({
          position: new THREE.Vector3(rwx, gy + 1.0, rwz),
          radius: 2.5,
          label: '⚔️ Меч Викингов ($ 1)',
          onInteract() {
            if (!swordTentUnlocked) {
              if (window.GAME_UI_API) window.GAME_UI_API.showToast('Палатка закрыта! Вызовите чертей через телефон в палатке напротив.');
              return;
            }
            const st = window.GAME_STATE, api = window.GAME_UI_API;
            if (!st) return;
            const existing = st.items.find(i => i.id === 'viking_sword');
            if (existing && (existing.grade || 1) >= 5) {
              if (api) api.showToast('⚔️ Меч Викингов уже максимального Красного грейда!');
              return;
            }
            if (st.money < 1) {
              if (api) api.showToast('Недостаточно денег! Нужно $ 1 (у вас $ ' + st.money + ')');
              return;
            }
            st.money -= 1;
            if (!existing) {
              const newSword = { id: 'viking_sword', name: 'Меч Викингов', type: 'weapon', icon: '⚔️', count: 1, grade: 1 };
              st.items.push(newSword);
              if (window.assignOrPickWeapon && st.weaponSlots.some(s => s === null)) window.assignOrPickWeapon(newSword);
              if (api) api.showToast('⚔️ Получен Меч Викингов (Зелёный грейд)!');
            } else {
              existing.grade = Math.min(5, (existing.grade || 1) + 1);
              if (api) api.showToast('⚔️ Меч Викингов улучшен: ' + GRADE_NAMES[existing.grade] + ' грейд!');
            }
            if (api) { api.refreshHotbar(); if (st.backpackOpen) api.renderBackpack(); }
          }
        });
      }
    }

    buildVikingSwordTentImmediate();

    window.spawnVikingSwordTent = function() {
      if (swordTentUnlocked) return;
      swordTentUnlocked = true;
      if (frontCurtainMesh && frontCurtainMesh.parent) frontCurtainMesh.parent.remove(frontCurtainMesh);
      if (window.removeDynamicCollider) {
        for (let i = 0; i < entranceCols.length; i++) window.removeDynamicCollider(entranceCols[i]);
      }
      entranceCols.length = 0;
      if (window.GAME_UI_API) {
        window.GAME_UI_API.showToast('⛺ Вход во вторую палатку открыт! Внутри на стойке ждёт Меч Викингов ($ 1).');
      }
    };
    // 2. Процедурные звуки взмаха тяжёлого меча и попадания по врагам
    let sAudio = null;
    function getSwordAudio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!sAudio) sAudio = new AC();
      if (sAudio.state === 'suspended') sAudio.resume();
      return sAudio;
    }

    function playSwordWhooshSound() {
      try {
        const ctx = getSwordAudio(); if (!ctx) return;
        const now = ctx.currentTime;
        const vol = (window.GAME_STATE && typeof window.GAME_STATE.volume === 'number') ? window.GAME_STATE.volume : 0.7;
        const dur = 0.28;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          const t = i / data.length;
          data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
        }
        const src = ctx.createBufferSource(); src.buffer = buf;
        const flt = ctx.createBiquadFilter(); flt.type = 'bandpass';
        flt.frequency.setValueAtTime(280, now);
        flt.frequency.exponentialRampToValueAtTime(1450, now + 0.11);
        flt.frequency.exponentialRampToValueAtTime(220, now + dur);
        flt.Q.value = 1.6;
        const gn = ctx.createGain();
        gn.gain.setValueAtTime(vol * 0.85, now);
        gn.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
        src.start(now);
      } catch (_) {}
    }

    function playSwordHitSound() {
      try {
        const ctx = getSwordAudio(); if (!ctx) return;
        const now = ctx.currentTime;
        const vol = (window.GAME_STATE && typeof window.GAME_STATE.volume === 'number') ? window.GAME_STATE.volume : 0.7;
        const dur = 0.16;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25));
        const src = ctx.createBufferSource(); src.buffer = buf;
        const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
        flt.frequency.setValueAtTime(520, now);
        flt.frequency.exponentialRampToValueAtTime(95, now + dur);
        const gn = ctx.createGain();
        gn.gain.setValueAtTime(vol * 0.95, now);
        gn.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
        src.start(now);
      } catch (_) {}
    }

    // Визуальная светящаяся дуга разрезающего взмаха
    const slashArcs = [];
    const SLASH_GEO = new THREE.RingGeometry(1.15, 2.75, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
    SLASH_GEO.rotateX(-Math.PI * 0.5);

    function spawnSlashWave(pos, yaw) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.88, side: THREE.DoubleSide
      });
      const arc = new THREE.Mesh(SLASH_GEO, mat);
      arc.position.set(pos.x, pos.y + 1.15, pos.z);
      arc.rotation.y = yaw - Math.PI * 0.5;
      arc.rotation.z = 0;
      scene.add(arc);
      slashArcs.push({ mesh: arc, mat, life: 0.24 });
    }

    
    // 3. Единая система правил и анимаций взмаха для оружия ближнего боя (палка, Меч Викингов и др.)
    const MELEE_RULES = {
      wooden_stick: { dmg: 40,  radius: 0.65, dashDist: 0.25, dashDur: 0.10, swingDur: 0.28, cooldown: 0.42, swingStyle: 'whip',   bloodCount: 9 },
      viking_sword: { dmg: 135, radius: 3.45, dashDist: 5.00, dashDur: 0.20, swingDur: 0.36, cooldown: 2.00, swingStyle: 'cleave', bloodCount: 15 }
    };
    window.MELEE_WEAPONS_CFG = MELEE_RULES;

    const meleeCooldowns = { wooden_stick: 0, viking_sword: 0 };
    let dashTimer = 0, activeDashDur = 0.20, activeDashDist = 5.0;
    const dashDir = new THREE.Vector3();
    let swingTimer = 0, activeSwingDur = 0.34, activeSwingId = null, swingCombo = 0, hitDoneThisSwing = false;

    window.performMeleeWeaponAttack = function(activeWeapon) {
      if (!activeWeapon || !MELEE_RULES[activeWeapon.id]) return false;
      const wId = activeWeapon.id, rule = MELEE_RULES[wId];
      if ((meleeCooldowns[wId] || 0) > 0 || swingTimer > 0) return true;

      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      camDir.y = 0;
      if (camDir.lengthSq() < 0.0001) camDir.set(Math.sin(player.root.rotation.y), 0, Math.cos(player.root.rotation.y));
      camDir.normalize();

      player.root.rotation.y = Math.atan2(camDir.x, camDir.z);
      dashDir.copy(camDir);

      activeSwingId = wId; activeSwingDur = rule.swingDur; swingTimer = rule.swingDur;
      swingCombo = (swingCombo + 1) % 2; hitDoneThisSwing = false;
      activeDashDist = rule.dashDist; activeDashDur = rule.dashDur; dashTimer = rule.dashDur;
      meleeCooldowns[wId] = rule.cooldown;

      playSwordWhooshSound();
      spawnSlashWave(player.root.position, player.root.rotation.y);
      return true;
    };
    window.performVikingSwordAttack = window.performMeleeWeaponAttack;

    function applyMeleeSweepDamage(wId, activeWeapon) {
      const rule = MELEE_RULES[wId]; if (!rule) return;
      const GRADE_MULT = [1.0, 1.0, 1.10, 1.20, 1.35, 1.50];
      const gLvl = Math.max(1, Math.min(5, (activeWeapon && activeWeapon.grade) ? activeWeapon.grade : 1));
      const dmg = Math.round(rule.dmg * GRADE_MULT[gLvl]);

      const center = player.root.position.clone().addScaledVector(dashDir, 2.15);
      center.y += 1.0;
      let hitAny = false;
      if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
        const list = window.__DAMAGEABLE_TARGETS.slice();
        for (let i = 0; i < list.length; i++) {
          const t = list[i];
          if (!t || !t.alive || !t.position) continue;
          if (Math.hypot(t.position.x - center.x, t.position.z - center.z) <= rule.radius && typeof t.onDamage === 'function') {
            t.onDamage(dmg, t.position, wId);
            if (t.isNpc && window.spawnBloodSplatter) window.spawnBloodSplatter(t.position.clone().add(new THREE.Vector3(0, 1.1, 0)), rule.bloodCount);
            hitAny = true;
          }
        }
      }
      if (hitAny) playSwordHitSound();
    }

    let glintT = 0;
    return function updateVikingSword(dt) {
      glintT += dt;
      for (const k in meleeCooldowns) if (meleeCooldowns[k] > 0) meleeCooldowns[k] = Math.max(0, meleeCooldowns[k] - dt);
      if (rackSwordMesh && rackSwordMesh.userData.bladeMat) {
        rackSwordMesh.userData.bladeMat.emissiveIntensity = 0.18 + Math.pow(Math.max(0, Math.sin(glintT * 2.8)), 4) * 0.55;
      }

      if (dashTimer > 0) {
        const stepDt = Math.min(dt, dashTimer); dashTimer -= stepDt;
        const stepDist = (activeDashDist / activeDashDur) * stepDt;
        const nx = player.root.position.x + dashDir.x * stepDist, nz = player.root.position.z + dashDir.z * stepDist;
        const nh = window.getTerrainHeight ? window.getTerrainHeight(nx, nz) : player.root.position.y;
        let blocked = (nh <= -0.55 || nh >= 24.0);
        const cols = window.getNearbyColliders ? window.getNearbyColliders(nx, nz) : (window.WORLD_COLLIDERS || []);
        for (let i = 0; i < cols.length && !blocked; i++) {
          const c = cols[i];
          if (player.root.position.y < c.topY - 0.15 && (nx - c.x) * (nx - c.x) + (nz - c.z) * (nz - c.z) < (c.r + 0.50) * (c.r + 0.50)) blocked = true;
        }
        if (!blocked) { player.root.position.x = nx; player.root.position.z = nz; }
        if (!hitDoneThisSwing && dashTimer <= activeDashDur * 0.55) {
          hitDoneThisSwing = true;
          const st = window.GAME_STATE;
          applyMeleeSweepDamage(activeSwingId, (st && st.activeSlot >= 0) ? st.weaponSlots[st.activeSlot] : null);
        }
      }

      window.__SWORD_SWING_BUSY = (swingTimer > 0);
      if (swingTimer > 0) {
        if (window.syncWeaponHandSide) window.syncWeaponHandSide();
        swingTimer = Math.max(0, swingTimer - dt);
        const p = Math.max(0, Math.min(1, 1.0 - (swingTimer / activeSwingDur)));
        const hp = window.PLAYER_WEAPON_HOLDER ? window.PLAYER_WEAPON_HOLDER.parent : null;
        const isArmL = !hp || hp === player.forearmLPivot || hp === player.armLPivot;
        const side = isArmL ? 1 : -1;
        const arm = isArmL ? player.armLPivot : player.armRPivot;
        const forearm = isArmL ? player.forearmLPivot : player.forearmRPivot;
        const rule = MELEE_RULES[activeSwingId] || MELEE_RULES.wooden_stick;

        if (rule.swingStyle === 'whip') {
          // Лёгкий быстрый удар палкой перед собой
          if (p < 0.35) {
            const w = p / 0.35;
            if (arm) { arm.rotation.x = -0.35 - w * 0.65; arm.rotation.y = side * 0.22 * w; }
            if (forearm) forearm.rotation.x = -0.20 - w * 0.65;
          } else {
            const snap = Math.sin(((p - 0.35) / 0.65) * Math.PI * 0.5);
            if (arm) { arm.rotation.x = -1.00 + snap * 0.55; arm.rotation.y = side * (0.22 - snap * 0.52); }
            if (forearm) forearm.rotation.x = -0.85 + snap * 0.70;
          }
        } else {
          // Молниеносный выстрел рукой на всю длину (p < 0.18) -> фиксация острия вдаль (0.18..0.68) -> возврат (0.68..1.0)
          let ext = 0;
          if (p < 0.18) {
            ext = Math.min(1.0, p / 0.18);
          } else if (p < 0.68) {
            ext = 1.0;
          } else {
            ext = 1.0 - ((p - 0.68) / 0.32);
          }

          if (arm) {
            arm.rotation.x = -Math.PI * 0.50 * ext;
            arm.rotation.y = 0;
            arm.rotation.z = 0;
          }
          const swordObj = (window.PLAYER_WEAPON_HOLDER && window.PLAYER_WEAPON_HOLDER.children[0]) ? window.PLAYER_WEAPON_HOLDER.children[0] : null;
          if (swordObj && activeSwingId === 'viking_sword') {
            swordObj.rotation.x = 1.05 + (Math.PI - 1.05) * ext;
            swordObj.position.set(0, 0.02 + 0.14 * ext, 0.06 * (1 - ext));
          }
          if (forearm) forearm.rotation.x = 0;
          if (player.torsoPivot) {
            player.torsoPivot.rotation.x = 0.26 * ext;
            player.torsoPivot.rotation.y = -side * (0.22 * ext);
          }
        }

        if (swingTimer === 0) { const sw = (window.PLAYER_WEAPON_HOLDER && window.PLAYER_WEAPON_HOLDER.children[0]) ? window.PLAYER_WEAPON_HOLDER.children[0] : null; if (sw && activeSwingId === 'viking_sword') { sw.rotation.set(1.05, 0, 0); sw.position.set(0, 0.02, 0.06); }
          if (arm) arm.rotation.set(0, 0, 0);
          if (forearm) forearm.rotation.x = 0;
          if (player.torsoPivot) { player.torsoPivot.rotation.y = 0; player.torsoPivot.rotation.x = 0; }
        }
      }

      for (let i = slashArcs.length - 1; i >= 0; i--) {
        const a = slashArcs[i]; a.life -= dt;
        a.mesh.scale.addScalar(dt * 3.8);
        a.mat.opacity = Math.max(0, (a.life / 0.24) * 0.88);
        if (a.life <= 0) { scene.remove(a.mesh); a.mat.dispose(); slashArcs.splice(i, 1); }
      }
    };
  };
})();





