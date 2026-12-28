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

    function playBarrelBoom(dist) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        const now = ctx.currentTime;
        const vol = Math.max(0.05, 1.0 - dist / 65.0) * ((window.GAME_STATE && window.GAME_STATE.volume) || 0.7);
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.65), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.24));
        const src = ctx.createBufferSource(); src.buffer = buf;
        const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(420, now); flt.frequency.exponentialRampToValueAtTime(55, now + 0.6);
        const gn = ctx.createGain(); gn.gain.setValueAtTime(vol * 1.1, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        src.connect(flt); flt.connect(gn); gn.connect(ctx.destination); src.start(now);
      } catch (_) {}
    }

    function triggerBarrelExplosion(pos) {
      const distP = player && player.root ? pos.distanceTo(player.root.position) : 99;
      playBarrelBoom(distP);

      // Огненная сфера взрыва + ударная волна
      const fireBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.92 })
      );
      fireBall.position.copy(pos).add(new THREE.Vector3(0, 0.6, 0));
      scene.add(fireBall);
      let fAge = 0;
      const fTimer = setInterval(() => {
        fAge += 0.03;
        fireBall.scale.setScalar(1 + fAge * 13);
        fireBall.material.opacity = Math.max(0, 0.92 - fAge * 2.4);
        if (fAge >= 0.4) { clearInterval(fTimer); scene.remove(fireBall); fireBall.geometry.dispose(); fireBall.material.dispose(); }
      }, 30);

      // Урон по площади (цепная реакция по соседним бочкам, ящикам, стенам, деревьям и врагам)
      const RADIUS = 6.8;
      if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
        const targetsCopy = window.__DAMAGEABLE_TARGETS.slice();
        for (let i = 0; i < targetsCopy.length; i++) {
          const t = targetsCopy[i];
          if (!t || !t.alive || !t.position) continue;
          const d = pos.distanceTo(t.position);
          if (d <= RADIUS && typeof t.onDamage === 'function') {
            const dmg = Math.round(195 * (1 - d / (RADIUS + 0.8)));
            t.onDamage(dmg, pos, 'grenade');
          }
        }
      }
      if (distP < RADIUS && window.GAME_STATE && window.GAME_UI_API) {
        const pDmg = Math.round(55 * (1 - distP / RADIUS));
        window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - pDmg);
        window.GAME_UI_API.updateHpBar();
      }
    }
    function spawnCrate(x, z, lootItem) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, gy, z);
      root.rotation.y = Math.random() * Math.PI * 2;

      const box = new THREE.Mesh(GEO.crateBox, MAT.crateWood);
      box.position.y = 0.48; box.castShadow = true; box.receiveShadow = true;
      root.add(box);

      [-0.36, 0.36].forEach(by => {
        const bh = new THREE.Mesh(GEO.crateBeamH, MAT.crateTrim);
        bh.position.y = 0.48 + by; root.add(bh);
      });
      [-0.38, 0.38].forEach(bx => {
        const bv = new THREE.Mesh(GEO.crateBeamV, MAT.crateTrim);
        bv.position.set(bx, 0.48, 0); root.add(bv);
      });

      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x, z, r: 0.64, topY: gy + 0.96 }) : null;
      const dmgObj = {
        alive: true, mesh: root, position: new THREE.Vector3(x, gy + 0.48, z), hp: 45,
        onDamage(dmg) {
          if (!dmgObj.alive) return;
          dmgObj.hp -= dmg;
          if (dmgObj.hp <= 0) {
            dmgObj.alive = false;
            if (col && window.removeDynamicCollider) window.removeDynamicCollider(col);
            if (root.parent) root.parent.remove(root);
            spawnShards(dmgObj.position, 0x85532a, 10);
            if (lootItem && window.spawnWorldLoot) window.spawnWorldLoot(x, z, lootItem);
            if (window.bakeWorldShadows) window.bakeWorldShadows();
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgObj);
    }

    function spawnExplosiveBarrel(x, z) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, gy, z);

      const body = new THREE.Mesh(GEO.barrelBody, MAT.barrelRed);
      body.position.y = 0.56; body.castShadow = true; body.receiveShadow = true;
      root.add(body);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.386, 0.386, 0.24, 14), MAT.barrelBand);
      band.position.y = 0.62; root.add(band);

      [0.26, 0.86].forEach(ry => {
        const rib = new THREE.Mesh(GEO.barrelRib, MAT.barrelDark);
        rib.position.y = ry; root.add(rib);
      });

      const cap = new THREE.Mesh(GEO.barrelCap, MAT.barrelDark);
      cap.position.set(0.16, 1.14, 0.10); root.add(cap);

      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x, z, r: 0.48, topY: gy + 1.14 }) : null;
      const dmgObj = {
        alive: true, mesh: root, position: new THREE.Vector3(x, gy + 0.56, z), hp: 35,
        onDamage(dmg) {
          if (!dmgObj.alive) return;
          dmgObj.hp -= dmg;
          if (dmgObj.hp <= 0) {
            dmgObj.alive = false;
            body.material = MAT.charred;
            band.visible = false;
            spawnShards(dmgObj.position, 0xdc2626, 12);
            triggerBarrelExplosion(dmgObj.position);
            if (window.scheduleFadeAndDispose) {
              window.scheduleFadeAndDispose(root, {
                duration: 5.0, blinkStart: 3.0, collider: col,
                onComplete: () => { if (window.bakeWorldShadows) window.bakeWorldShadows(); }
              });
            }
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgObj);
    }

    // Расставляем ящики с лутом и взрывающиеся красные бочки между домами круговой деревни
    const CRATE_LOOT = [
      { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 },
      { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 1 },
      { id: 'cash_c', type: 'money', icon: '💵', name: 'Заначка', amount: 180 },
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
          const p = s.list[j]; p.vy -= 16.5 * dt;
          p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += p.rx * dt;
          const gy = (window.getTerrainHeight ? window.getTerrainHeight(p.mesh.position.x, p.mesh.position.z) : 0) + 0.06;
          if (p.mesh.position.y < gy) { p.mesh.position.y = gy; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.6; p.vz *= 0.6; }
        }
      }
    };
  };
})();
