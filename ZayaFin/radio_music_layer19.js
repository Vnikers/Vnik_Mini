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
    if (window.LocationManager) window.LocationManager.registerObject(stand); else scene.add(stand);
    if (window.registerDynamicCollider) window.registerDynamicCollider({ x: hx, z: hz, r: 0.68, isBox: true, rx: 0.62, rz: 0.38, rotY: rot, topY: floorY + 0.78 });

    // Неразрушимый магнитофон на тумбе
    const radio = new THREE.Group();
    radio.position.set(hx, floorY + 0.775, hz);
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
    if (window.LocationManager) window.LocationManager.registerObject(radio); else scene.add(radio); const sparks = []; for(let k=0;k<8;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,0.09),new THREE.MeshBasicMaterial({color:k%2?0x38bdf8:0xfacc15})); sp.visible=false; radio.add(sp); sparks.push({m:sp,vx:0,vy:0,vz:0}); } let sparkT = 0; function switchRadioTrack(autoStart){ if(autoStart && !isPlaying){ isPlaying = true; glowMat.color.setHex(0x38bdf8); } trackTimer = 0; trackIdx = (trackIdx + 1) % TRACKS.length; noteIdx = 0; if(window.GAME_UI_API) window.GAME_UI_API.showToast("⚡ Помехи! Переключено на: " + TRACKS[trackIdx].name); } if(window.registerDamageable){ window.registerDamageable({ alive: true, mesh: radio, position: radio.position, onDamage(){ sparkT = 0.55; sparks.forEach(sp=>{ sp.m.visible=true; sp.m.position.set((Math.random()-0.5)*0.4, 0.25, 0.08); sp.vx=(Math.random()-0.5)*2.4; sp.vy=1.2+Math.random()*1.8; sp.vz=(Math.random()-0.5)*2.4; }); switchRadioTrack(true); } }); }

    const TRACKS = [
      { name: 'Подмосковные вечера', step: 0.34, bass: [110.00, 146.83, 164.81, 110.00], notes: [220.00,261.63,329.63,293.66, 261.63,293.66,329.63,220.00, 0,0,261.63,329.63, 392.00,0,392.00,440.00, 392.00,349.23,329.63,293.66, 0,0,329.63,349.23, 392.00,349.23,329.63,293.66, 261.63,246.94,220.00,0, 293.66,349.23,440.00,493.88, 523.25,493.88,440.00,392.00, 349.23,329.63,293.66,0, 329.63,293.66,261.63,246.94, 220.00,246.94,261.63,293.66, 329.63,293.66,261.63,246.94, 220.00,0,220.00,0, 0,0,0,0] },
      { name: 'Катюша', step: 0.26, bass: [110.00, 164.81, 146.83, 110.00], notes: [220.00,0,246.94,261.63, 0,220.00,261.63,261.63, 246.94,220.00,246.94,0, 164.81,0,0,0, 246.94,0,261.63,293.66, 0,246.94,293.66,293.66, 261.63,246.94,220.00,0, 0,0,0,0, 329.63,0,440.00,392.00, 0,440.00,392.00,349.23, 349.23,329.63,293.66,329.63, 220.00,0,0,0, 349.23,0,293.66,329.63, 0,261.63,246.94,164.81, 261.63,246.94,220.00,0, 0,0,0,0] },
      { name: 'Очи чёрные', step: 0.30, bass: [146.83, 110.00, 146.83, 174.61], notes: [466.16,440.00,466.16,0, 466.16,440.00,466.16,0, 466.16,440.00,392.00,349.23, 329.63,0,0,0, 349.23,329.63,349.23,0, 349.23,329.63,349.23,0, 349.23,329.63,293.66,277.18, 293.66,0,0,0, 587.33,523.25,587.33,0, 587.33,523.25,466.16,440.00, 392.00,0,392.00,0, 0,0,0,0, 440.00,392.00,349.23,329.63, 349.23,329.63,293.66,277.18, 293.66,0,293.66,0, 0,0,0,0] },
      { name: 'Ода к радости', step: 0.28, bass: [130.81, 98.00, 130.81, 98.00], notes: [329.63,329.63,349.23,392.00, 392.00,349.23,329.63,293.66, 261.63,261.63,293.66,329.63, 329.63,0,293.66,293.66, 329.63,329.63,349.23,392.00, 392.00,349.23,329.63,293.66, 261.63,261.63,293.66,329.63, 293.66,0,261.63,261.63, 293.66,293.66,329.63,261.63, 293.66,329.63,349.23,329.63, 261.63,293.66,329.63,349.23, 329.63,293.66,261.63,293.66, 196.00,0,329.63,329.63, 349.23,392.00,392.00,349.23, 329.63,293.66,261.63,261.63, 293.66,329.63,293.66,261.63] },
      { name: 'Коробейники', step: 0.25, bass: [164.81, 110.00, 146.83, 164.81], notes: [329.63,0,415.30,493.88, 0,440.00,415.30,329.63, 261.63,0,329.63,440.00, 0,392.00,349.23,329.63, 293.66,0,349.23,440.00, 0,493.88,523.25,493.88, 440.00,0,415.30,0, 329.63,0,0,0, 329.63,0,415.30,493.88, 0,440.00,415.30,329.63, 261.63,0,329.63,440.00, 0,392.00,349.23,329.63, 293.66,349.23,440.00,493.88, 523.25,493.88,440.00,415.30, 440.00,0,440.00,0, 0,0,0,0] }
    ];

    let isPlaying = false, trackIdx = 0, trackTimer = 0, noteIdx = 0, noteTimer = 0, rCtx = null;
    function playNote(freq, bassFreq, vol, beat) {
      if (vol <= 0.002) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!rCtx) rCtx = new AC(); if (rCtx.state === 'suspended') rCtx.resume();
        const t = rCtx.currentTime;
        if (freq > 0) {
          const lp = rCtx.createBiquadFilter(), g = rCtx.createGain();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(520, t);
          lp.frequency.exponentialRampToValueAtTime(2150, t + 0.05);
          lp.frequency.exponentialRampToValueAtTime(980, t + 0.55);
          lp.Q.value = 1.8;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.03);
          g.gain.setValueAtTime(vol * 0.34, t + 0.28);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
          [-5, 0, 6].forEach((cents, idx) => {
            const osc = rCtx.createOscillator();
            osc.type = idx === 1 ? 'triangle' : 'sawtooth';
            osc.frequency.setValueAtTime(freq, t);
            osc.detune.setValueAtTime(cents, t);
            osc.connect(lp); osc.start(t); osc.stop(t + 0.64);
          });
          lp.connect(g); g.connect(rCtx.destination);
        }
        if (bassFreq > 0) {
          const b1 = rCtx.createOscillator(), b2 = rCtx.createOscillator(), bg = rCtx.createGain(), blp = rCtx.createBiquadFilter();
          blp.type = 'lowpass'; blp.frequency.value = 340;
          b1.type = 'triangle'; b2.type = 'sawtooth';
          b1.frequency.setValueAtTime(bassFreq, t); b2.frequency.setValueAtTime(bassFreq * 0.5, t);
          bg.gain.setValueAtTime(0.0001, t);
          bg.gain.linearRampToValueAtTime(vol * 0.52, t + 0.035);
          bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
          b1.connect(blp); b2.connect(blp); blp.connect(bg); bg.connect(rCtx.destination);
          b1.start(t); b2.start(t); b1.stop(t + 0.98); b2.stop(t + 0.98);
        } else if (beat % 2 === 1) {
          const hat = rCtx.createOscillator(), hg = rCtx.createGain();
          hat.type = 'triangle'; hat.frequency.setValueAtTime(190, t); hat.frequency.exponentialRampToValueAtTime(65, t + 0.09);
          hg.gain.setValueAtTime(vol * 0.22, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
          hat.connect(hg); hg.connect(rCtx.destination); hat.start(t); hat.stop(t + 0.10);
        }
      } catch (_) {}
    }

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

    return function updateRadio(dt) {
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
        if (d < 95) { const mv = window.getMasterVol ? window.getMasterVol(1.35) : 0.14; const vol = mv * Math.pow(1 - d / 95, 0.95); const f = tr.notes[noteIdx % tr.notes.length]; const bf = (noteIdx % 4 === 0) ? tr.bass[Math.floor(noteIdx / 16) % tr.bass.length] : 0; playNote(f, bf, vol, noteIdx); }
        noteIdx++;
      }
    };
  };
})();