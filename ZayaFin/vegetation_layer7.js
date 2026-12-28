// =============================================================================
// [LAYER 07: REALISTIC PALMS, FRUIT TREES, LILAC BUSHES & DESTRUCTION]
// =============================================================================
(function() {
  window.initVegetationLayer = function(scene, player) {
        function batchStaticTreeMeshes(rootGrp, skipList) {
      const buckets = new Map();
      const toRemove = [];
      rootGrp.updateMatrixWorld(true);
      const invRoot = rootGrp.matrixWorld.clone().invert();
      rootGrp.traverse(ch => {
        if (!ch.isMesh || !ch.geometry || !ch.material || Array.isArray(ch.material)) return;
        if (skipList && skipList.indexOf(ch) !== -1) return;
        let g = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone();
        g.applyMatrix4(invRoot.clone().multiply(ch.matrixWorld));
        if (!buckets.has(ch.material)) buckets.set(ch.material, { geos: [], cast: ch.castShadow });
        const b = buckets.get(ch.material);
        b.geos.push(g);
        b.cast = b.cast || ch.castShadow;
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
        rootGrp.add(mesh);
      });
    }
    const trees = [];

    const MAT = {
      palmBark:    new THREE.MeshStandardMaterial({ color: 0x6e5036, roughness: 0.88 }),
      palmRing:    new THREE.MeshStandardMaterial({ color: 0x4d3623, roughness: 0.92 }),
      palmLeaf:    new THREE.MeshStandardMaterial({ color: 0x2a7833, roughness: 0.62, side: THREE.DoubleSide }),
      palmLeafTop: new THREE.MeshStandardMaterial({ color: 0x3b9445, roughness: 0.58, side: THREE.DoubleSide }),
      coco:        new THREE.MeshStandardMaterial({ color: 0x523118, roughness: 0.82 }),
      appleBark:   new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.90 }),
      cherryBark:  new THREE.MeshStandardMaterial({ color: 0x42231a, roughness: 0.90 }),
      appleLeaf1:  new THREE.MeshStandardMaterial({ color: 0x2b7530, roughness: 0.76 }),
      appleLeaf2:  new THREE.MeshStandardMaterial({ color: 0x3a8f3f, roughness: 0.72 }),
      cherryLeaf1: new THREE.MeshStandardMaterial({ color: 0x347d38, roughness: 0.76 }),
      cherryLeaf2: new THREE.MeshStandardMaterial({ color: 0x479c4b, roughness: 0.72 }),
      appleFruit:  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }),
      cherryFruit: new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.25 }),
      lilacStem:   new THREE.MeshStandardMaterial({ color: 0x463222, roughness: 0.92 }),
      lilacLeaf1:  new THREE.MeshStandardMaterial({ color: 0x28662c, roughness: 0.80 }),
      lilacLeaf2:  new THREE.MeshStandardMaterial({ color: 0x367d3b, roughness: 0.76 }),
      lilacPurple: new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.62 }),
      lilacPink:   new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.60 }),
      lilacWhite:  new THREE.MeshStandardMaterial({ color: 0xf3e8ff, roughness: 0.58 })
    };

    const GEO = {
      palmSeg:    new THREE.CylinderGeometry(0.17, 0.23, 0.82, 6),
      palmCollar: new THREE.TorusGeometry(0.21, 0.032, 5, 8),
      coco:       new THREE.SphereGeometry(0.145, 6, 5),
      palmBlade:  new THREE.PlaneGeometry(0.48, 0.78),
      trunkMain:  new THREE.CylinderGeometry(0.20, 0.34, 2.35, 10),
      rootFlare:  new THREE.CylinderGeometry(0.08, 0.18, 0.85, 7),
      branch:     new THREE.CylinderGeometry(0.08, 0.15, 1.35, 8),
      canopyLg:   new THREE.DodecahedronGeometry(1.65, 0),
      canopyMd:   new THREE.DodecahedronGeometry(1.22, 0),
      canopySm:   new THREE.DodecahedronGeometry(0.88, 0),
      apple:      new THREE.SphereGeometry(0.135, 6, 5),
      cherry:     new THREE.SphereGeometry(0.08, 6, 5),
      bushStem:   new THREE.CylinderGeometry(0.03, 0.06, 0.75, 6),
      bushLg:     new THREE.DodecahedronGeometry(0.76, 0),
      bushMd:     new THREE.DodecahedronGeometry(0.54, 0),
      lilacCone:  new THREE.ConeGeometry(0.15, 0.38, 5)
    };
    GEO.palmCollar.rotateX(Math.PI / 2);

    function isClearZone(x, z) {
      if (x * x + z * z < 14 * 14) return false;
      if (x > -72 && x < 85 && z > -46 && z < 38) return false;
      return true;
    }

    function isTooCloseToTree(x, z, minDist) {
      for (let i = 0; i < trees.length; i++) {
        const dx = x - trees[i].x, dz = z - trees[i].z;
        if (dx * dx + dz * dz < minDist * minDist) return true;
      }
      return false;
    }

    function createTreeEntity(type, x, z, scale) {
      const groundY = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, groundY, z);
      root.rotation.y = Math.random() * Math.PI * 2;
      root.scale.setScalar(scale);

      const fruits = [];
      let trunkR = 0.28;

      if (type === 'palm') {
        trunkR = 0.24;
        let curY = 0, curX = 0;
        const lean = 0.06 + Math.random() * 0.11;
        const segCount = 6 + (Math.floor(scale * 10) % 3);
        for (let s = 0; s < segCount; s++) {
          const seg = new THREE.Mesh(GEO.palmSeg, MAT.palmBark);
          seg.position.set(curX, curY + 0.40, 0);
          seg.rotation.z = -lean * (s * 0.34);
          seg.castShadow = true;
          root.add(seg);

          const ring = new THREE.Mesh(GEO.palmCollar, MAT.palmRing);
          ring.position.set(curX, curY + 0.78, 0);
          ring.rotation.z = -lean * (s * 0.34);
          root.add(ring);

          curX += Math.sin(lean * (s * 0.34)) * 0.68;
          curY += 0.78;
        }
        const crown = new THREE.Group();
        crown.position.set(curX, curY, 0);
        root.add(crown);

        for (let c = 0; c < 4; c++) {
          const ca = (c / 4) * Math.PI * 2 + 0.3;
          const coco = new THREE.Mesh(GEO.coco, MAT.coco);
          coco.position.set(Math.cos(ca) * 0.22, -0.14, Math.sin(ca) * 0.22);
          crown.add(coco);
          fruits.push(coco);
        }
        for (let f = 0; f < 10; f++) {
          const frond = new THREE.Group();
          frond.rotation.y = (f / 10) * Math.PI * 2 + (f % 2) * 0.12;
          const isUpper = f >= 5;
          const arch = isUpper ? 0.35 : 0.82;
          const lMat = isUpper ? MAT.palmLeafTop : MAT.palmLeaf;
          for (let p = 0; p < 5; p++) {
            const blade = new THREE.Mesh(GEO.palmBlade, lMat);
            blade.scale.setScalar(1.0 - p * 0.11);
            blade.position.set(0, -p * 0.17 * arch, 0.42 + p * 0.58);
            blade.rotation.x = Math.PI / 2 + (isUpper ? 0.08 : 0.24) + p * 0.17;
            frond.add(blade);
          }
          crown.add(frond);
        }
      } else {
        const isApple = (type === 'apple');
        trunkR = isApple ? 0.34 : 0.28;
        const bMat = isApple ? MAT.appleBark : MAT.cherryBark;
        const lMat1 = isApple ? MAT.appleLeaf1 : MAT.cherryLeaf1;
        const lMat2 = isApple ? MAT.appleLeaf2 : MAT.cherryLeaf2;

        const trunk = new THREE.Mesh(GEO.trunkMain, bMat);
        trunk.position.y = 1.15;
        trunk.castShadow = true;
        root.add(trunk);

        // Мощные корни у основания ствола
        for (let r = 0; r < 4; r++) {
          const ra = (r / 4) * Math.PI * 2 + 0.4;
          const rt = new THREE.Mesh(GEO.rootFlare, bMat);
          rt.position.set(Math.cos(ra) * 0.28, 0.32, Math.sin(ra) * 0.28);
          rt.rotation.set(Math.sin(ra) * 0.48, 0, -Math.cos(ra) * 0.48);
          root.add(rt);
        }

        // Раскидистые скелетные ветви
        const branches = [
          [-0.55, 2.35, 0.25, 0.52, -0.25],
          [0.58, 2.40, -0.20, -0.55, 0.20],
          [0.10, 2.45, 0.55, -0.10, -0.52]
        ];
        branches.forEach(([bx, by, bz, rz, rx]) => {
          const br = new THREE.Mesh(GEO.branch, bMat);
          br.position.set(bx, by, bz);
          br.rotation.set(rx, 0, rz);
          br.castShadow = true;
          root.add(br);
        });

        // Многоярусная пышная крона двух оттенков
        const cTop = new THREE.Mesh(GEO.canopyLg, lMat2);
        cTop.position.set(0, 3.45, 0);
        cTop.castShadow = true;
        root.add(cTop);

        [[-1.15, 2.95, 0.45], [1.18, 3.00, -0.35], [0.25, 3.05, 1.12], [-0.35, 2.90, -1.05]].forEach(([px, py, pz], idx) => {
          const sc = new THREE.Mesh(GEO.canopyMd, idx % 2 === 0 ? lMat1 : lMat2);
          sc.position.set(px, py, pz);
          sc.castShadow = true;
          root.add(sc);
        });

        [[-0.75, 3.65, -0.55], [0.80, 3.60, 0.50]].forEach(([px, py, pz]) => {
          const sm = new THREE.Mesh(GEO.canopySm, lMat2);
          sm.position.set(px, py, pz);
          root.add(sm);
        });

        const fGeo = isApple ? GEO.apple : GEO.cherry;
        const fMat = isApple ? MAT.appleFruit : MAT.cherryFruit;
        const cnt = isApple ? 6 : 8;
        for (let k = 0; k < cnt; k++) {
          const fa = (k / cnt) * Math.PI * 2 + 0.35;
          const fm = new THREE.Mesh(fGeo, fMat);
          fm.position.set(Math.cos(fa) * 1.32, 2.45 + (k % 3) * 0.28, Math.sin(fa) * 1.32);
          root.add(fm);
          fruits.push(fm);
        }
      }
      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      const collider = window.registerDynamicCollider
        ? window.registerDynamicCollider({ x, z, r: trunkR * scale + 0.22, topY: groundY + 5.2 * scale })
        : null;

      const treeData = {
        type, x, z, root, collider, fruits,
        harvested: false, hp: type === 'palm' ? 95 : 135, alive: true,
        shakeTimer: 0, fallProgress: 0,
        fallDirX: (Math.random() - 0.5) * 2, fallDirZ: (Math.random() - 0.5) * 2
      };
      const fLen = Math.hypot(treeData.fallDirX, treeData.fallDirZ) || 1;
      treeData.fallDirX /= fLen; treeData.fallDirZ /= fLen;

      function harvestOnce() {
        if (treeData.harvested || !treeData.alive) return false;
        treeData.harvested = true;
        treeData.shakeTimer = 0.55;
        if (treeData.fruits.length > 0) treeData.fruits.pop().visible = false;
        if (window.spawnWorldLoot) {
          const ang = (player && player.root) ? Math.atan2(player.root.position.z - z, player.root.position.x - x) : Math.random() * Math.PI * 2; const dist = 1.45;
          const itemObj = type === 'apple'
            ? { id: 'apple', name: 'Спелое яблоко', type: 'heal', heal: 15, count: 1, icon: '🍎' }
            : (type === 'cherry'
              ? { id: 'cherry', name: 'Горсть вишни', type: 'heal', heal: 10, count: 1, icon: '🍒' }
              : { id: 'coconut', name: 'Свежий кокос', type: 'heal', heal: 20, count: 1, icon: '🥥' });
          window.spawnWorldLoot(x + Math.cos(ang) * dist, z + Math.sin(ang) * dist, itemObj);
        }
        return true;
      }

      if (window.registerInteractable) {
        const labels = { apple: 'Пнуть яблоню (сбить яблоко)', cherry: 'Встряхнуть вишню (сбить ягоды)', palm: 'Потрясти пальму (сбить кокос)' };
        const treeInteract = {
          position: new THREE.Vector3(x, groundY + 1.1, z),
          radius: 2.4,
          label: labels[type] || 'Потрясти дерево',
          onInteract() {
            if (!treeData.alive || treeData.harvested) return;
            harvestOnce();
            treeInteract.disabled = true; treeInteract.radius = 0;
            if (window.GAME_UI_API) window.GAME_UI_API.showToast(type === 'palm' ? 'Кокос упал на песок!' : 'Спелый плод упал на землю!');
          }
        };
        window.registerInteractable(treeInteract);
      }

      if (window.registerDamageable) {
        const dmgTarget = {
          alive: true, mesh: root, position: new THREE.Vector3(x, groundY + 1.5, z),
          onDamage(dmg, hitPos, source) {
            if (!treeData.alive) return;
            if (dmg <= 25 && source !== 'grenade' && !treeData.harvested) {
              harvestOnce();
              if (window.GAME_UI_API) window.GAME_UI_API.showToast('Вы сбили плод с дерева!');
            }
            treeData.hp -= dmg; treeData.shakeTimer = 0.28;
            if (treeData.hp <= 0) {
              treeData.alive = false; dmgTarget.alive = false;
              if (hitPos) {
                const dx = x - hitPos.x, dz = z - hitPos.z, d = Math.hypot(dx, dz) || 1;
                treeData.fallDirX = dx / d; treeData.fallDirZ = dz / d;
              }
              if (treeData.collider && window.removeDynamicCollider) {
                window.removeDynamicCollider(treeData.collider); treeData.collider = null;
              }
              if (window.GAME_UI_API) window.GAME_UI_API.showToast('Дерево повалено!');
              setTimeout(() => {
                root.traverse(ch => { if (ch.material) ch.material = ch.material.clone(); });
                if (window.scheduleFadeAndDispose) {
                  window.scheduleFadeAndDispose(root, {
                    duration: 5.0, blinkStart: 3.0,
                    onComplete: () => {     // Кустики сирени и зелени в промежутках между домами деревни
    for (let i = 0; i < 10; i++) {
      const midAng = ((i + 0.5) / 10) * Math.PI * 2;
      const b1x = Math.cos(midAng - 0.06) * 36.2, b1z = Math.sin(midAng - 0.06) * 36.2;
      const b2x = Math.cos(midAng + 0.06) * 38.4, b2z = Math.sin(midAng + 0.06) * 38.4;
      createLilacBush(b1x, b1z, 0.85 + (i % 3) * 0.12, (i % 3) + 1);
      createLilacBush(b2x, b2z, 0.78 + ((i + 1) % 3) * 0.12, i % 4);
    }

    if (window.bakeWorldShadows) window.bakeWorldShadows(); }
                  });
                }
              }, 1100);
            }
          }
        };
        window.registerDamageable(dmgTarget);
      }
      trees.push(treeData);
      return treeData;
    }
    function createLilacBush(x, z, scale, flowerStyle) {
      const groundY = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, groundY, z);
      root.rotation.y = Math.random() * Math.PI * 2;
      root.scale.setScalar(scale);

      for (let s = 0; s < 4; s++) {
        const sa = (s / 4) * Math.PI * 2 + 0.2;
        const stem = new THREE.Mesh(GEO.bushStem, MAT.lilacStem);
        stem.position.set(Math.cos(sa) * 0.16, 0.34, Math.sin(sa) * 0.16);
        stem.rotation.set(Math.sin(sa) * 0.32, 0, -Math.cos(sa) * 0.32);
        root.add(stem);
      }

      const mainB = new THREE.Mesh(GEO.bushLg, MAT.lilacLeaf1);
      mainB.position.set(0, 0.58, 0); mainB.castShadow = true; root.add(mainB);

      [[-0.48, 0.45, 0.28], [0.48, 0.48, -0.25], [0.15, 0.44, 0.48], [-0.22, 0.52, -0.44]].forEach(([bx, by, bz], idx) => {
        const sb = new THREE.Mesh(GEO.bushMd, idx % 2 === 0 ? MAT.lilacLeaf2 : MAT.lilacLeaf1);
        sb.position.set(bx, by, bz); root.add(sb);
      });

      if (flowerStyle > 0) {
        const fMat = flowerStyle === 1 ? MAT.lilacPurple : (flowerStyle === 2 ? MAT.lilacPink : MAT.lilacWhite);
        for (let f = 0; f < 11; f++) {
          const fa = (f / 11) * Math.PI * 2 + (f % 2) * 0.25, rad = 0.42 + (f % 3) * 0.16;
          const cone = new THREE.Mesh(GEO.lilacCone, fMat);
          cone.position.set(Math.cos(fa) * rad, 0.82 + (f % 3) * 0.14, Math.sin(fa) * rad);
          cone.rotation.set(Math.sin(fa) * 0.45, fa, -Math.cos(fa) * 0.45);
          root.add(cone);
        }
      }

      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      if (window.registerDynamicCollider) {
        window.registerDynamicCollider({ x, z, r: 0.72 * scale, topY: groundY + 1.35 * scale });
      }
    }

    // Центр освобождён под круговую деревню и галечную площадь

    // 2. Пальмы ТОЛЬКО на песчаном пляже вдоль воды (75 шт., разного размера)
    let palmCount = 0;
    for (let i = 0; i < 900 && palmCount < 20; i++) {
      const a = (i * 2.39996) % (Math.PI * 2), d = 915 + ((i * 67) % 95);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const y = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      if (y < 0.08 || y > 1.85 || isTooCloseToTree(x, z, 7.5)) continue;
      createTreeEntity('palm', x, z, 0.75 + ((i * 19) % 100) / 100 * 0.70);
      palmCount++;
    }

    // 3. Густая лесополоса крупных яблонь и вишен у подножия гор и куч камней (125 шт.)
    let ridgeTrees = 0;
    for (let i = 0; i < 2400 && ridgeTrees < 26; i++) {
      const a = (i * 1.7548 + (i % 7) * 0.11) % (Math.PI * 2), d = 425 + ((i * 131) % 215);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const y = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      if (y < 2.2 || y > 15.5 || isTooCloseToTree(x, z, 7.0)) continue;
      createTreeEntity((i % 3 === 0) ? 'cherry' : 'apple', x, z, 1.05 + ((i * 23) % 100) / 100 * 0.45);
      ridgeTrees++;
    }

    // 4. Много пышных кустов сирени у горы и между камнями (160 шт.)
    let ridgeBushes = 0;
    for (let i = 0; i < 2800 && ridgeBushes < 28; i++) {
      const a = (i * 2.1317 + (i % 5) * 0.17) % (Math.PI * 2), d = 415 + ((i * 149) % 245);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const y = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      if (y < 2.0 || y > 16.5) continue;
      createLilacBush(x, z, 0.85 + ((i * 29) % 100) / 100 * 0.55, i % 4);
      ridgeBushes++;
    }

        // Кустики сирени и зелени в промежутках между домами деревни
    for (let i = 0; i < 10; i++) {
      const midAng = ((i + 0.5) / 10) * Math.PI * 2;
      const b1x = Math.cos(midAng - 0.06) * 36.2, b1z = Math.sin(midAng - 0.06) * 36.2;
      const b2x = Math.cos(midAng + 0.06) * 38.4, b2z = Math.sin(midAng + 0.06) * 38.4;
      createLilacBush(b1x, b1z, 0.85 + (i % 3) * 0.12, (i % 3) + 1);
      createLilacBush(b2x, b2z, 0.78 + ((i + 1) % 3) * 0.12, i % 4);
    }

    if (window.bakeWorldShadows) window.bakeWorldShadows();

    return function updateVegetation(dt) {
      for (let i = trees.length - 1; i >= 0; i--) {
        const t = trees[i];
        if (!t.root.parent) { trees.splice(i, 1); continue; }
        if (t.shakeTimer > 0 && t.alive) {
          t.shakeTimer = Math.max(0, t.shakeTimer - dt);
          t.root.rotation.z = Math.sin(t.shakeTimer * 48) * 0.065 * (t.shakeTimer / 0.55);
        } else if (t.alive) t.root.rotation.z *= 0.85;
        if (!t.alive && t.fallProgress < 1) {
          t.fallProgress = Math.min(1, t.fallProgress + dt * 1.15);
          const ease = t.fallProgress * t.fallProgress;
          const sc = t.root.scale.x || 1;
          const crownDist = (t.type === 'palm' ? 4.4 : 3.2) * sc;
          const baseGround = window.getTerrainHeight ? window.getTerrainHeight(t.x, t.z) : t.root.position.y;
          const tipX = t.x + t.fallDirX * crownDist;
          const tipZ = t.z + t.fallDirZ * crownDist;
          const tipGround = window.getTerrainHeight ? window.getTerrainHeight(tipX, tipZ) : baseGround;
          const crownRadius = (t.type === 'palm' ? 1.05 : 1.38) * sc;
          const targetTipY = tipGround + crownRadius;
          const deltaY = targetTipY - baseGround;
          const maxTilt = Math.max(1.12, Math.min(1.52, (Math.PI * 0.5) - Math.asin(Math.max(-0.5, Math.min(0.65, deltaY / crownDist)))));
          const tilt = ease * maxTilt;
          t.root.rotation.x = t.fallDirZ * tilt;
          t.root.rotation.z = -t.fallDirX * tilt;
          t.root.position.y = baseGround + Math.sin(tilt) * 0.35 * sc;
        }
      }
    };
  };
})();







