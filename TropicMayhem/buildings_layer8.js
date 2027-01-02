// =============================================================================
// [LAYER 08: CIRCULAR VILLAGE — SOLID FOUNDATION, FRONT WINDOWS, AUTO-ROOF COLLAPSE]
// =============================================================================
(function() {
  window.initBuildingsLayer = function(scene, player) {
        function getTentGravelBump(px, pz) {
      let bump = 0;
      [[-11.5, -10.5], [11.5, -10.5]].forEach(([tx, tz]) => {
        const d = Math.hypot(px - tx, pz - tz);
        if (d < 6.2) {
          const t = Math.max(0, Math.min(1, 1.0 - Math.max(0, d - 3.4) / 2.8));
          bump = Math.max(bump, (t * t * (3.0 - 2.0 * t)) * 0.18);
        }
      });
      return bump;
    }
    window.FLOOR_ZONES = window.FLOOR_ZONES || [];
    window.FLOOR_ZONES.length = 0;
    if (!window.__ORIG_TERRAIN_HEIGHT && typeof window.getTerrainHeight === 'function') {
      window.__ORIG_TERRAIN_HEIGHT = window.getTerrainHeight;
      window.getTerrainHeight = function(px, pz) {
        window.__LAST_FLOOR_HIT = false;
        let h = window.__ORIG_TERRAIN_HEIGHT(px, pz);
        const distCenter = Math.hypot(px, pz);
        if (distCenter <= 47.5) { const rawT = distCenter > 31.0 ? Math.max(0, Math.min(1, 1.0 - (distCenter - 31.0) / 15.5)) : 1.0; const fadeT = Math.pow(rawT * rawT * (3.0 - 2.0 * rawT), 1.85); h += fadeT * 0.46 - (1.0 - fadeT) * 0.02; }
        const zones = window.FLOOR_ZONES;
        for (let i = 0; i < zones.length; i++) {
          const zObj = zones[i];
          const dx = px - zObj.x, dz = pz - zObj.z;
          const lx = dx * zObj.cos - dz * zObj.sin;
          const lz = dx * zObj.sin + dz * zObj.cos;
          if (Math.abs(lx) <= zObj.halfW + 0.25 && Math.abs(lz) <= zObj.halfD + 0.25) {
            if (zObj.topY > h) h = zObj.topY; window.__LAST_FLOOR_HIT = true;
          } else if (Math.abs(lx) <= 2.15 && lz > zObj.halfD + 0.25 && lz <= zObj.halfD + 2.05) {
            const distFromDoor = lz - (zObj.halfD + 0.25);
            const t = Math.max(0, Math.min(1, 1.0 - distFromDoor / 1.80));
            const stepY = (zObj.baseY || 0) + t * (zObj.topY - (zObj.baseY || 0));
            if (stepY > h) h = stepY; window.__LAST_FLOOR_HIT = true;
          }
        }
        if (window.ROOF_ZONES && window.__LAST_SAFE_POS && window.__LAST_SAFE_POS.y >= h + 3.2) { for (let i = 0; i < window.ROOF_ZONES.length; i++) { const rz = window.ROOF_ZONES[i]; if (!rz.alive) continue; const dx = px - rz.x, dz = pz - rz.z, lx = dx * rz.cos - dz * rz.sin, lz = dx * rz.sin + dz * rz.cos; if (Math.abs(lx) <= rz.halfW && Math.abs(lz) <= rz.halfD) { const ry = rz.eaveY + (1 - Math.min(1, Math.abs(lz) / rz.halfD)) * rz.roofH; if (ry > h) { h = ry; window.__LAST_FLOOR_HIT = true; } } } }
        return h;
      };
    }
        // Быстрый батчер мешей одного материала в единый BufferGeometry (срезает сотни Draw Calls)
    function mergeGroupByMaterial(grp) {
      const buckets = new Map();
      const toRemove = [];
      grp.updateMatrixWorld(true);
      const invRoot = grp.matrixWorld.clone().invert();
      grp.traverse(ch => {
        if (!ch.isMesh || !ch.geometry || !ch.material || Array.isArray(ch.material)) return;
        let g = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone();
        const relMat = invRoot.clone().multiply(ch.matrixWorld);
        g.applyMatrix4(relMat);
        if (!buckets.has(ch.material)) buckets.set(ch.material, { geos: [], cast: ch.castShadow, recv: ch.receiveShadow });
        const b = buckets.get(ch.material);
        b.geos.push(g);
        b.cast = false;
        b.recv = b.recv || ch.receiveShadow;
        toRemove.push(ch);
      });
      toRemove.forEach(m => { if (m.parent) m.parent.remove(m); });
      buckets.forEach((b, mat) => {
        if (b.geos.length === 0) return;
        let totalVerts = 0;
        b.geos.forEach(g => totalVerts += g.attributes.position.count);
        const pos = new Float32Array(totalVerts * 3);
        const norm = new Float32Array(totalVerts * 3);
        let offset = 0;
        b.geos.forEach(g => {
          pos.set(g.attributes.position.array, offset * 3);
          if (g.attributes.normal) norm.set(g.attributes.normal.array, offset * 3);
          offset += g.attributes.position.count;
          g.dispose();
        });
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = b.cast;
        mesh.receiveShadow = b.recv;
        grp.add(mesh);
      });
    }
    const activeDebris = [];
    const DEBRIS_GEO = new THREE.BoxGeometry(0.44, 0.16, 0.25);

    // Строго непрозрачные материалы фундамента, пола, дерева и черепицы
    const MAT = {
      foundation: new THREE.MeshStandardMaterial({ color: 0x524e4a, roughness: 0.94, transparent: false, opacity: 1.0 }),
      stoneTrim:  new THREE.MeshStandardMaterial({ color: 0x3f3c38, roughness: 0.90, transparent: false, opacity: 1.0 }),
      floorWood:  new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.82, transparent: false, opacity: 1.0 }),
      trimWood:   new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.85, transparent: false, opacity: 1.0 }),
      roofTile:   new THREE.MeshStandardMaterial({ color: 0x852e12, roughness: 0.78, transparent: false, opacity: 1.0 }),
      roofTrim:   new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.85, transparent: false, opacity: 1.0 }),
      furniture:  new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.76, transparent: false, opacity: 1.0 }),
      bedSheet:   new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.85, transparent: false, opacity: 1.0 })
    };

    function spawnColoredDebris(worldPos, colorHex, count = 12) {
      const debGroup = new THREE.Group();
      const dMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
      const pieces = [];
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(DEBRIS_GEO, dMat);
        m.position.set(
          worldPos.x + (Math.random() - 0.5) * 1.6,
          worldPos.y + 0.35 + Math.random() * 1.4,
          worldPos.z + (Math.random() - 0.5) * 1.6
        );
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        m.scale.set(0.6 + Math.random() * 1.1, 0.7 + Math.random() * 0.8, 0.6 + Math.random() * 1.1);
        debGroup.add(m);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.4 + Math.random() * 4.6;
        pieces.push({
          mesh: m,
          vx: Math.cos(ang) * spd,
          vy: 2.6 + Math.random() * 4.2,
          vz: Math.sin(ang) * spd,
          rx: (Math.random() - 0.5) * 9,
          rz: (Math.random() - 0.5) * 9
        });
      }
      scene.add(debGroup);
      activeDebris.push({ group: debGroup, pieces, age: 0 });
      if (window.scheduleFadeAndDispose) {
        window.scheduleFadeAndDispose(debGroup, { duration: 4.5, blinkStart: 2.6 });
      }
    }

    function makeDestructiblePart(partMesh, hp, colorHex, collidersList, onDestroyExtra) {
      const wp = new THREE.Vector3();
      partMesh.updateMatrixWorld(true);
      partMesh.getWorldPosition(wp);

      const dmgObj = {
        alive: true,
        mesh: partMesh,
        position: wp,
        hp,
        destroyNow() {
          if (!dmgObj.alive) return;
          dmgObj.alive = false;
          partMesh.updateMatrixWorld(true);
          partMesh.getWorldPosition(wp);

          if (Array.isArray(collidersList) && window.removeDynamicCollider) {
            for (let i = 0; i < collidersList.length; i++) {
              window.removeDynamicCollider(collidersList[i]);
            }
            collidersList.length = 0;
          }

          if (partMesh.parent) partMesh.parent.remove(partMesh);
          spawnColoredDebris(wp, colorHex, 14);
          if (typeof onDestroyExtra === 'function') onDestroyExtra();
          if (window.bakeWorldShadows) window.bakeWorldShadows();
        },
        onDamage(dmg) {
          if (!dmgObj.alive) return;
          dmgObj.hp -= dmg;
          if (dmgObj.hp <= 0) dmgObj.destroyNow();
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgObj);
      return dmgObj;
    }

    // Фасадная секция со сквозным оконным проёмом (без стёкол и без щелей)
    function createWallWithWindow(parent, totalLen, wallH, wallT, winW, winBot, winTop, wallMat) {
      const group = new THREE.Group();
      const sideW = (totalLen - winW) * 0.5;

      [-1, 1].forEach(s => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(sideW + 0.015, wallH, wallT), wallMat);
        pillar.position.set(s * (winW * 0.5 + sideW * 0.5), wallH * 0.5, 0);
        pillar.castShadow = true; pillar.receiveShadow = true;
        group.add(pillar);
      });

      const botPart = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.03, winBot, wallT), wallMat);
      botPart.position.set(0, winBot * 0.5, 0);
      botPart.castShadow = true; botPart.receiveShadow = true;
      group.add(botPart);

      const topH = wallH - winTop;
      const topPart = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.03, topH, wallT), wallMat);
      topPart.position.set(0, winTop + topH * 0.5, 0);
      topPart.castShadow = true; topPart.receiveShadow = true;
      group.add(topPart);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, 0.08, wallT + 0.12), MAT.trimWood);
      sill.position.set(0, winBot, 0);
      const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, 0.08, wallT + 0.10), MAT.trimWood);
      lintelTrim.position.set(0, winTop, 0);
      group.add(sill, lintelTrim);

      parent.add(group);
      return group;
    }
    function buildCenterGreyGravelPlaza() {
      // 1. Генерируем плотную бесшовную текстуру запечённой серой гальки + карту рельефа (bumpMap)
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
      const ctx = cv.getContext('2d');
      const bCv = document.createElement('canvas'); bCv.width = 512; bCv.height = 512;
      const bCtx = bCv.getContext('2d');

      ctx.fillStyle = '#5c626a'; ctx.fillRect(0, 0, 512, 512);
      bCtx.fillStyle = '#202020'; bCtx.fillRect(0, 0, 512, 512);

      const tones = ['#8e959e', '#757c85', '#a3aab3', '#525861', '#676e78', '#b8bfc7', '#434850'];
      let seed = 1337;
      function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

      for (let i = 0; i < 4200; i++) {
        const px = rnd() * 512, py = rnd() * 512;
        const rx = 2.6 + rnd() * 4.8, ry = rx * (0.62 + rnd() * 0.35);
        const ang = rnd() * Math.PI * 2;
        const col = tones[Math.floor(rnd() * tones.length)];
        // Рисуем с тайлингом на краях 512x512, чтобы текстура была бесшовной
        for (let ox = -512; ox <= 512; ox += 512) {
          for (let oy = -512; oy <= 512; oy += 512) {
            if (px + ox < -15 || px + ox > 527 || py + oy < -15 || py + oy > 527) continue;
            ctx.save(); ctx.translate(px + ox, py + oy); ctx.rotate(ang);
            ctx.fillStyle = 'rgba(20,24,30,0.45)';
            ctx.beginPath(); ctx.ellipse(1.2, 1.4, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.beginPath(); ctx.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.45, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            bCtx.save(); bCtx.translate(px + ox, py + oy); bCtx.rotate(ang);
            bCtx.fillStyle = '#d8d8d8';
            bCtx.beginPath(); bCtx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2); bCtx.fill();
            bCtx.restore();
          }
        }
      }

      const diffTex = new THREE.CanvasTexture(cv);
      diffTex.wrapS = diffTex.wrapT = THREE.RepeatWrapping;
      diffTex.repeat.set(32, 32);
      const bumpTex = new THREE.CanvasTexture(bCv);
      bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(32, 32);

      // 2. Многокольцевая плотная насыпь (18 колец до r = 56.0м — все фундаменты и дома стоят строго на ней)
      const RINGS = 36, SEGS = 96, MAX_R = 43.5;
      const verts = [], cols = [], uvs = [], indices = [];
      for (let rIdx = 0; rIdx <= RINGS; rIdx++) { const baseRad = (rIdx / RINGS) * 47.5; for (let sIdx = 0; sIdx <= SEGS; sIdx++) { const ang = (sIdx / SEGS) * Math.PI * 2; const wave = Math.sin(ang * 5.0 + 0.7) * 1.45 + Math.cos(ang * 11.0 - 1.2) * 0.75 + Math.sin(ang * 19.0) * 0.35; const rad = baseRad + (baseRad > 32.0 ? wave * Math.min(1, (baseRad - 32.0) / 8.0) : 0); const rawT = rad > 31.0 ? Math.max(0, Math.min(1, 1.0 - (rad - 31.0) / 15.5)) : 1.0; const fadeT = Math.pow(rawT * rawT * (3.0 - 2.0 * rawT), 1.85); const lift = fadeT * 0.46 - (1.0 - fadeT) * 0.02; const shade = 0.82 + fadeT * 0.18; const vx = Math.cos(ang) * rad, vz = Math.sin(ang) * rad; const gy = window.__ORIG_TERRAIN_HEIGHT ? window.__ORIG_TERRAIN_HEIGHT(vx, vz) : 0; verts.push(vx, gy + lift, vz); cols.push(shade, shade, shade, fadeT); uvs.push(vx * 0.018, vz * 0.018); } } for (let rIdx = 0; rIdx < RINGS; rIdx++) { for (let sIdx = 0; sIdx < SEGS; sIdx++) { const a = rIdx * (SEGS + 1) + sIdx, b = a + SEGS + 1, c = a + 1, d = b + 1; indices.push(a, c, b, c, d, b); } } const plazaGeo = new THREE.BufferGeometry(); plazaGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); plazaGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 4)); plazaGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); plazaGeo.setIndex(indices); plazaGeo.computeVertexNormals(); const plazaMesh = new THREE.Mesh(plazaGeo, new THREE.MeshStandardMaterial({ map: diffTex, bumpMap: bumpTex, bumpScale: 0.085, vertexColors: true, transparent: true, depthWrite: true, alphaTest: 0.04, side: THREE.FrontSide,
        roughness: 0.86, metalness: 0.06, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5
      }));
      plazaMesh.receiveShadow = true; plazaMesh.userData.isBuilding = true;
      if (window.LocationManager) window.LocationManager.registerObject(plazaMesh);
      else scene.add(plazaMesh);
    }

    const HOUSE_CHEST_LOOT = [
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'cash_h1', type: 'money', icon: '💵', name: 'Доллары', amount: 250 } ],
      [ { id: 'rifle', type: 'weapon', icon: '🪖', name: 'Автомат', count: 1 }, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 } ],
      [ { id: 'shotgun', type: 'weapon', icon: '🔫', name: 'Дробовик', count: 1 }, { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 2 } ],
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'outfit_blue', type: 'outfit', icon: '👕', name: 'Голубая футболка', count: 1 } ],
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 2 } ],
      [ { id: 'rifle', type: 'weapon', icon: '🪖', name: 'Автомат', count: 1 }, { id: 'cash_h6', type: 'money', icon: '💵', name: 'Заначка', amount: 500 } ],
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 3 }, { id: 'bear_feed', name: 'Корм', desc: 'Вкусная каша для мишки', type: 'feed', count: 1, icon: '🥣' } ],
      [ { id: 'shotgun', type: 'weapon', icon: '🔫', name: 'Дробовик', count: 1 }, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 } ],
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'cash_h9', type: 'money', icon: '💵', name: 'Пачка купюр', amount: 400 } ],
      [ { id: 'pistol', type: 'weapon', icon: '🔫', name: 'Пистолет', count: 1 }, { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 2 }, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 }, { id: 'bear_feed', name: 'Корм', desc: 'Вкусная каша для мишки', type: 'feed', count: 1, icon: '🥣' } ] ];

    function buildSingleHouse(def, index, totalCount) {
      const w = 13.0, d = 10.2, h = 3.85;
      const angle = (index / totalCount) * Math.PI * 2, circleR = 35.0;
      const x = Math.cos(angle) * circleR, z = Math.sin(angle) * circleR;
      const rot = Math.atan2(-x, -z);
      const wallColorHex = def.color || 0xd9c7a8;

      const groundY = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, groundY, z); root.rotation.y = rot;

      const wallMat = new THREE.MeshStandardMaterial({ color: wallColorHex, roughness: 0.84, side: THREE.DoubleSide, transparent: false, opacity: 1.0, depthWrite: true });
      const wallT = 0.38, doorW = 2.05, doorH = 2.55, floorY = 0.42;
      window.FLOOR_ZONES.push({
        x, z,
        cos: Math.cos(rot),
        sin: Math.sin(rot),
        halfW: w * 0.5 - 0.15,
        halfD: d * 0.5 - 0.15,
        baseY: groundY, topY: groundY + floorY + 0.06
      });

      const foundGroup = new THREE.Group();
      const foundH = 1.6;
      const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, foundH, d + 0.48), MAT.foundation);
      found.position.y = floorY - foundH * 0.5; found.receiveShadow = true; foundGroup.add(found);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.54, 0.16, d + 0.54), MAT.stoneTrim);
      plinth.position.y = floorY - 0.05; plinth.receiveShadow = true; foundGroup.add(plinth);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.08, d - 0.02), MAT.floorWood);
      floor.position.y = floorY + 0.02; floor.receiveShadow = true; foundGroup.add(floor);
      const fullH = floorY + 0.06;
      for (let st = 0; st < 3; st++) {
        const stepH = fullH * ((3 - st) / 3);
        const stepDepth = 0.56;
        const stepFullH = stepH + 0.65; const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(2.9, stepFullH, stepDepth + 0.06), st % 2 === 0 ? MAT.stoneTrim : MAT.foundation);
        stepMesh.position.set(0, stepH - stepFullH * 0.5, d * 0.5 + 0.28 + st * stepDepth);
        stepMesh.castShadow = false; stepMesh.receiveShadow = true;
        foundGroup.add(stepMesh);
      }
      mergeGroupByMaterial(foundGroup); root.add(foundGroup);

      if (window.registerDamageable) {
        window.registerDamageable({ alive: true, mesh: foundGroup, position: new THREE.Vector3(x, groundY, z), onDamage() {} });
      }
      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      function localToWorld(lx, lz) { return { x: x + lx * cosR + lz * sinR, z: z - lx * sinR + lz * cosR }; }
      function makeBoxCol(lx, lz, halfX, halfZ) {
        const wp = localToWorld(lx, lz);
        return window.registerDynamicCollider ? window.registerDynamicCollider({ x: wp.x, z: wp.z, r: Math.max(halfX, halfZ), isBox: true, rx: halfX, rz: halfZ, rotY: rot, topY: groundY + floorY + h }) : null;
      }

      const halfW = w * 0.5 - wallT * 0.5, halfD = d * 0.5 - wallT * 0.5;
      let destroyedWallsCount = 0, roofDamageObj = null;
      function onWallDestroyed() {
        destroyedWallsCount++;
        if (destroyedWallsCount >= 3 && roofDamageObj && roofDamageObj.alive) {
          roofDamageObj.destroyNow();
          if (window.GAME_UI_API) window.GAME_UI_API.showToast('Крыша дома обрушилась!');
        }
      }

      // Передняя стена (+Z) с дверным проёмом и двумя окнами
      const frontWallGroup = new THREE.Group(); frontWallGroup.position.set(0, floorY, halfD);
      const sidePanelW = (w - doorW) * 0.5;
      [-1, 1].forEach(side => {
        const winHolder = new THREE.Group(); winHolder.position.x = side * (doorW * 0.5 + sidePanelW * 0.5);
        createWallWithWindow(winHolder, sidePanelW + 0.03, h, wallT, 1.45, 0.95, 2.35, wallMat);
        frontWallGroup.add(winHolder);
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, doorH, wallT + 0.08), MAT.trimWood);
        jamb.position.set(side * (doorW * 0.5), doorH * 0.5, 0); frontWallGroup.add(jamb);
      });
      const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.14, h - doorH, wallT), wallMat);
      doorLintel.position.set(0, doorH + (h - doorH) * 0.5, 0); doorLintel.castShadow = true; frontWallGroup.add(doorLintel);
      mergeGroupByMaterial(frontWallGroup); root.add(frontWallGroup);

      const frontCols = [
        makeBoxCol(-(doorW * 0.5 + sidePanelW * 0.5), halfD, sidePanelW * 0.5, wallT * 0.5),
        makeBoxCol( (doorW * 0.5 + sidePanelW * 0.5), halfD, sidePanelW * 0.5, wallT * 0.5)
      ];
      makeDestructiblePart(frontWallGroup, 180, wallColorHex, frontCols, onWallDestroyed);

      // Глухая задняя стена (-Z)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h, wallT), wallMat); backWall.frustumCulled = true;
      backWall.position.set(0, floorY + h * 0.5, -halfD); backWall.castShadow = false; backWall.receiveShadow = true; root.add(backWall);
      const backCols = [makeBoxCol(0, -halfD, w * 0.5, wallT * 0.5)];
      makeDestructiblePart(backWall, 180, wallColorHex, backCols, onWallDestroyed);

      // Глухие боковые стены (-X и +X)
      [-1, 1].forEach(side => {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 1.94), wallMat);
        sideWall.position.set(side * halfW, floorY + h * 0.5, 0); sideWall.castShadow = false; sideWall.receiveShadow = true; root.add(sideWall);
        const sideCols = [makeBoxCol(side * halfW, 0, wallT * 0.5, (d - wallT * 2) * 0.5)];
        makeDestructiblePart(sideWall, 160, wallColorHex, sideCols, onWallDestroyed);
      });
      // Крыша (автоматически разрушается при поломке 3 стен)
      const roofGroup = new THREE.Group(); roofGroup.position.set(0, floorY + h, 0); const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.10, d - 0.08), MAT.trimWood); ceiling.position.y = -0.02; ceiling.receiveShadow = true; roofGroup.add(ceiling);
      const roofOver = 0.60, roofH = 1.70, slopeLen = Math.hypot((d + roofOver * 2) * 0.5, roofH), slopeAng = Math.atan2(roofH, (d + roofOver * 2) * 0.5);
      [-1, 1].forEach(side => {
        const slope = new THREE.Mesh(new THREE.BoxGeometry(w + roofOver * 2, 0.18, slopeLen + 0.16), MAT.roofTile);
        slope.position.set(0, roofH * 0.5, side * ((d + roofOver * 2) * 0.25)); slope.rotation.x = side * slopeAng;
        slope.castShadow = true; slope.receiveShadow = true; roofGroup.add(slope);
      });
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + roofOver * 2 + 0.1, 0.22, 0.28), MAT.roofTrim);
      ridge.position.set(0, roofH + 0.04, 0); roofGroup.add(ridge);

      // Треугольные фронтоны (щипцы) на боковых торцах крыши, чтобы внутри дома не было сквозных щелей
      const halfSpan = (d + roofOver * 0.4) * 0.5;
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-halfSpan, -0.05);
      gableShape.lineTo(halfSpan, -0.05);
      gableShape.lineTo(0, roofH + 0.02);
      gableShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: wallT, bevelEnabled: false });
      gableGeo.rotateY(Math.PI * 0.5);
      [-1, 1].forEach(side => {
        const gable = new THREE.Mesh(gableGeo, wallMat);
        gable.position.set(side * halfW - wallT * 0.5, 0, 0);
        gable.castShadow = true; gable.receiveShadow = true;
        roofGroup.add(gable);
      });

      mergeGroupByMaterial(roofGroup); root.add(roofGroup);
      const rZone = { x, z, cos: Math.cos(rot), sin: Math.sin(rot), halfW: (w + roofOver * 1.8) * 0.5, halfD: (d + roofOver * 1.8) * 0.5, eaveY: groundY + floorY + h + 0.08, roofH: roofH, alive: true }; window.ROOF_ZONES = window.ROOF_ZONES || []; window.ROOF_ZONES.push(rZone); roofDamageObj = makeDestructiblePart(roofGroup, 220, 0x852e12, [], () => { rZone.alive = false; });

      function makeWorldCol(lx, lz, radius) { return makeBoxCol(lx, lz, radius, radius); }
      // Разрушаемая мебель внутри дома
      function addFurniture(buildFn, lx, lz, colR, hp, colHex, onBreak) { const fGrp = new THREE.Group(); fGrp.userData.isInterior = true; fGrp.position.set(lx, floorY + 0.05, lz); buildFn(fGrp); mergeGroupByMaterial(fGrp); root.add(fGrp); makeDestructiblePart(fGrp, hp, colHex, [makeWorldCol(lx, lz, colR)], onBreak); }
      addFurniture(g => {
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.10, 1.10), MAT.furniture); top.position.y = 0.80;  g.add(top);
        [[-0.88, -0.42], [0.88, -0.42], [-0.88, 0.42], [0.88, 0.42]].forEach(([px, pz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.80, 0.11), MAT.trimWood); leg.position.set(px, 0.40, pz); g.add(leg);
        });
      }, -w * 0.25, -d * 0.18, 0.82, 65, 0x7c4d2b);
      addFurniture(g => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 2.30), MAT.trimWood); frame.position.y = 0.21; g.add(frame);
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 2.18), MAT.bedSheet); mattress.position.y = 0.48; g.add(mattress);
      }, w * 0.28, -d * 0.22, 1.0, 80, 0x3b6e8c, (index === 2 || index === 5) ? (() => { if (window.spawnWorldLoot) { const bp = localToWorld(w * 0.28, -d * 0.22); window.spawnWorldLoot(bp.x, bp.z, { id: "bear_feed", name: "Корм", desc: "Вкусная каша для мишки", type: "feed", count: 1, icon: "🥣", customY: groundY + floorY + 0.08 }); } }) : null); if (window.spawnWorldLoot) { const feedItem = () => ({ id: "bear_feed", name: "Корм", desc: "Вкусная каша для мишки", type: "feed", count: 1, icon: "🥣" }); if (index === 0 || index === 3 || index === 7) { const tp = localToWorld(-w * 0.25 + 0.25, -d * 0.18); const it = feedItem(); it.customY = groundY + floorY + 0.90; window.spawnWorldLoot(tp.x, tp.z, it); } else if (index === 1 || index === 4 || index === 8) { const up = localToWorld(-w * 0.25 - 0.15, -d * 0.18 + 0.10); const it = feedItem(); it.customY = groundY + floorY + 0.08; window.spawnWorldLoot(up.x, up.z, it); } }

      // Сундук с оружием и лутом внутри дома
      if (window.createDetailedChest) {
        const chestPos = localToWorld(0, -d * 0.34);
        window.createDetailedChest(chestPos.x, chestPos.z, rot, HOUSE_CHEST_LOOT[index % HOUSE_CHEST_LOOT.length]);
      }

      root.userData.isBuilding = true; if (window.LocationManager) window.LocationManager.registerObject(root); else scene.add(root);
      return root;
    }

    // 8. Большой костёр с горящей чёрной автопокрышкой, чёрным дымом и хрустом дров в центре площади
    function buildVillageCampfire(cx, cz) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(cx, cz) : 0;
      const fireRoot = new THREE.Group();
      fireRoot.position.set(cx, gy, cz);

      // Кольцо камней вокруг кострища + кучка золы и тлеющих углей
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.92 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.05, 0), stoneMat);
        st.position.set(Math.cos(a) * 1.25, 0.12, Math.sin(a) * 1.25);
        st.rotation.set(i * 0.7, i * 1.1, 0.3);
        st.scale.set(1.2, 0.75, 1.0);
        fireRoot.add(st);
      }

      const ashBed = new THREE.Mesh(
        new THREE.CylinderGeometry(1.08, 1.18, 0.10, 16),
        new THREE.MeshStandardMaterial({ color: 0x1c1917, emissive: 0x7c2d12, emissiveIntensity: 0.55, roughness: 0.95 })
      );
      ashBed.position.y = 0.05;
      fireRoot.add(ashBed);

      // Обугленные поленья шалашиком
      const logMat = new THREE.MeshStandardMaterial({ color: 0x261710, emissive: 0x451a03, emissiveIntensity: 0.35, roughness: 0.9 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.45, 7), logMat);
        log.position.set(Math.cos(a) * 0.36, 0.34, Math.sin(a) * 0.36);
        log.rotation.set(Math.sin(a) * 0.68, 0, -Math.cos(a) * 0.68);
        fireRoot.add(log);
      }

      // Горящая чёрная автопокрышка с протектором поверх костра
      const tireGroup = new THREE.Group();
      tireGroup.position.set(0.08, 0.34, -0.05);
      tireGroup.rotation.set(0.24, 0.4, -0.18);
      const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111317, emissive: 0x3b0d04, emissiveIntensity: 0.4, roughness: 0.85, metalness: 0.15 });
      const tireMain = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.19, 12, 24), rubberMat);
      tireMain.rotation.x = Math.PI / 2;
      tireGroup.add(tireMain);
      for (let t = 0; t < 16; t++) {
        const ta = (t / 16) * Math.PI * 2;
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.06), rubberMat);
        lug.position.set(Math.cos(ta) * 0.74, 0, Math.sin(ta) * 0.74);
        lug.rotation.y = -ta;
        tireGroup.add(lug);
      }
      fireRoot.add(tireGroup);

      // Текстура живого пламени и клубов чёрного дыма
      function makeSoftBlobTex(isFlame) {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
        const ctx = cv.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        if (isFlame) {
          g.addColorStop(0.0, 'rgba(255, 250, 210, 1.0)');
          g.addColorStop(0.35, 'rgba(255, 145, 20, 0.88)');
          g.addColorStop(0.75, 'rgba(220, 38, 12, 0.35)');
          g.addColorStop(1.0, 'rgba(180, 20, 0, 0.0)');
        } else {
          g.addColorStop(0.0, 'rgba(18, 18, 22, 0.82)');
          g.addColorStop(0.50, 'rgba(28, 28, 34, 0.45)');
          g.addColorStop(1.0, 'rgba(35, 35, 42, 0.0)');
        }
        ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(cv);
      }

      const flameTex = makeSoftBlobTex(true);
      const smokeTex = makeSoftBlobTex(false);

      const flames = [];
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: flameTex, color: 0xffb74d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
        }));
        sp.renderOrder = 12;
        const a = (i / 6) * Math.PI * 2;
        const r = (i % 3) * 0.15;
        sp.position.set(Math.cos(a) * r, 0.42 + (i % 4) * 0.12, Math.sin(a) * r);
        sp.scale.set(0.58, 0.92, 1);
        fireRoot.add(sp);
        flames.push({ sp, phase: i * 1.13, baseX: sp.position.x, baseZ: sp.position.z, baseY: sp.position.y });
      }

      // Клубы чёрного дыма от горящей покрышки (поднимаются вверх и плавно растворяются)
      const smokes = [];
      const SM_COUNT = 10;
      for (let i = 0; i < SM_COUNT; i++) {
        const mat = new THREE.SpriteMaterial({ map: smokeTex, color: 0x16171a, transparent: true, opacity: 0, depthWrite: false, depthTest: true });
        const sp = new THREE.Sprite(mat);
        sp.renderOrder = 10;
        fireRoot.add(sp);
        smokes.push({
          sp, mat,
          age: (i / SM_COUNT) * 4.2,
          maxAge: 3.8 + (i % 5) * 0.25,
          vx: ((i % 7) - 3) * 0.14,
          vz: ((i % 5) - 2) * 0.14,
          vy: 1.85 + (i % 4) * 0.25
        });
      }

      mergeGroupByMaterial(fireRoot); fireRoot.userData.isBuilding = true; if (window.LocationManager) window.LocationManager.registerObject(fireRoot);
      else scene.add(fireRoot);

      if (window.registerDynamicCollider) {
        window.registerDynamicCollider({ x: cx, z: cz, r: 1.32, topY: gy + 0.9 });
      }

      // Процедурный звук хруста и потрескивания дров (Web Audio API)
      let audioCtx = null, crackleTimer = 0;
      function playWoodCrackle(volume) {
        if (volume <= 0.01) return;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          if (!audioCtx) audioCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC());
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const dur = 0.035 + Math.random() * 0.055;
          const bufLen = Math.floor(audioCtx.sampleRate * dur);
          const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
          const data = buf.getChannelData(0);
          for (let j = 0; j < bufLen; j++) {
            const env = Math.exp(-j / (bufLen * 0.28));
            data[j] = (Math.random() * 2 - 1) * env * (Math.random() > 0.65 ? 1.0 : 0.25);
          }
          const src = audioCtx.createBufferSource(); src.buffer = buf;
          const filter = audioCtx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 1100 + Math.random() * 1900;
          filter.Q.value = 1.4;
          const gain = audioCtx.createGain();
          gain.gain.setValueAtTime(volume * (0.22 + Math.random() * 0.28), now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
          src.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
          src.start(now);
        } catch (_) {}
      }

      let fireUpgraded=false,jetCd=0;const fireJets=[],burningMobs=new Map(),jetGeo=new THREE.SphereGeometry(0.18,6,6),jetMat=new THREE.MeshBasicMaterial({color:0xff9800,transparent:true,opacity:0.88,blending:THREE.AdditiveBlending,depthWrite:false}),burnFlameMat=new THREE.SpriteMaterial({map:flameTex,color:0xffb74d,transparent:true,opacity:0.86,blending:THREE.AdditiveBlending,depthWrite:false});if(window.registerInteractable)window.registerInteractable({position:new THREE.Vector3(cx,gy+0.9,cz),radius:2.8,get label(){return fireUpgraded?"🔥 Защитный костёр (Активен)":"🔥 Улучшить костёр ($ 50 000)";},onInteract(){if(fireUpgraded)return;const st=window.GAME_STATE,api=window.GAME_UI_API;if(!st||(st.money||0)<50000){if(api)api.showToast("Нужно $ 50 000 (у вас $ "+(st?st.money:0)+")");return;}st.money-=50000;fireUpgraded=true;const ring=new THREE.Mesh(new THREE.TorusGeometry(1.38,0.08,8,24),new THREE.MeshStandardMaterial({color:0xfacc15,emissive:0xd97706,emissiveIntensity:0.8}));ring.rotation.x=Math.PI/2;ring.position.y=0.18;fireRoot.add(ring);if(api){if(st.backpackOpen)api.renderBackpack();api.showToast("🔥 Костёр улучшен! Он сжигает врагов в радиусе деревни!");}}});let totalT = 0;
      return function updateCampfire(dt) {
        totalT += dt;
        // Анимация языков пламени
        for (let i = 0; i < flames.length; i++) {
          const f = flames[i];
          const w1 = Math.sin(totalT * 11.5 + f.phase);
          const w2 = Math.cos(totalT * 16.0 + f.phase * 1.7);
          f.sp.position.x = f.baseX + w1 * 0.09;
          f.sp.position.z = f.baseZ + w2 * 0.09;
          f.sp.position.y = f.baseY + Math.abs(w1) * 0.12;
          f.sp.scale.set(0.54 + w2 * 0.11, 0.86 + w1 * 0.18, 1);
        }

        // Подъём и полное растворение чёрного дыма вверху
        for (let i = 0; i < smokes.length; i++) {
          const s = smokes[i];
          s.age += dt;
          if (s.age >= s.maxAge) {
            s.age = 0;
            s.sp.position.set((Math.random() - 0.5) * 0.45, 0.85, (Math.random() - 0.5) * 0.45);
          }
          const p = s.age / s.maxAge;
          s.sp.position.x += (s.vx + Math.sin(totalT * 1.4 + i) * 0.25) * dt;
          s.sp.position.z += (s.vz + Math.cos(totalT * 1.2 + i) * 0.25) * dt;
          s.sp.position.y += s.vy * dt;
          const sc = 0.75 + p * 3.1;
          s.sp.scale.set(sc, sc, 1);
          // Плавно появляется у покрышки и полностью исчезает к верху (p -> 1)
          const fadeIn = Math.min(1, p * 5.0);
          const fadeOut = Math.pow(Math.max(0, 1.0 - p), 1.6);
          s.mat.opacity = 0.72 * fadeIn * fadeOut;
        }

        // Хруст и потрескивание дров в зависимости от расстояния до игрока
        if(fireUpgraded){jetCd-=dt;if(jetCd<=0&&Array.isArray(window.__DAMAGEABLE_TARGETS)){jetCd=0.36;let best=null,bd=44.5;for(const t of window.__DAMAGEABLE_TARGETS){if(!t||!t.alive||!t.isNpc||!t.position)continue;const d=Math.hypot(t.position.x-cx,t.position.z-cz);if(d<bd&&!burningMobs.has(t)){bd=d;best=t;}}if(!best)for(const t of window.__DAMAGEABLE_TARGETS){if(t&&t.alive&&t.isNpc&&t.position&&Math.hypot(t.position.x-cx,t.position.z-cz)<44.5){best=t;break;}}if(best){const jm=new THREE.Mesh(jetGeo,jetMat);jm.position.set(cx,gy+0.85,cz);scene.add(jm);fireJets.push({m:jm,t:best,p:0});}}for(let i=fireJets.length-1;i>=0;i--){const j=fireJets[i];j.p+=dt*2.8;if(!j.t||!j.t.alive||j.p>=1){if(j.t&&j.t.alive&&!burningMobs.has(j.t)){const bg=new THREE.Group();for(let k=0;k<3;k++){const sp=new THREE.Sprite(burnFlameMat);sp.position.set((k-1)*0.22,0.55+(k%2)*0.35,((k%2)-0.5)*0.2);sp.scale.set(0.65,1.05,1);bg.add(sp);}if(j.t.mesh)j.t.mesh.add(bg);burningMobs.set(j.t,{bg,tick:0.4,life:14.0,rz0:j.t.mesh?j.t.mesh.rotation.z:0});}scene.remove(j.m);fireJets.splice(i,1);}else{const tp=j.t.position;j.m.position.set(cx+(tp.x-cx)*j.p,gy+0.85+((tp.y+0.9)-(gy+0.85))*j.p+Math.sin(j.p*Math.PI)*1.6,cz+(tp.z-cz)*j.p);j.m.scale.setScalar(0.7+Math.sin(j.p*Math.PI)*0.9);}}burningMobs.forEach((b,t)=>{b.life-=dt;b.tick-=dt;if(!t.alive||b.life<=0){if(b.bg.parent)b.bg.parent.remove(b.bg);if(t.mesh)t.mesh.rotation.z=b.rz0;burningMobs.delete(t);return;}if(t.mesh)t.mesh.rotation.z=b.rz0+Math.sin(totalT*11+b.life)*0.16;b.bg.children.forEach((sp,idx)=>{sp.scale.y=0.9+Math.sin(totalT*15+idx)*0.25;});if(b.tick<=0){b.tick=0.55;if(typeof t.onDamage==="function")t.onDamage(18,t.position,"campfire");}});}if (player && player.root) {
          const dist = Math.hypot(player.root.position.x - cx, player.root.position.z - cz);
          if (dist < 18.0 && !window.__GAME_PAUSED) {
            crackleTimer -= dt;
            if (crackleTimer <= 0) {
              crackleTimer = 0.07 + Math.random() * 0.26;
              const masterVol = (window.getMasterVol ? window.getMasterVol(1.0) : 0.08);
              const distFactor = Math.pow(1.0 - dist / 18.0, 1.4);
              playWoodCrackle(distFactor * masterVol);
            }
          }
        }
      };
    }

    function createDualBossSignpost(sx,sz,signs){const gy=window.getTerrainHeight?window.getTerrainHeight(sx,sz):0,g=new THREE.Group();g.position.set(sx,gy,sz);const pm=new THREE.MeshStandardMaterial({color:0x3f2310,roughness:0.88}),capM=new THREE.MeshStandardMaterial({color:0x27272a,metalness:0.7,roughness:0.35}),post=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,3.75,10),pm);post.position.y=1.87;post.castShadow=true;const topCap=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.22,10),capM);topCap.position.y=3.84;g.add(post,topCap);signs.forEach(sg=>{const arm=new THREE.Group();arm.position.y=sg.y;arm.rotation.y=Math.atan2(sg.tx-sx,sg.tz-sz);const ring=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.145,0.24,10),capM);arm.add(ring);const mkTex=flip=>{const cv=document.createElement("canvas");cv.width=512;cv.height=160;const x=cv.getContext("2d");x.fillStyle="#241409";x.fillRect(0,0,512,160);x.strokeStyle=sg.col;x.lineWidth=10;x.strokeRect(8,8,496,144);x.fillStyle="#fef3c7";x.font="900 48px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(flip?("◀  "+sg.title):(sg.title+"  ▶"),256,82);return new THREE.CanvasTexture(cv);};const sideM=new THREE.MeshStandardMaterial({color:0x241409,roughness:0.75}),mR=new THREE.MeshStandardMaterial({map:mkTex(false),roughness:0.45}),mL=new THREE.MeshStandardMaterial({map:mkTex(true),roughness:0.45});const board=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.52,1.88),[mR,mL,sideM,sideM,sideM,sideM]);board.position.set(0,0,0.98);board.castShadow=true;const tip=new THREE.Mesh(new THREE.ConeGeometry(0.34,0.52,4),new THREE.MeshStandardMaterial({color:sg.col,roughness:0.35}));tip.rotation.set(Math.PI/2,Math.PI/4,0);tip.scale.set(0.24,1,1.1);tip.position.set(0,0,2.16);arm.add(board,tip);g.add(arm);});g.userData.isBuilding=true;if(window.LocationManager)window.LocationManager.registerObject(g);else scene.add(g);const sc=window.registerDynamicCollider?window.registerDynamicCollider({x:sx,z:sz,r:0.38,topY:gy+3.8}):null;makeDestructiblePart(g,95,0x5c3419,sc?new Array(sc):new Array());}buildCenterGreyGravelPlaza();
    const updateCampfire = buildVillageCampfire(0, -6.5); createDualBossSignpost(0, 45.5, new Array({tx:-513,tz:330,title:"🐍 ЗМЕЙ",col:"#34d399",y:3.18},{tx:383,tz:841,title:"🦣 МАМОНТ",col:"#38bdf8",y:2.38}));
    const defs = Array.isArray(window.HOUSE_DEFS) ? window.HOUSE_DEFS : [];
    const count = defs.length || 10;
    for (let i = 0; i < count; i++) buildSingleHouse(defs[i] || {}, i, count);
    if (window.bakeWorldShadows) window.bakeWorldShadows();

    return function updateBuildings(dt) {
      if (updateCampfire && !window.__LAST_FAR_H) updateCampfire(dt); if (player && player.root) { const farV = !!window.__FLY_MODE || Math.hypot(player.root.position.x, player.root.position.z) > 54; if (window.__V1_INT_FAR !== farV) { window.__V1_INT_FAR = farV; scene.traverse(o => { if (o && o.userData && o.userData.isInterior) o.visible = !farV; }); } }
      for (let i = activeDebris.length - 1; i >= 0; i--) {
        const dObj = activeDebris[i]; dObj.age += dt;
        if (dObj.age >= 4.5 || !dObj.group.parent) { activeDebris.splice(i, 1); continue; }
        for (let p = 0; p < dObj.pieces.length; p++) {
          const pc = dObj.pieces[p]; pc.vy -= 16.5 * dt;
          pc.mesh.position.x += pc.vx * dt; pc.mesh.position.y += pc.vy * dt; pc.mesh.position.z += pc.vz * dt;
          pc.mesh.rotation.x += pc.rx * dt; pc.mesh.rotation.z += pc.rz * dt;
          const gy = (window.getTerrainHeight ? window.getTerrainHeight(pc.mesh.position.x, pc.mesh.position.z) : 0) + 0.12;
          if (pc.mesh.position.y < gy) { pc.mesh.position.y = gy; pc.vy = Math.abs(pc.vy) * 0.28; pc.vx *= 0.65; pc.vz *= 0.65; }
        }
      }
    };
  };
})();
