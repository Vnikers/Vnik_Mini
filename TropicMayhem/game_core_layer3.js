// =============================================================================
// [LAYER 03: CORE GAMEPLAY SKELETON — INTERACTION (F), WORLD LOOT & LOCATIONS]
// Неизменяемый костяк игры для путешествий между локациями.
// =============================================================================
(function() {
  const style = document.createElement('style');
  style.textContent = `
    #interactPrompt {
      position: fixed; bottom: 74px; left: 50%; transform: translateX(-50%); z-index: 35;
      display: none; align-items: center; gap: 6px;
      background: rgba(10, 14, 20, 0.38); backdrop-filter: blur(4px);
      border: 1px solid rgba(212, 175, 55, 0.35); border-radius: 8px;
      padding: 3px 10px; color: rgba(248, 250, 252, 0.90); font-size: 11px; font-weight: 600;
      pointer-events: none;
    }
    #interactPrompt.visible { display: flex; }
    .interact-key {
      background: #d4af37; color: #0b0f17; font-weight: 800;
      padding: 1px 7px; border-radius: 5px; font-size: 12px;
    }
  `;
  document.head.appendChild(style);

  window.initGameCore = function(scene, player) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="interactPrompt"><span class="interact-key">F</span><span id="interactText">Взаимодействовать</span></div>
    `);

    const fadingEntities = [];
    window.scheduleFadeAndDispose = function(obj3D, opts = {}) {
      if (!obj3D) return;
      const duration = opts.duration || 5.0;
      const blinkStart = opts.blinkStart || 3.0;
      const mats = new Set();
      obj3D.traverse(ch => {
        if (ch.material) {
          const arr = Array.isArray(ch.material) ? ch.material : [ch.material];
          arr.forEach(m => { m.transparent = true; m.opacity = 1.0; m.needsUpdate = true; mats.add(m); });
        }
      });
      fadingEntities.push({
        obj: obj3D,
        mats: Array.from(mats),
        lights: opts.lights || [],
        collider: opts.collider || null,
        onComplete: opts.onComplete || null,
        timer: 0,
        duration,
        blinkStart
      });
    };

    const promptEl = document.getElementById('interactPrompt');
    const promptTextEl = document.getElementById('interactText');

    // Реестр всех интерактивных объектов текущей локации
    const interactables = []; const activeWorldLoots = [];
    let nearestTarget = null;let blinkT=0,blinkCd=2.4,lookYaw=0,lookPitch=0,lookTgtY=0,lookTgtP=0,lookCd=1.8,wasFacing=false;

    // Менеджер локаций (сохраняет инвентарь/прогресс игрока при переходе в новые миры)
    window.LocationManager = {
      currentId: 'island_01',
      locationObjects: [],
      registerObject(obj3D) { this.locationObjects.push(obj3D); scene.add(obj3D); },
      clearCurrentLocation() {
        for (const obj of this.locationObjects) scene.remove(obj);
        this.locationObjects.length = 0;
        interactables.length = 0;
      }
    };

    // Универсальная регистрация любого интерактивного объекта (лут, дверь, NPC, переход)
    window.registerInteractable = function(opts) {
      interactables.push(opts);
      return opts;
    };

    // Добавление подобранного предмета в рюкзак и авто-назначение в свободный слот 1-4 (если оружие)
    function collectItemToPlayer(itemData) {
      const st = window.GAME_STATE;
      const api = window.GAME_UI_API;
      if (!st) return;

      if (itemData.id === 'sturdy_stick' || itemData.id === 'stick' || itemData.weaponKind === 'stick') { const sm=new THREE.MeshStandardMaterial({color:0x6b4226,roughness:0.88}),st=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.034,0.72,7),sm);st.rotation.z=Math.PI/2.2;const tw=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.016,0.16,5),sm);tw.position.set(0.08,0.05,0);tw.rotation.z=0.6;mesh.add(st,tw); } else if (itemData.id === 'bone_bike') { window.__HAS_BONE_BIKE = true; } if (itemData.id === 'skeleton_bone') { const bm=new THREE.MeshStandardMaterial({color:0xf8fafc,emissive:0xfef08a,emissiveIntensity:0.25,roughness:0.4}),sh=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.38,8),bm);sh.rotation.z=Math.PI/2;[-0.19,0.19].forEach(ex=>{[-0.028,0.028].forEach(ez=>{const kn=new THREE.Mesh(new THREE.SphereGeometry(0.048,7,7),bm);kn.position.set(ex,0,ez);mesh.add(kn);});});mesh.add(sh); } else if (itemData.type === 'money') {
        st.money += itemData.amount;
        if (api) {
          if (st.backpackOpen) api.renderBackpack();
          api.showToast(`+$ ${itemData.amount.toLocaleString('ru-RU')}`);
        }
        return;
      }

      st.ammo = st.ammo || { pistol: 0, rifle: 0, shotgun: 0 };
      const AMMO_PACK = { pistol: 48, rifle: 120, shotgun: 32 };
      const GRADE_NAMES = ['', 'Зелёный', 'Синий', 'Фиолетовый', 'Золотой', 'Красный'];

      if (itemData.type === 'ammo') {
        const wKey = itemData.weaponId || 'pistol';
        const addCnt = itemData.count || AMMO_PACK[wKey] || 20;
        st.ammo[wKey] = (st.ammo[wKey] || 0) + addCnt;
        if (api) { api.refreshHotbar(); if (st.backpackOpen) api.renderBackpack(); api.showToast('Патроны +' + addCnt); }
        return;
      }

      const existing = st.items.find(i => i.id === itemData.id);
      if (existing && existing.type === 'weapon') {
        const addAmmo = AMMO_PACK[existing.id] || 20;
        st.ammo[existing.id] = (st.ammo[existing.id] || 0) + addAmmo;
        if ((existing.grade || 1) < 5) {
          existing.grade = (existing.grade || 1) + 1;
        }
        if (api) {
          api.refreshHotbar();
          if (st.backpackOpen) api.renderBackpack();
          api.showToast(existing.name + ': ' + GRADE_NAMES[existing.grade] + ' грейд | +' + addAmmo + ' патр.');
        }
        return;
      }
      if(itemData.id==="poison_gland"){if(window.__POISON_CRAFTED)return;const gIt=st.items.find(x=>x&&x.id==="poison_gland");const tot=(gIt?(gIt.count||0):0)+(itemData.count||1);if(tot>=30){st.items=st.items.filter(x=>x&&x.id!=="poison_gland");window.__POISON_CRAFTED=true;const sw=st.items.find(x=>x&&x.id==="viking_sword")||st.weaponSlots.find(x=>x&&x.id==="viking_sword");if(sw){sw.poisoned=true;sw.name="Ядовитый Меч Викингов";sw.grade=5;if(api){api.refreshHotbar();if(st.backpackOpen)api.renderBackpack();api.showToast("⚔️☣️ 30 желез собрано! Меч Викингов автоматически стал Ядовитым!");}}else{st.items.push({id:"potent_poison",name:"Мощный яд",desc:"Купите Меч Викингов — яд применится сам",type:"poison",count:1,icon:"🧪"});if(api){if(st.backpackOpen)api.renderBackpack();api.showToast("☣️ 30 желез собрано! Получен Мощный яд (авто-применится к Мечу Викингов)!");}}return;}}if (existing) {
        existing.count += (itemData.count || 1);
      } else {
        const newItem = Object.assign({ count: 1, grade: 1 }, itemData); if (newItem.type === 'weapon') { st.ammo = st.ammo || {}; st.ammo[newItem.id] = (st.ammo[newItem.id] || 0) + (AMMO_PACK[newItem.id] || 20); }
        st.items.push(newItem);
        // Если это оружие и есть свободный слот 1-4 — сразу ставим туда!
        if (newItem.type === 'weapon' && window.assignOrPickWeapon) {
          const hasFreeSlot = st.weaponSlots.some(w => w === null);
          if (hasFreeSlot) {
            window.assignOrPickWeapon(newItem);
            return;
          }
        }
      }

      if (api) {
        api.refreshHotbar();
        if (st.backpackOpen) api.renderBackpack();
        api.showToast(`Подобрано: ${itemData.icon} ${itemData.name}`);
      }
    }

    // Спавн 3D-предмета на земле в любой точке локации
    window.spawnWorldLoot = function(x, z, itemData) { if (itemData && itemData.id === "medkit") { for (let i = 0; i < activeWorldLoots.length; i++) { const ex = activeWorldLoots[i]; if (ex && !ex.collected && ex.itemData && ex.itemData.id === "medkit" && Math.hypot(ex.position.x - x, ex.position.z - z) <= 2.5) { ex.itemData.count = (ex.itemData.count || 1) + (itemData.count || 1); ex.label = "Подобрать: " + ex.itemData.icon + " " + ex.itemData.name + " (x" + ex.itemData.count + ")"; return ex; } } } if (itemData && itemData.type === "money" && itemData.amount) { for (let i = 0; i < activeWorldLoots.length; i++) { const ex = activeWorldLoots[i]; if (ex && !ex.collected && ex.itemData && ex.itemData.type === "money" && Math.hypot(ex.position.x - x, ex.position.z - z) <= 2.5) { ex.itemData.amount += itemData.amount; ex.label = "Подобрать: " + ex.itemData.icon + " " + ex.itemData.name + " ($" + ex.itemData.amount + ")"; return ex; } } }
      const y = window.getTerrainHeight(x, z);
      const group = new THREE.Group();
      group.position.set(x, y + 0.18, z);

      let color = 0x63b3ed;
      if (itemData.type === 'weapon') color = 0x4a5568;
      else if (itemData.type === 'heal') color = 0x48bb78;
      else if (itemData.type === 'grenade') color = 0xed8936;
      else if (itemData.type === 'money') color = 0xd4af37;
      else if (itemData.type === 'outfit') color = 0x38bdf8;
      else if (itemData.id === 'pork_meat') color = 0xf43f5e; else if (itemData.id === 'apple') color = 0xef4444;
      else if (itemData.id === 'cherry') color = 0xbe123c;
      else if (itemData.id === 'coconut') color = 0x92400e;


      let mesh;
      if ((itemData.id === 'wooden_stick' || itemData.type === 'weapon') && window.buildWeapon3DModel) {
        mesh = window.buildWeapon3DModel(itemData.id);
        mesh.scale.setScalar(1.35);
      } else if (itemData.id === 'apple' || itemData.id === 'cherry' || itemData.id === 'coconut') {
        mesh = new THREE.Group();
        if (itemData.id === 'apple') {
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.24, metalness: 0.08 }));
          body.scale.set(1.06, 0.92, 1.06);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
          stem.position.y = 0.13;
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshStandardMaterial({ color: 0x16a34a, side: THREE.DoubleSide }));
          leaf.position.set(0.04, 0.15, 0); leaf.rotation.set(0.5, 0.2, -0.3);
          mesh.add(body, stem, leaf);
        } else if (itemData.id === 'cherry') {
          const cMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.2, metalness: 0.1 });
          const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), cMat); b1.position.set(-0.07, -0.02, 0);
          const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), cMat); b2.position.set(0.07, 0.0, 0.02);
          const sMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
          const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6), sMat); s1.position.set(-0.035, 0.09, 0); s1.rotation.z = -0.36;
          const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6), sMat); s2.position.set(0.035, 0.09, 0.01); s2.rotation.z = 0.36;
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.045), new THREE.MeshStandardMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
          leaf.position.set(0.03, 0.17, 0); leaf.rotation.x = 0.6;
          mesh.add(b1, b2, s1, s2, leaf);
        } else {
          const coco = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.86 }));
          coco.scale.set(0.94, 1.14, 0.94);
          const eyeMat = new THREE.MeshStandardMaterial({ color: 0x271205, roughness: 0.95 });
          [[-0.035, 0.14, 0.03], [0.035, 0.14, 0.03], [0, 0.15, -0.035]].forEach(([ex, ey, ez]) => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
            eye.position.set(ex, ey, ez); mesh.add(eye);
          });
          mesh.add(coco);
        }
            } else if (itemData.id === 'pork_meat') { mesh = new THREE.Group(); const mBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })); mBody.scale.set(1.25, 0.52, 0.88); const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })); bone.rotation.z = Math.PI / 2; bone.position.x = 0.14; mesh.add(mBody, bone); } else if (itemData.id === 'bear_feed') { mesh = new THREE.Group(); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })); const mash = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 })); mash.scale.set(1, 0.35, 1); mash.position.y = 0.03; mesh.add(bowl, mash); } else if (itemData.id === 'medkit') {
        mesh = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 }));
        box.castShadow = true;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }));
        handle.position.y = 0.13;
        const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.25), wMat);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.25), wMat);
        mesh.add(box, handle, c1, c2);
      } else if (itemData.type === 'money' && itemData.id === 'banknote') {
        mesh = new THREE.Group();
        const billMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.16), billMat);
        stack.castShadow = true;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.094, 0.165), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
        const topTrim = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0xbbf7d0 }));
        topTrim.rotation.x = -Math.PI / 2; topTrim.position.y = 0.047;
        mesh.add(stack, band, topTrim);
      } else if (itemData.type === 'money') {
        mesh = new THREE.Group();
        const goldFacetMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.16 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.28 });
        const coinDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.036, 8), goldFacetMat);
        coinDisc.rotation.x = Math.PI * 0.36; coinDisc.position.y = 0.06; coinDisc.castShadow = true;
        const bevelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.135, 0.014, 8), rimMat);
        bevelFront.rotation.x = Math.PI * 0.36; bevelFront.position.set(0, 0.072, 0.015);
        mesh.add(coinDisc, bevelFront);
      } else if (itemData.id === 'poison_gland') { mesh = new THREE.Group(); const bag = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3f2e1d, emissive: 0x1a3a0a, emissiveIntensity: 0.75, roughness: 0.85 })); bag.scale.set(1.05, 1.15, 1.05); bag.position.y = 0.04; const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x4d7c0f, emissiveIntensity: 1.35 })); neck.position.y = 0.17; const aura = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.34, depthWrite: false })); aura.position.y = 0.08; mesh.add(bag, neck, aura); const stink = []; for (let st = 0; st < 4; st++) { const wisp = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 5, 10, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.78, depthWrite: false })); wisp.position.set((st - 1.5) * 0.045, 0.22 + st * 0.07, ((st % 2) - 0.5) * 0.04); mesh.add(wisp); stink.push(wisp); } group.userData.stinkWisps = stink; group.userData.poisonAura = aura; } else if (itemData.type === 'grenade') {
        mesh = new THREE.Group();
        const gMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.5, metalness: 0.45 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gMat);
        body.scale.set(0.85, 1.25, 0.85); body.castShadow = true;
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 }));
        fuse.position.y = 0.15;
        const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 6, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        pinRing.position.set(0.045, 0.15, 0);
        mesh.add(body, fuse, pinRing);
      } else {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.20, 0.26),
          new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5 })
        );
        mesh.castShadow = true;
      }
      group.add(mesh);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.26, 0.34, 20),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.14;
      group.add(ring);

      window.LocationManager.registerObject(group); if (activeWorldLoots.length >= 45) { const old = activeWorldLoots.shift(); if (old && !old.collected) { old.collected = true; scene.remove(old.mesh); const oi = interactables.indexOf(old); if (oi !== -1) interactables.splice(oi, 1); } }

      const entry = window.registerInteractable({ itemData: Object.assign({}, itemData),
        position: group.position,
        radius: 2.4,
        label: `Подобрать: ${itemData.icon} ${itemData.name}${itemData.amount ? ' ($' + itemData.amount + ')' : ((itemData.count || 1) > 1 ? ' (x' + itemData.count + ')' : '')}`,
        mesh: group,
        collected: false,
        onInteract() {
          if (this.collected) return;
          this.collected = true;
          scene.remove(this.mesh);
          const idx = interactables.indexOf(this);
          if (idx !== -1) interactables.splice(idx, 1);
          collectItemToPlayer(this.itemData || itemData);
        }
      });
      activeWorldLoots.push(entry); return entry;
    };

    // Клавиша F — универсальное взаимодействие с ближайшим объектом
    window.addEventListener('keydown', (e) => {
      if (window.__GAME_PAUSED || window.__UI_MODAL_OPEN) return;
      if (e.code === 'KeyF' && nearestTarget) {
        e.preventDefault();
        nearestTarget.onInteract();
        nearestTarget = null;
        promptEl.classList.remove('visible');
      }
    });

    // Стартовый лут спрятан в сундуках внутри 10 домов деревни

    // Обновление поиска ближайшего объекта и лёгкое вращение лута каждый кадр
        return function updateCore(dt, elapsed) {
      for (let i = fadingEntities.length - 1; i >= 0; i--) {
        const f = fadingEntities[i];
        f.timer += dt;
        const baseFade = Math.max(0, 1 - f.timer / f.duration);
        const blink = f.timer >= f.blinkStart ? (0.55 + 0.45 * Math.sin((f.timer - f.blinkStart) * 24.0)) : 1.0;
        const op = Math.max(0, Math.min(1, baseFade * blink));
        for (let m = 0; m < f.mats.length; m++) f.mats[m].opacity = op;
        for (let l = 0; l < f.lights.length; l++) f.lights[l].intensity *= op;
        if (f.timer >= f.duration) {
          if (f.collider && window.removeDynamicCollider) window.removeDynamicCollider(f.collider);
          const dMats = new Set();
          f.obj.traverse(ch => {
            if (ch.geometry) ch.geometry.dispose();
            if (ch.material) (Array.isArray(ch.material) ? ch.material : [ch.material]).forEach(m => dMats.add(m));
          });
          dMats.forEach(m => m.dispose());
          if (f.obj.parent) f.obj.parent.remove(f.obj);
          if (window.LocationManager && Array.isArray(window.LocationManager.locationObjects)) {
            const li = window.LocationManager.locationObjects.indexOf(f.obj);
            if (li !== -1) window.LocationManager.locationObjects.splice(li, 1);
          }
          if (typeof f.onComplete === 'function') f.onComplete();
          fadingEntities.splice(i, 1);
        }
      }
      for(let a=0;a<activeWorldLoots.length;a++){const l1=activeWorldLoots[a];if(!l1||l1.collected){activeWorldLoots.splice(a,1);a--;continue;}for(let b=a+1;b<activeWorldLoots.length;b++){const l2=activeWorldLoots[b];if(!l2||l2.collected)continue;const same=(l1.itemData.type==="money"&&l2.itemData.type==="money")||(l1.itemData.id&&l1.itemData.id===l2.itemData.id&&l1.itemData.type!=="weapon");if(!same)continue;const dx=l1.position.x-l2.position.x,dz=l1.position.z-l2.position.z,dd=Math.hypot(dx,dz);if(dd<=5.0){if(dd>0.65){l2.position.x+=(dx/dd)*8.5*dt;l2.position.z+=(dz/dd)*8.5*dt;l2.position.y=(window.getTerrainHeight?window.getTerrainHeight(l2.position.x,l2.position.z):0)+0.18;}else{if(l1.itemData.type==="money")l1.itemData.amount=(l1.itemData.amount||0)+(l2.itemData.amount||0);else l1.itemData.count=(l1.itemData.count||1)+(l2.itemData.count||1);l1.label="Подобрать: "+l1.itemData.icon+" "+l1.itemData.name+(l1.itemData.amount?" ($"+l1.itemData.amount+")":" (x"+l1.itemData.count+")");l1.mesh.scale.setScalar(Math.min(1.55,1.12+((l1.itemData.count||1)*0.04)));if(l1.mesh.userData.ring){l1.mesh.userData.ring.material.color.setHex(0xfef08a);l1.mesh.userData.ring.material.opacity=0.92;}l1.mesh.traverse(ch=>{if(ch.isMesh&&ch.material&&ch.material.emissive){ch.material.emissive.setHex(0xfacc15);ch.material.emissiveIntensity=0.72;}});l2.collected=true;scene.remove(l2.mesh);const ii=interactables.indexOf(l2);if(ii!==-1)interactables.splice(ii,1);activeWorldLoots.splice(b,1);b--;}}}} if(window.__AUTO_LOOT_MAGNET&&player&&player.root&&!window.__FLY_MODE){const px=player.root.position.x,pz=player.root.position.z;for(let m=activeWorldLoots.length-1;m>=0;m--){const lt=activeWorldLoots.at(m);if(!lt||lt.collected)continue;const mdx=px-lt.position.x,mdz=pz-lt.position.z,mdd=Math.hypot(mdx,mdz);if(mdd<=8.5){if(mdd>0.85){lt.position.x+=(mdx/mdd)*11.5*dt;lt.position.z+=(mdz/mdd)*11.5*dt;lt.position.y=(window.getTerrainHeight?window.getTerrainHeight(lt.position.x,lt.position.z):0)+0.22;}else{lt.onInteract();activeWorldLoots.splice(m,1);}}}}if(player&&player.headPivot&&!window.__IS_SMOKING&&!player.__ON_BONE_BIKE){const camC=window.__CAM_REF,cdC=window._cdLife||(window._cdLife=new THREE.Vector3());let facingCam=false,camRelY=0,camRelP=0;if(camC){camC.getWorldDirection(cdC);const pFwdX=Math.sin(player.root.rotation.y),pFwdZ=Math.cos(player.root.rotation.y);const dotF=-(cdC.x*pFwdX+cdC.z*pFwdZ);facingCam=dotF>0.55;const toCamX=camC.position.x-player.root.position.x,toCamZ=camC.position.z-player.root.position.z;camRelY=Math.atan2(Math.sin(Math.atan2(toCamX,toCamZ)-player.root.rotation.y),Math.cos(Math.atan2(toCamX,toCamZ)-player.root.rotation.y));camRelP=Math.max(-0.28,Math.min(0.32,(camC.position.y-(player.root.position.y+1.65))/(Math.hypot(toCamX,toCamZ)||1)));}if(facingCam&&!wasFacing&&blinkT<=0){blinkT=0.16;blinkCd=2.6;}wasFacing=facingCam;blinkCd-=dt;if(blinkCd<=0&&blinkT<=0){blinkT=0.17;blinkCd=2.4+Math.random()*2.8;}let lidV=0.05;if(blinkT>0){blinkT=Math.max(0,blinkT-dt);lidV=0.05+Math.sin((1-blinkT/0.17)*Math.PI)*1.75;}if(Array.isArray(player.upperLids))for(let li=0;li<player.upperLids.length;li++)player.upperLids.at(li).scale.y=lidV;lookCd-=dt;if(facingCam)lookCd=0.12;if(lookCd<=0){lookCd=1.5+Math.random()*2.1;if(facingCam){lookTgtY=Math.max(-0.68,Math.min(0.68,camRelY*0.88));lookTgtP=camRelP*0.72;}else{lookTgtY=(Math.random()-0.5)*0.72;lookTgtP=(Math.random()-0.3)*0.18;}}lookYaw+=(lookTgtY-lookYaw)*Math.min(1,4.5*dt);lookPitch+=(lookTgtP-lookPitch)*Math.min(1,4.5*dt);player.headPivot.rotation.y=lookYaw;player.headPivot.rotation.x=-0.04-lookPitch;player.headPivot.rotation.z=Math.sin((player.walkCycle||0)*0.5)*0.035;if(Array.isArray(player.eyeTrackers)){const exOff=Math.max(-0.005,Math.min(0.005,(lookTgtY-lookYaw)*0.014)),eyOff=Math.max(-0.004,Math.min(0.004,(lookTgtP-lookPitch)*0.012));for(let ei=0;ei<player.eyeTrackers.length;ei++){const et=player.eyeTrackers.at(ei);et.iris.position.set(et.bx+exOff,et.by+eyOff,0.125);et.pupil.position.set(et.bx+exOff*1.15,et.by+eyOff*1.15,0.129);et.glint.position.set(et.bx+0.002+exOff*1.15,et.by+0.002+eyOff*1.15,0.131);}}}let best = null, bestDist = Infinity;
      const pPos = player.root.position;

      for (let i = 0; i < interactables.length; i++) {
        const item = interactables[i]; if (item.disabled || item.radius <= 0) continue;
        const dSq = (pPos.x - item.position.x)*(pPos.x - item.position.x) + (pPos.z - item.position.z)*(pPos.z - item.position.z); if (item.mesh && dSq < 1225) { item.mesh.children[0].rotation.y = elapsed * 1.6; if (item.mesh.userData.stinkWisps) { item.mesh.userData.stinkWisps.forEach((w, idx) => { const ph = (elapsed * 1.4 + idx * 0.25) % 1; w.position.y = 0.20 + ph * 0.36; w.rotation.z = Math.sin(elapsed * 5 + idx) * 0.65; w.material.opacity = (1 - ph) * 0.8; }); if (item.mesh.userData.poisonAura) item.mesh.userData.poisonAura.scale.setScalar(0.92 + Math.sin(elapsed * 6) * 0.16); } }
        const dy = Math.abs(pPos.y - item.position.y); const d = dy <= 2.6 ? Math.hypot(pPos.x - item.position.x, pPos.z - item.position.z) : Infinity;
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          best = item;
        }
      }

      nearestTarget = best;
      if (best && !window.__UI_MODAL_OPEN && !window.__GAME_PAUSED && !window.__FLY_MODE) {
        promptTextEl.textContent = best.label;
        promptEl.classList.add('visible');
      } else {
        promptEl.classList.remove('visible');
      }
    };
  };
})();
