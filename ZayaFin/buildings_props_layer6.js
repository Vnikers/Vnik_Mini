// =============================================================================
// [LAYER 06: CHESTS, DESTRUCTIBLE CRATES & PROPS]
// =============================================================================
(function() {
  window.initBuildingsAndProps = function(scene, player) {
    const chests = [];function playChestOpenSfx(){try{const c=window.getSharedAudioCtx&&window.getSharedAudioCtx();if(!c)return;const t=c.currentTime,v=(window.getMasterVol?window.getMasterVol(1):0.08),o=c.createOscillator(),g=c.createGain();o.type="triangle";o.frequency.setValueAtTime(115,t);o.frequency.exponentialRampToValueAtTime(62,t+0.24);g.gain.setValueAtTime(v*0.35,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.26);const o2=c.createOscillator(),g2=c.createGain();o2.type="sine";o2.frequency.setValueAtTime(1480,t+0.12);o2.frequency.setValueAtTime(1960,t+0.20);g2.gain.setValueAtTime(v*0.22,t+0.12);g2.gain.exponentialRampToValueAtTime(0.001,t+0.42);o2.connect(g2);g2.connect(c.destination);o2.start(t+0.12);o2.stop(t+0.43);}catch(_){}}

    function disposeObjectCompletely(obj) {
      if (!obj) return;
      const mats = new Set();
      obj.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => mats.add(m));
          else mats.add(child.material);
        }
      });
      mats.forEach(m => m.dispose());
      if (obj.parent) obj.parent.remove(obj);
      if (window.LocationManager && Array.isArray(window.LocationManager.locationObjects)) {
        const idx = window.LocationManager.locationObjects.indexOf(obj);
        if (idx !== -1) window.LocationManager.locationObjects.splice(idx, 1);
      }
    }

    window.createDetailedChest = function(x, z, rotY, lootList) {
      const groundY = window.getTerrainHeight ? window.getTerrainHeight(x, z) : 0;
      const root = new THREE.Group();
      root.position.set(x, groundY, z);
      root.rotation.y = rotY;

      root.userData.dynamic = true; const woodMat = new THREE.MeshStandardMaterial({ color: 0x694124, roughness: 0.72, metalness: 0.06 });
      const plankMat = new THREE.MeshStandardMaterial({ color: 0x523118, roughness: 0.78, metalness: 0.04 });
      const velvetMat = new THREE.MeshStandardMaterial({ color: 0x4a1525, roughness: 0.92 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x262f3d, roughness: 0.42, metalness: 0.78 });
      const chestMaterials = [woodMat, plankMat, velvetMat, goldMat, ironMat];

      const W = 1.15, H = 0.46, D = 0.72, legH = 0.06;

      // 4 угловые кованые ножки
      [[-W * 0.44, -D * 0.40], [W * 0.44, -D * 0.40], [-W * 0.44, D * 0.40], [W * 0.44, D * 0.40]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 0.11), ironMat);
        leg.position.set(lx, legH / 2, lz);
        leg.castShadow = true;
        root.add(leg);
      });

      const bodyY = legH + H / 2;

      // Корпус сундука и бархатная внутренняя вставка
      const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), woodMat);
      base.position.y = bodyY;
      base.castShadow = true;
      base.receiveShadow = true;
      root.add(base);

      const liner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.10, 0.02, D - 0.10), velvetMat);
      liner.position.y = legH + H + 0.005;
      root.add(liner);

      // Горизонтальные доски-рельеф на фасаде и спинке
      [-0.11, 0.11].forEach(dy => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.015, 0.03, D + 0.015), plankMat);
        trim.position.y = bodyY + dy;
        root.add(trim);
      });

      // Вертикальные кованые ленты с заклёпками
      [-W * 0.45, 0, W * 0.45].forEach(bx => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.075, H + 0.02, D + 0.03), ironMat);
        band.position.set(bx, bodyY, 0);
        band.castShadow = true;
        root.add(band);

        [-0.14, 0.14].forEach(ry => {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldMat);
          rivet.position.set(bx, bodyY + ry, D / 2 + 0.018);
          root.add(rivet);
        });
      });

      // Боковые кованые кольца-ручки
      [-1, 1].forEach(side => {
        const mount = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.10), ironMat);
        mount.position.set(side * (W / 2 + 0.012), bodyY + 0.03, 0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16), goldMat);
        ring.rotation.y = Math.PI / 2;
        ring.rotation.x = 0.25;
        ring.position.set(side * (W / 2 + 0.032), bodyY - 0.02, 0);
        root.add(mount, ring);
      });

      // Золотая накладка замка со скважиной
      const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.045), goldMat);
      lockPlate.position.set(0, legH + H * 0.80, D / 2 + 0.015);
      const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.065, 0.052), ironMat);
      keyhole.position.set(0, legH + H * 0.79, D / 2 + 0.018);
      root.add(lockPlate, keyhole);

      // Крышка сундука на петлях
      const __bMap=new Map(),__rm=[];root.updateMatrixWorld(true);const __inv=root.matrixWorld.clone().invert();root.traverse(m=>{if(m.isMesh&&m.geometry&&m.material){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(__inv.clone().multiply(m.matrixWorld));if(!__bMap.has(m.material))__bMap.set(m.material,[]);__bMap.get(m.material).push(g);__rm.push(m);}});__rm.forEach(m=>{if(m.parent)m.parent.remove(m);});__bMap.forEach((gs,mat)=>{let tv=0;gs.forEach(g=>tv+=g.attributes.position.count);const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3);let off=0;gs.forEach(g=>{pos.set(g.attributes.position.array,off*3);nrm.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count;g.dispose();});const bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(pos,3));bg.setAttribute("normal",new THREE.BufferAttribute(nrm,3));const bm=new THREE.Mesh(bg,mat);bm.castShadow=false;bm.receiveShadow=true;root.add(bm);}); const lidPivot = new THREE.Group();
      lidPivot.position.set(0, legH + H, -D / 2);
      root.add(lidPivot);

      [-W * 0.30, W * 0.30].forEach(hx => {
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), goldMat);
        hinge.rotation.z = Math.PI / 2;
        hinge.position.set(hx, legH + H, -D / 2 - 0.01);
        root.add(hinge);
      });

      const lidH = 0.20;
      const lidBox = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, lidH, D + 0.03), plankMat);
      lidBox.position.set(0, lidH / 2, D / 2);
      lidBox.castShadow = false;
      lidPivot.add(lidBox);

      const archGeo = new THREE.CylinderGeometry(D * 0.505, D * 0.505, W + 0.03, 18, 1, false, 0, Math.PI);
      archGeo.rotateZ(Math.PI / 2);
      const arch = new THREE.Mesh(archGeo, woodMat);
      arch.position.set(0, lidH, D / 2);
      arch.castShadow = false;
      lidPivot.add(arch);

      [-W * 0.45, 0, W * 0.45].forEach(bx => {
        const lidBand = new THREE.Mesh(new THREE.BoxGeometry(0.075, lidH + 0.02, D + 0.055), goldMat);
        lidBand.position.set(bx, lidH / 2, D / 2);
        lidPivot.add(lidBand);
      });

      const glowLight = new THREE.Mesh(new THREE.PlaneGeometry(W-0.14,D-0.14),new THREE.MeshBasicMaterial({color:0xfef08a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));glowLight.rotation.x=-Math.PI/2;glowLight.position.y=legH+H+0.02;const innerLoot=new THREE.Group();innerLoot.position.set(0,legH+H-0.065,0);for(let k=-1;k<=1;k++){const bar=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.06,0.10),goldMat);bar.position.set(k*0.24,0.03,(k%2)*0.08);innerLoot.add(bar);}root.add(glowLight, innerLoot,innerLoot);
      glowLight.position.set(0, legH + H + 0.18, 0);
      

      if (window.LocationManager) window.LocationManager.registerObject(root);
      else scene.add(root);

      const collider = window.registerDynamicCollider
        ? window.registerDynamicCollider({ x, z, r: 0.72, topY: groundY + legH + H + lidH })
        : null;

      const chestState = {
        root,
        collider,
        materials: chestMaterials,
        opened: false,
        openProgress: 0,
        fadeTimer: 0,
        lidPivot,
        glowLight, innerLoot
      };
      chests.push(chestState);

      if (window.registerInteractable) {
        const interactObj = {
          position: new THREE.Vector3(x, groundY + 0.45, z),
          radius: 2.4,
          label: 'Открыть сундук',
          onInteract() {
            if (chestState.opened) return;
            chestState.opened = true;playChestOpenSfx();
            interactObj.disabled = true;
            interactObj.radius = 0;

            chestMaterials.forEach(m => { if(false)
              m.transparent = true;
              m.opacity = 1.0;
              m.needsUpdate = true;
            });

            if (window.GAME_UI_API && window.GAME_UI_API.showToast) {
              window.GAME_UI_API.showToast('Сундук открыт!');
            }

            if (window.spawnWorldLoot && Array.isArray(lootList)) {
              lootList.forEach((item, idx) => {
                const spreadAngle = rotY + (idx - (lootList.length - 1) / 2) * 0.48;
                const dist = 1.35 + (idx % 2) * 0.25;
                const lx = x + Math.sin(spreadAngle) * dist;
                const lz = z + Math.cos(spreadAngle) * dist;
                window.spawnWorldLoot(lx, lz, item);
              });
            }
          }
        };
        window.registerInteractable(interactObj);
      }

      return Object.assign(chestState,{open(){if(chestState.opened)return;chestState.opened=true;playChestOpenSfx();chestMaterials.forEach(m=>{m.transparent=true;m.opacity=1;});}});
    }

    // Сундуки теперь спавнятся внутри каждого дома

    if (window.bakeWorldShadows) window.bakeWorldShadows();
    return function updateBuildingsAndProps(dt) {
      for (let i = chests.length - 1; i >= 0; i--) {
        const c = chests[i];
        if (!c.opened) continue;

        if (c.openProgress < 1) {
          c.openProgress = Math.min(1, c.openProgress + dt * 2.6);
          const ease = 1 - Math.pow(1 - c.openProgress, 3);
          c.lidPivot.rotation.x = -ease * 1.72; if(c.innerLoot){c.innerLoot.position.y=0.455+ease*0.035;c.innerLoot.rotation.y=ease*2.4;}
        }

        c.fadeTimer += dt;
        const baseFade = Math.max(0, 1 - c.fadeTimer / 5.0);
        // На 4-й секунде (3.0..5.0с) добавляем помигивание к прозрачности
        const blinkFactor = c.fadeTimer >= 3.0
          ? (0.55 + 0.45 * Math.sin((c.fadeTimer - 3.0) * 24.0))
          : 1.0;
        const finalOpacity = Math.max(0, Math.min(1, baseFade * blinkFactor));

        for (let m = 0; m < c.materials.length; m++) {
          c.materials[m].opacity = finalOpacity;
        }
        

        if (c.fadeTimer >= 5.0) {
          if (c.collider && window.removeDynamicCollider) {
            window.removeDynamicCollider(c.collider);
          }
          disposeObjectCompletely(c.root);
          if (window.bakeWorldShadows) window.bakeWorldShadows();
          chests.splice(i, 1);
        }
      }
    };
  };
})();




