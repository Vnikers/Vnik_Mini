(function(){
  window.initVillageRadioLayer = function(scene, player) {
    const hx = 35.0, hz = 0.0, rot = Math.atan2(-hx, -hz);
    const gy = window.getTerrainHeight ? window.getTerrainHeight(hx, hz) : 0;
    const floorY = gy;

    // Неразрушимая деревянная тумба по центру комнаты
    const stand = new THREE.Group();
    stand.position.set(hx, floorY, hz);
    stand.rotation.y = rot;
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x3e2212, roughness: 0.78 });
    const woodLight = new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.72 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.8 });

    const sTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.68), woodLight);
    sTop.position.y = 0.74; sTop.castShadow = true; sTop.receiveShadow = true; stand.add(sTop);
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.56, 0.58), woodDark);
    sBody.position.y = 0.43; sBody.castShadow = true; stand.add(sBody);
    [0.56, 0.28].forEach(dy => {
      const drw = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.03), woodLight);
      drw.position.set(0, dy, 0.295); stand.add(drw);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brass);
      knob.position.set(0, dy, 0.315); stand.add(knob);
    });
    [[-0.48,-0.25],[0.48,-0.25],[-0.48,0.25],[0.48,0.25]].forEach(([lx,lz])=>{
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), woodDark);
      leg.position.set(lx, 0.08, lz); stand.add(leg);
    });
    const __bm=new Map(),__rm=[];stand.updateMatrixWorld(true);const __inv=stand.matrixWorld.clone().invert();stand.traverse(m=>{if(m.isMesh&&m.geometry&&m.material){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(__inv.clone().multiply(m.matrixWorld));if(!__bm.has(m.material))__bm.set(m.material,[]);__bm.get(m.material).push(g);__rm.push(m);}});__rm.forEach(m=>{if(m.parent)m.parent.remove(m);});__bm.forEach((gs,mat)=>{let tv=0;gs.forEach(g=>tv+=g.attributes.position.count);const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3);let off=0;gs.forEach(g=>{pos.set(g.attributes.position.array,off*3);nrm.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count;g.dispose();});const bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(pos,3));bg.setAttribute("normal",new THREE.BufferAttribute(nrm,3));stand.add(new THREE.Mesh(bg,mat));});if (window.LocationManager) window.LocationManager.registerObject(stand); else scene.add(stand);
    if (window.registerDynamicCollider) window.registerDynamicCollider({ x: hx, z: hz, r: 0.68, isBox: true, rx: 0.62, rz: 0.38, rotY: rot, topY: floorY + 0.78 });

    // Неразрушимый магнитофон на тумбе
    const radio = new THREE.Group();
    const cosR = Math.cos(rot), sinR = Math.sin(rot); const toW = (lx, lz) => ({ x: hx + lx * cosR + lz * sinR, z: hz - lx * sinR + lz * cosR }); const rPos = toW(-0.18, 0); radio.position.set(rPos.x, floorY + 0.775, rPos.z);
    radio.rotation.y = rot;

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.82 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.6 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.20), bodyMat);
    box.position.y = 0.14; box.castShadow = true; radio.add(box);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.03, 0.21), silverMat);
    trim.position.y = 0.27; radio.add(trim);
    [-0.24, 0.24].forEach(sx => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.03), silverMat);
      post.position.set(sx, 0.31, 0); radio.add(post);
    });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.022, 0.035), silverMat);
    handle.position.set(0, 0.35, 0); radio.add(handle);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.52, 6), silverMat);
    ant.position.set(-0.28, 0.48, -0.06); ant.rotation.z = -0.35; radio.add(ant);

    [-0.21, 0.21].forEach(sx => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 18), silverMat);
      rim.position.set(sx, 0.14, 0.102); radio.add(rim);
      const cone = new THREE.Mesh(new THREE.CircleGeometry(0.084, 18), darkMat);
      cone.position.set(sx, 0.14, 0.101); radio.add(cone);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), silverMat);
      cap.scale.set(1, 1, 0.45); cap.position.set(sx, 0.14, 0.102); radio.add(cap);
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.015), darkMat);
    deck.position.set(0, 0.12, 0.10); radio.add(deck);
    const reels = [];
    [-0.038, 0.038].forEach(rx => {
      const reel = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), silverMat);
      reel.position.set(rx, 0.12, 0.109); radio.add(reel); reels.push(reel);
    });
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.034), glowMat);
    dial.position.set(0, 0.22, 0.102); radio.add(dial);
    for (let b = 0; b < 5; b++) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.025), b === 1 ? new THREE.MeshStandardMaterial({ color: 0xef4444 }) : silverMat);
      btn.position.set(-0.06 + b * 0.03, 0.04, 0.105); radio.add(btn);
    }
    radio.userData.dynamic = true; if (window.LocationManager) window.LocationManager.registerObject(radio); else scene.add(radio); const sparks = []; for(let k=0;k<8;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,0.09),new THREE.MeshBasicMaterial({color:k%2?0x38bdf8:0xfacc15})); sp.visible=false; radio.add(sp); sparks.push({m:sp,vx:0,vy:0,vz:0}); } let sparkT = 0; function switchRadioTrack(){ if(!isPlaying){ if(window.GAME_UI_API) window.GAME_UI_API.showToast("📻 Магнитофон выключен (подойдите и нажмите F)"); return; } trackTimer = 0; trackIdx = (trackIdx + 1) % TRACKS.length; noteIdx = 0; if(window.GAME_UI_API) window.GAME_UI_API.showToast("⚡ Удар по корпусу! Трек: " + TRACKS[trackIdx].name); } if(window.registerDamageable){ window.registerDamageable({ alive: true, mesh: radio, position: radio.position, onDamage(){ sparkT = 0.55; sparks.forEach(sp=>{ sp.m.visible=true; sp.m.position.set((Math.random()-0.5)*0.4, 0.25, 0.08); sp.vx=(Math.random()-0.5)*2.4; sp.vy=1.2+Math.random()*1.8; sp.vz=(Math.random()-0.5)*2.4; }); switchRadioTrack(); } }); }

    // Аккумулятор на правом краю тумбы (как в палатке)
    const bPos = toW(0.36, 0.04);
    const batGroup = new THREE.Group();
    batGroup.position.set(bPos.x, floorY + 0.775, bPos.z);
    batGroup.rotation.y = rot;
    const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.20), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 }));
    batBody.position.y = 0.11; batBody.castShadow = true;
    const batTop = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.035, 0.21), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
    batTop.position.y = 0.22;
    const termP = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    termP.position.set(-0.10, 0.25, 0);
    const termM = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
    termM.position.set(0.10, 0.25, 0);
    batGroup.add(batBody, batTop, termP, termM);
    const batSparks = [];
    const bSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let k = 0; k < 5; k++) {
      const bsp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.065, 0.014), bSparkMat);
      bsp.visible = false; batGroup.add(bsp); batSparks.push(bsp);
    }
    batGroup.userData.dynamic = true; if (window.LocationManager) window.LocationManager.registerObject(batGroup); else scene.add(batGroup);

    // Компактный самогонный аппарат справа от тумбы (lx = 1.05)
    const sPos = toW(1.05, 0.0);
    const still = new THREE.Group();
    still.position.set(sPos.x, floorY, sPos.z);
    still.rotation.y = rot;
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb86b35, roughness: 0.28, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.82 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.12, transparent: true, opacity: 0.52 });

    // Печка-топка с тлеющими углями + перегонный куб + манометр
    const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.33, 0.28, 14), darkMat);
    stove.position.set(-0.16, 0.14, 0); stove.castShadow = true; still.add(stove);
    const ember = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.04), emberMat);
    ember.position.set(-0.16, 0.12, 0.31); still.add(ember);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 16), steelMat);
    boiler.position.set(-0.16, 0.58, 0); boiler.castShadow = true; still.add(boiler);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), copperMat);
    dome.position.set(-0.16, 0.89, 0); still.add(dome);
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), brass);
    gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.16, 0.76, 0.285); still.add(gauge);

    // Холодильник со змеевиком и табурет со стеклянной банкой для капель
    const cooler = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.48, 14), copperMat);
    cooler.position.set(0.28, 0.72, 0); cooler.castShadow = true; still.add(cooler);
    const pipeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 1.15, 0), new THREE.Vector3(-0.02, 1.32, 0), new THREE.Vector3(0.20, 1.24, 0), new THREE.Vector3(0.28, 0.96, 0)]);
    still.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 16, 0.022, 8, false), copperMat));
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), copperMat);
    spout.position.set(0.28, 0.43, 0); still.add(spout);

    const jarStand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.28), woodDark);
    jarStand.position.set(0.28, 0.10, 0); still.add(jarStand);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.18, 12), glassMat);
    jar.position.set(0.28, 0.29, 0); still.add(jar);
    const moonshineFill = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.084, 0.10, 12), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.75 }));
    moonshineFill.position.set(0.28, 0.25, 0); still.add(moonshineFill);

    // Капля самогона + клубы пара/дымка
    const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    dropMesh.position.set(0.28, 0.37, 0); still.add(dropMesh);
    const steamPuffs = [];
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.26, depthWrite: false });
    for (let sm = 0; sm < 6; sm++) {
      const pf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), steamMat);
      pf.position.set(-0.16, 0.95 + sm * 0.16, 0);
      still.add(pf); steamPuffs.push({ m: pf, t: sm * 0.35 });
    }
    still.userData.dynamic = true; if (window.LocationManager) window.LocationManager.registerObject(still); else scene.add(still);
    if (window.registerDynamicCollider) window.registerDynamicCollider({ x: sPos.x, z: sPos.z, r: 0.46, topY: floorY + 1.3 });

    // Провода: Аппарат -> Аккумулятор -> Магнитофон
    function addPowerCable(pts, colHex) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p.x, p.y, p.z)));
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.011, 6, false), new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.55 }));
      if (window.LocationManager) window.LocationManager.registerObject(cable); else scene.add(cable);
    }
    const pStillGen = toW(0.76, 0.05), pMidFloor = toW(0.64, 0.12), pBatP = toW(0.26, 0.04), pBatM = toW(0.46, 0.04), pRadIn = toW(0.08, -0.04);
    addPowerCable([{ x: pStillGen.x, y: floorY + 0.52, z: pStillGen.z }, { x: pMidFloor.x, y: floorY + 0.35, z: pMidFloor.z }, { x: pBatP.x, y: floorY + 1.03, z: pBatP.z }], 0xdc2626);
    addPowerCable([{ x: pStillGen.x, y: floorY + 0.46, z: pStillGen.z + 0.05 }, { x: pMidFloor.x, y: floorY + 0.30, z: pMidFloor.z + 0.06 }, { x: pBatM.x, y: floorY + 1.03, z: pBatM.z }], 0x1e293b);
    addPowerCable([{ x: pBatP.x, y: floorY + 1.03, z: pBatP.z }, { x: (pBatP.x + pRadIn.x) * 0.5, y: floorY + 0.82, z: (pBatP.z + pRadIn.z) * 0.5 }, { x: pRadIn.x, y: floorY + 0.88, z: pRadIn.z }], 0xdc2626);
    addPowerCable([{ x: pBatM.x, y: floorY + 1.03, z: pBatM.z }, { x: (pBatM.x + pRadIn.x) * 0.5, y: floorY + 0.80, z: (pBatM.z + pRadIn.z) * 0.5 - 0.04 }, { x: pRadIn.x, y: floorY + 0.85, z: pRadIn.z - 0.04 }], 0x1e293b);

    const TRACKS = [
      { name: 'Подмосковные вечера', step: 0.34, bass: [110.00, 146.83, 164.81, 110.00], notes: [220.00,261.63,329.63,293.66, 261.63,293.66,329.63,220.00, 0,0,261.63,329.63, 392.00,0,392.00,440.00, 392.00,349.23,329.63,293.66, 0,0,329.63,349.23, 392.00,349.23,329.63,293.66, 261.63,246.94,220.00,0, 293.66,349.23,440.00,493.88, 523.25,493.88,440.00,392.00, 349.23,329.63,293.66,0, 329.63,293.66,261.63,246.94, 220.00,246.94,261.63,293.66, 329.63,293.66,261.63,246.94, 220.00,0,220.00,0, 0,0,0,0] },
      { name: 'Катюша', step: 0.26, bass: [110.00, 164.81, 146.83, 110.00], notes: [220.00,0,246.94,261.63, 0,220.00,261.63,261.63, 246.94,220.00,246.94,0, 164.81,0,0,0, 246.94,0,261.63,293.66, 0,246.94,293.66,293.66, 261.63,246.94,220.00,0, 0,0,0,0, 329.63,0,440.00,392.00, 0,440.00,392.00,349.23, 349.23,329.63,293.66,329.63, 220.00,0,0,0, 349.23,0,293.66,329.63, 0,261.63,246.94,164.81, 261.63,246.94,220.00,0, 0,0,0,0] },
      { name: 'Очи чёрные', step: 0.30, bass: [146.83, 110.00, 146.83, 174.61], notes: [466.16,440.00,466.16,0, 466.16,440.00,466.16,0, 466.16,440.00,392.00,349.23, 329.63,0,0,0, 349.23,329.63,349.23,0, 349.23,329.63,349.23,0, 349.23,329.63,293.66,277.18, 293.66,0,0,0, 587.33,523.25,587.33,0, 587.33,523.25,466.16,440.00, 392.00,0,392.00,0, 0,0,0,0, 440.00,392.00,349.23,329.63, 349.23,329.63,293.66,277.18, 293.66,0,293.66,0, 0,0,0,0] },
      { name: 'Ода к радости', step: 0.28, bass: [130.81, 98.00, 130.81, 98.00], notes: [329.63,329.63,349.23,392.00, 392.00,349.23,329.63,293.66, 261.63,261.63,293.66,329.63, 329.63,0,293.66,293.66, 329.63,329.63,349.23,392.00, 392.00,349.23,329.63,293.66, 261.63,261.63,293.66,329.63, 293.66,0,261.63,261.63, 293.66,293.66,329.63,261.63, 293.66,329.63,349.23,329.63, 261.63,293.66,329.63,349.23, 329.63,293.66,261.63,293.66, 196.00,0,329.63,329.63, 349.23,392.00,392.00,349.23, 329.63,293.66,261.63,261.63, 293.66,329.63,293.66,261.63] },
      { name: 'Коробейники', step: 0.25, bass: [164.81, 110.00, 146.83, 164.81], notes: [329.63,0,415.30,493.88, 0,440.00,415.30,329.63, 261.63,0,329.63,440.00, 0,392.00,349.23,329.63, 293.66,0,349.23,440.00, 0,493.88,523.25,493.88, 440.00,0,415.30,0, 329.63,0,0,0, 329.63,0,415.30,493.88, 0,440.00,415.30,329.63, 261.63,0,329.63,440.00, 0,392.00,349.23,329.63, 293.66,349.23,440.00,493.88, 523.25,493.88,440.00,415.30, 440.00,0,440.00,0, 0,0,0,0] }
    ];

    let isPlaying = false, trackIdx = 0, trackTimer = 0, noteIdx = 0, noteTimer = 0, rCtx = null;
    function playNote(freq, bassFreq, vol, beat) { if (vol <= 0.002) return; try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!rCtx) rCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC()); if (rCtx.state === "suspended") rCtx.resume(); const t = rCtx.currentTime; const out = rCtx.createGain(); out.gain.value = 1.0; if (rCtx.createStereoPanner && player && player.root) { const pan = rCtx.createStereoPanner(); const ang = Math.atan2(rPos.x - player.root.position.x, rPos.z - player.root.position.z) - (player.root.rotation.y || 0); pan.pan.setValueAtTime(Math.max(-0.92, Math.min(0.92, -Math.sin(ang))), t); out.connect(pan); pan.connect(rCtx.destination); } else { out.connect(rCtx.destination); } if (freq > 0) { const lp = rCtx.createBiquadFilter(), g = rCtx.createGain(); lp.type = "lowpass"; lp.frequency.setValueAtTime(750, t); lp.frequency.exponentialRampToValueAtTime(2800, t + 0.04); lp.frequency.exponentialRampToValueAtTime(1250, t + 0.58); lp.Q.value = 2.1; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.48, t + 0.025); g.gain.setValueAtTime(vol * 0.36, t + 0.26); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65); [-7, 0, 7].forEach((c, i) => { const o = rCtx.createOscillator(); o.type = i === 1 ? "triangle" : "sawtooth"; o.frequency.setValueAtTime(freq, t); o.detune.setValueAtTime(c, t); o.connect(lp); o.start(t); o.stop(t + 0.67); }); const harm = rCtx.createOscillator(), hg = rCtx.createGain(); harm.type = "sine"; harm.frequency.setValueAtTime(freq * 1.498, t); hg.gain.setValueAtTime(0.0001, t); hg.gain.linearRampToValueAtTime(vol * 0.16, t + 0.04); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.52); harm.connect(hg); hg.connect(out); harm.start(t); harm.stop(t + 0.54); lp.connect(g); g.connect(out); } if (bassFreq > 0) { [1, 1.25, 1.5].forEach((mul, idx) => { const b = rCtx.createOscillator(), bg = rCtx.createGain(), blp = rCtx.createBiquadFilter(); blp.type = "lowpass"; blp.frequency.value = 460; b.type = idx === 0 ? "triangle" : "sine"; b.frequency.setValueAtTime(bassFreq * mul, t); bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(vol * (idx === 0 ? 0.55 : 0.24), t + 0.04); bg.gain.exponentialRampToValueAtTime(0.0001, t + 1.05); b.connect(blp); blp.connect(bg); bg.connect(out); b.start(t); b.stop(t + 1.08); }); } else if (beat % 2 === 1) { const hat = rCtx.createOscillator(), hg = rCtx.createGain(); hat.type = "triangle"; hat.frequency.setValueAtTime(240, t); hat.frequency.exponentialRampToValueAtTime(75, t + 0.08); hg.gain.setValueAtTime(vol * 0.24, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.085); hat.connect(hg); hg.connect(out); hat.start(t); hat.stop(t + 0.09); } } catch (_) {} }

    if (window.registerInteractable) {
      window.registerInteractable({
        position: radio.position,
        radius: 2.6,
        get label() { return isPlaying ? ('📻 Выключить (' + TRACKS[trackIdx].name + ')') : '📻 Включить магнитофон'; },
        onInteract() {
          isPlaying = !isPlaying;
          glowMat.color.setHex(isPlaying ? 0x38bdf8 : 0x1e293b);
          if (window.GAME_UI_API) window.GAME_UI_API.showToast(isPlaying ? ('🎶 Играет: ' + TRACKS[trackIdx].name) : '🔇 Магнитофон выключен');
        }
      });
    }

    let dropY = 0.37, batSparkT = 0, boilT = 0; function playStillBoil(vol, isZap){ if(vol<=0.005)return; try{ const A=window.AudioContext||window.webkitAudioContext; if(!A)return; if(!rCtx)rCtx=window.getSharedAudioCtx?window.getSharedAudioCtx():new A(); if(rCtx.state==="suspended")rCtx.resume(); const t=rCtx.currentTime, o=rCtx.createOscillator(), g=rCtx.createGain(); o.type=isZap?"sawtooth":"sine"; o.frequency.setValueAtTime(isZap?(920+Math.random()*850):(145+Math.random()*95),t); o.frequency.exponentialRampToValueAtTime(isZap?190:(290+Math.random()*110),t+(isZap?0.045:0.09)); g.gain.setValueAtTime(vol*(isZap?0.16:0.22),t); g.gain.exponentialRampToValueAtTime(0.001,t+(isZap?0.05:0.095)); o.connect(g); g.connect(rCtx.destination); o.start(t); o.stop(t+0.1); }catch(_){} }
    return function updateRadio(dt) { if(player&&player.root&&Math.hypot(player.root.position.x-hx,player.root.position.z-hz)>65&&!isPlaying)return;
      // Капает самогон в банку и поднимается лёгкий пар/дымок от печки
      dropY -= dt * 0.24;
      if (dropY <= 0.27) dropY = 0.37;
      dropMesh.position.y = dropY;
      for (let sm = 0; sm < steamPuffs.length; sm++) {
        const pf = steamPuffs[sm];
        pf.t = (pf.t + dt * 0.65) % 1.0;
        pf.m.position.y = 0.96 + pf.t * 0.72;
        pf.m.position.x = -0.16 + Math.sin(pf.t * 6.28 + sm) * 0.05;
        pf.m.scale.setScalar(0.6 + pf.t * 1.4);
      }
      // Искры на клеммах аккумулятора от зарядки аппаратом
      batSparkT -= dt;
      if (batSparkT <= 0) {
        batSparkT = 0.12 + Math.random() * 0.22; const dSt=(player&&player.root)?Math.hypot(player.root.position.x-sPos.x,player.root.position.z-sPos.z):99; const mvSt=window.getMasterVol?window.getMasterVol(1):0.08; if(dSt<16&&Math.random()>0.45)playStillBoil(mvSt*Math.pow(1-dSt/16,1.6),true); boilT-=0.18; if(dSt<16&&boilT<=0){boilT=0.16+Math.random()*0.24;playStillBoil(mvSt*Math.pow(1-dSt/16,1.5),false);}
        for (let k = 0; k < batSparks.length; k++) {
          const bsp = batSparks[k];
          bsp.visible = Math.random() > 0.62;
          if (bsp.visible) {
            bsp.position.set((Math.random() > 0.5 ? -0.10 : 0.10) + (Math.random() - 0.5) * 0.03, 0.27 + Math.random() * 0.03, (Math.random() - 0.5) * 0.03);
            bsp.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          }
        }
      }
      if (sparkT > 0) { sparkT = Math.max(0, sparkT - dt); sparks.forEach(sp => { if (sparkT <= 0) sp.m.visible = false; else { sp.vy -= 8 * dt; sp.m.position.x += sp.vx * dt; sp.m.position.y += sp.vy * dt; sp.m.position.z += sp.vz * dt; } }); } if (!isPlaying) return;
      reels.forEach(rl => { rl.rotation.z -= dt * 3.8; });
      trackTimer += dt;
      if (trackTimer >= 120.0) {
        trackTimer = 0;
        trackIdx = (trackIdx + 1) % TRACKS.length;
        noteIdx = 0;
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('📻 Следующая мелодия: ' + TRACKS[trackIdx].name);
      }
      noteTimer -= dt;
      if (noteTimer <= 0) {
        const tr = TRACKS[trackIdx];
        noteTimer = tr.step;
        const d = (player && player.root) ? Math.hypot(player.root.position.x - hx, player.root.position.z - hz) : 99;
        if (d < 46) { const mv = window.getMasterVol ? window.getMasterVol(0.88) : 0.095; const vol = mv * Math.pow(1 - d / 46, 1.45); const f = tr.notes[noteIdx % tr.notes.length]; const bf = (noteIdx % 4 === 0) ? tr.bass[Math.floor(noteIdx / 16) % tr.bass.length] : 0; playNote(f, bf, vol, noteIdx); }
        noteIdx++;
      }
    };
  };
})();
