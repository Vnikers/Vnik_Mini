// =============================================================================
// [LAYER 09: DIRTY TENT GENERATOR — MOUSE WHEEL, SPARKING BATTERY & PHONE MENU]
// =============================================================================
(function() {
  window.initTentGeneratorLayer = function(scene, player) {
    // Ставим палатку-шатёр недалеко от костра на площади (X: 11.5, Z: -10.5), входом к костру
    const tx = 11.5, tz = -10.5;
    const rot = Math.atan2(-tx, -tz);
    const groundY = window.getTerrainHeight ? window.getTerrainHeight(tx, tz) : 0;

    const root = new THREE.Group();
    root.position.set(tx, groundY, tz);
    root.rotation.y = rot;

    // 1. Процедурная текстура грязного серого брезента и блестящей грязной клеёнки на полу
        function makeDirtyCanvasTex(baseHex, isFloor) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);

      // Размазанные широкие мазки грязи кистью и разводы
      for (let i = 0; i < 85; i++) {
        const x = (i * 97) % 512;
        const y = isFloor ? ((i * 151) % 512) : (180 + ((i * 131) % 332));
        const len = 65 + (i % 7) * 28;
        const thick = 8 + (i % 5) * 6;
        const ang = isFloor ? ((i % 9) * 0.35) : ((i % 5 - 2) * 0.14);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        grad.addColorStop(0.0, 'rgba(54, 41, 28, 0.0)');
        grad.addColorStop(0.25, isFloor ? 'rgba(38, 28, 18, 0.42)' : 'rgba(58, 44, 30, 0.38)');
        grad.addColorStop(0.75, isFloor ? 'rgba(28, 20, 12, 0.48)' : 'rgba(46, 34, 22, 0.34)');
        grad.addColorStop(1.0, 'rgba(54, 41, 28, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.5, thick, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Нижняя кайма забрызганной грязи у земли
      if (!isFloor) {
        const botGrad = ctx.createLinearGradient(0, 390, 0, 512);
        botGrad.addColorStop(0, 'rgba(45, 33, 21, 0.0)');
        botGrad.addColorStop(1, 'rgba(42, 30, 19, 0.62)');
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, 390, 512, 122);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    const tarpTex = makeDirtyCanvasTex('#6e737b', false);
    const oilclothTex = makeDirtyCanvasTex('#4a4f57', true);

    const w = 6.2, d = 5.4, h = 2.65;
    const hw = w * 0.48, hd = d * 0.48;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.75, roughness: 0.35 });
    const tarpMat = new THREE.MeshStandardMaterial({ map: tarpTex, roughness: 0.86, side: THREE.DoubleSide });
    const floorMat = new THREE.MeshStandardMaterial({ map: oilclothTex, roughness: 0.14, metalness: 0.24, polygonOffset: true, polygonOffsetFactor: -1 });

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
    buildCleanPyramidTentShell(root, w, d, h, 1.15, poleMat, tarpMat, false);

    // 5. Деревянный столик внутри палатки + клетка с мышами в колесе + аккумулятор + телефон
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0.04, -0.75);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 1.05), woodMat);
    tableTop.position.y = 0.82; tableTop.castShadow = true;
    tableGroup.add(tableTop);
    [[-0.92, -0.42], [0.92, -0.42], [-0.92, 0.42], [0.92, 0.42]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.82, 0.09), woodMat);
      leg.position.set(lx, 0.41, lz);
      tableGroup.add(leg);
    });

    // Большая клетка с мышами и крутящимся колесом слева на столике
    const cageGroup = new THREE.Group();
    cageGroup.position.set(-0.48, 0.865, 0);
    const cageBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.54), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }));
    cageBase.position.y = 0.03;
    cageGroup.add(cageBase);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25, wireframe: true });
    const cageWire = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.50, 8, 5, 6), wireMat);
    cageWire.position.y = 0.30;
    cageGroup.add(cageWire);

    // Крутящееся колесо внутри клетки + 2 белые мыши
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(-0.08, 0.27, 0);
    const wheelRim1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 6, 18), poleMat);
    wheelRim1.position.z = 0.07;
    const wheelRim2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 6, 18), poleMat);
    wheelRim2.position.z = -0.07;
    wheelGroup.add(wheelRim1, wheelRim2);
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 5), poleMat);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(Math.cos(ra) * 0.18, Math.sin(ra) * 0.18, 0);
      wheelGroup.add(rung);
    }
    cageGroup.add(wheelGroup);

    const mouseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
    const mouse1 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), mouseMat);
    mouse1.scale.set(1.4, 0.85, 0.85);
    mouse1.position.set(-0.08, 0.12, 0);
    const mouse2 = mouse1.clone();
    mouse2.position.set(0.18, 0.08, 0.08);
    cageGroup.add(mouse1, mouse2);
    tableGroup.add(cageGroup);
    // 6. Искрящийся аккумулятор в центре столика + провода к клетке и сотовому телефону
    const batGroup = new THREE.Group();
    batGroup.position.set(0.24, 0.865, 0.05);
    const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 }));
    batBody.position.y = 0.12;
    const batTop = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.04, 0.23), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
    batTop.position.y = 0.24;
    const termPlus = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    termPlus.position.set(-0.11, 0.27, 0);
    const termMinus = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
    termMinus.position.set(0.11, 0.27, 0);
    batGroup.add(batBody, batTop, termPlus, termMinus);

    // Искры на клеммах аккумулятора
    const sparkMeshes = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.07, 0.015), sparkMat);
      sp.position.set(-0.11, 0.30, 0);
      sp.visible = false;
      batGroup.add(sp);
      sparkMeshes.push(sp);
    }
    tableGroup.add(batGroup);

    // Сотовый телефон справа на столике (со светящимся экраном)
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.72, 0.875, 0.12);
    phoneGroup.rotation.y = -0.35;
    const phoneCase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.26), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.7 }));
    const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    phoneScreen.rotation.x = -Math.PI / 2;
    phoneScreen.position.y = 0.013;
    phoneGroup.add(phoneCase, phoneScreen);
    tableGroup.add(phoneGroup);

    // Провода от клетки к аккумулятору и тонкий провод от аккумулятора к телефону
    function addWire(pts, radius, hexColor) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 5, false), new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.6 }));
      tableGroup.add(wire);
    }
    addWire([[-0.12, 1.05, 0], [0.02, 0.96, 0.08], [0.13, 1.13, 0.05]], 0.011, 0xdc2626);
    addWire([[-0.12, 1.02, -0.05], [0.05, 0.92, -0.06], [0.35, 1.13, 0.05]], 0.011, 0x1e293b);
    addWire([[0.35, 1.13, 0.05], [0.52, 0.92, 0.14], [0.68, 0.89, 0.12]], 0.005, 0xe2e8f0);

    root.add(tableGroup);const __bm=new Map(),__rm=[];root.updateMatrixWorld(true);const __inv=root.matrixWorld.clone().invert();root.traverse(m=>{if(m.isMesh&&m.geometry&&m.material&&!wheelGroup.children.includes(m)&&m!==mouse1&&m!==mouse2&&!sparkMeshes.includes(m)){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(__inv.clone().multiply(m.matrixWorld));if(!__bm.has(m.material))__bm.set(m.material,[]);__bm.get(m.material).push(g);__rm.push(m);}});__rm.forEach(m=>{if(m.parent)m.parent.remove(m);});__bm.forEach((gs,mat)=>{let tv=0;gs.forEach(g=>tv+=g.attributes.position.count);const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3);let off=0;gs.forEach(g=>{pos.set(g.attributes.position.array,off*3);nrm.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count;g.dispose();});const bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(pos,3));bg.setAttribute("normal",new THREE.BufferAttribute(nrm,3));root.add(new THREE.Mesh(bg,mat));});
    root.userData.dynamic = true; root.userData.isBuilding = true; if (window.LocationManager) window.LocationManager.registerObject(root);
    else scene.add(root);

    // 7. Твёрдые коллайдеры стенок палатки и столика (чтобы не проходить сквозь столик и заднюю/боковые стенки)
    const cosR = Math.cos(rot), sinR = Math.sin(rot);
    function addTentCol(lx, lz, r) {
      const wx = tx + lx * cosR + lz * sinR;
      const wz = tz - lx * sinR + lz * cosR;
      if (window.registerDynamicCollider) window.registerDynamicCollider({ x: wx, z: wz, r, topY: groundY + 2.4 });
    }
    for (let lx = -w * 0.46; lx <= w * 0.46; lx += 0.65) addTentCol(lx, -d * 0.46, 0.25);
    for (let lz = -d * 0.46; lz <= d * 0.46; lz += 0.65) { addTentCol(-w * 0.46, lz, 0.25); addTentCol(w * 0.46, lz, 0.25); }
    addTentCol(-0.55, -0.75, 0.55); addTentCol(0.55, -0.75, 0.55);

    // 8. UI-меню вызова волн при нажатии F у столика с телефоном
    const modal = document.createElement('div');
    modal.id = 'tentPhoneModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(8,12,20,0.42);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;z-index:85;font-family:system-ui,sans-serif;color:#f8fafc;'; modal.innerHTML = `<div style="width:min(360px,90vw);background:rgba(15,23,42,0.58);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.18);border-radius:16px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,0.55);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><div style="font-weight:700;font-size:15px;color:#e2e8f0;">🐭 Мышиный генератор</div><button id="closeTentPhone" style="background:transparent;border:none;color:#94a3b8;font-size:16px;cursor:pointer;padding:2px 6px;">✕</button></div><label id="chkDemonRow" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);cursor:pointer;user-select:none;"><div><div style="font-weight:800;font-size:15px;color:#fca5a5;">😈 Чёрти что</div><div id="demonWaveSub" style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">Волна 1 • до 60 чертей за раз</div></div><input type="checkbox" id="chkDemonFrenzy" style="width:22px;height:22px;accent-color:#ef4444;cursor:pointer;"></label><label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);cursor:pointer;user-select:none;margin-top:8px;"><div><div style="font-weight:800;font-size:15px;color:#bef264;">👹 Огры со змеями</div><div id="ogreWaveSub" style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">Волна 1 • Огромные огры с пнём</div></div><input type="checkbox" id="chkOgreFrenzy" style="width:22px;height:22px;accent-color:#84cc16;cursor:pointer;"></label><label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);cursor:pointer;user-select:none;margin-top:8px;"><div><div style="font-weight:800;font-size:15px;color:#86efac;">🪲 Летающие клопы</div><div id="bugWaveSub" style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">Волна 1 • Ядовитые паразиты</div></div><input type="checkbox" id="chkBugFrenzy" style="width:22px;height:22px;accent-color:#22c55e;cursor:pointer;"></label></div>`; document.body.appendChild(modal); const chkBox = document.getElementById('chkDemonFrenzy'), subTxt = document.getElementById('demonWaveSub'), chkOgre = document.getElementById('chkOgreFrenzy'), ogreSub = document.getElementById('ogreWaveSub'), chkBug = document.getElementById('chkBugFrenzy'), bugSub = document.getElementById('bugWaveSub'); function syncDemonUi() { const info = window.getDemonWaveInfo ? window.getDemonWaveInfo() : { active: false, wave: 1 }; chkBox.checked = !!info.active; const oInfo = window.getOgreWaveInfo ? window.getOgreWaveInfo() : { active: false, wave: 1 }; const bInfo = window.getBugWaveInfo ? window.getBugWaveInfo() : { active: false, wave: 1 }; if(chkBug){ chkBug.checked = !!bInfo.active; bugSub.textContent = (bInfo.active ? "Активно • Волна " : "Остановлено • Волна ") + bInfo.wave; } if(chkOgre){ chkOgre.checked = !!oInfo.active; ogreSub.textContent = (oInfo.active ? 'Активно • Волна ' : 'Остановлено • Волна ') + oInfo.wave; } subTxt.textContent = (info.active ? 'Активно • Волна ' : 'Остановлено • Волна ') + info.wave + ' (до 60 чертей)'; } function openPhoneMenu() { syncDemonUi(); modal.style.display = 'flex'; window.__UI_MODAL_OPEN = true; if (document.pointerLockElement) document.exitPointerLock(); } function closePhoneMenu() { modal.style.display = 'none'; window.__UI_MODAL_OPEN = false; const cvs = document.querySelector('canvas'); if (cvs && cvs.requestPointerLock) cvs.requestPointerLock(); } document.getElementById('closeTentPhone').addEventListener('click', closePhoneMenu); chkBox.addEventListener('change', () => { if (typeof window.setDemonFrenzyEnabled === 'function') window.setDemonFrenzyEnabled(chkBox.checked); syncDemonUi(); }); if(chkOgre) chkOgre.addEventListener('change', () => { if (typeof window.setOgreFrenzyEnabled === 'function') window.setOgreFrenzyEnabled(chkOgre.checked); syncDemonUi(); }); if(chkBug) chkBug.addEventListener('change', () => { if (typeof window.setBugFrenzyEnabled === 'function') window.setBugFrenzyEnabled(chkBug.checked); syncDemonUi(); });

    if (window.registerInteractable) {
      const tableWorldX = tx + (-0.2) * sinR;
      const tableWorldZ = tz + (-0.2) * cosR;
      window.registerInteractable({
        position: new THREE.Vector3(tableWorldX, groundY + 1.0, tableWorldZ),
        radius: 2.5,
        label: 'Использовать телефон у генератора',
        onInteract() { openPhoneMenu(); }
      });
    }

    let tAnim = 0, sparkTimer = 0, sAx = null; function playSparkZap(vol){ if(vol<=0.005)return; try{ const A=window.AudioContext||window.webkitAudioContext; if(!A)return; if(!sAx)sAx=window.getSharedAudioCtx?window.getSharedAudioCtx():new A(); if(sAx.state==="suspended")sAx.resume(); const t=sAx.currentTime, o=sAx.createOscillator(), g=sAx.createGain(); o.type="sawtooth"; o.frequency.setValueAtTime(950+Math.random()*900,t); o.frequency.exponentialRampToValueAtTime(180,t+0.045); g.gain.setValueAtTime(vol*0.18,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.05); o.connect(g); g.connect(sAx.destination); o.start(t); o.stop(t+0.055); }catch(_){} }
    return function updateTentGenerator(dt) { if(player&&player.root&&Math.hypot(player.root.position.x-tx,player.root.position.z-tz)>65)return;
      tAnim += dt;
      // Вращение колеса и бег мышей внутри клетки
      wheelGroup.rotation.z -= dt * 7.5;
      mouse1.position.y = 0.12 + Math.abs(Math.sin(tAnim * 18)) * 0.025;
      mouse1.rotation.z = Math.sin(tAnim * 18) * 0.18;
      mouse2.position.x = 0.18 + Math.sin(tAnim * 3.2) * 0.08;

      // Искры на клеммах аккумулятора
      sparkTimer -= dt;
      if (sparkTimer <= 0) {
        sparkTimer = 0.08 + Math.random() * 0.18; if(player&&player.root){const d=Math.hypot(player.root.position.x-tx,player.root.position.z-tz);if(d<14&&Math.random()>0.45){const mv=window.getMasterVol?window.getMasterVol(1):0.08;playSparkZap(mv*Math.pow(1-d/14,1.6));}}
        for (let s = 0; s < sparkMeshes.length; s++) {
          const sp = sparkMeshes[s];
          sp.visible = Math.random() > 0.55;
          if (sp.visible) {
            sp.position.set((Math.random() > 0.5 ? -0.11 : 0.11) + (Math.random() - 0.5) * 0.04, 0.29 + Math.random() * 0.04, (Math.random() - 0.5) * 0.04);
            sp.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          }
        }
      }
    };
  };
})();









