(function(){
  window.initOgresAndSnakesLayer = function(scene, player, camera) {
    const ogres = [], snakes = [], slimeDrops = [], chunks = [];
    let shakeAmt = 0, oCtx = null;

    function playOgreSfx(type, pos) {
      try {
        const mv = (window.getMasterVol ? window.getMasterVol(1.0) : 0.08);
        const d = (player && player.root && pos) ? Math.hypot(player.root.position.x - pos.x, player.root.position.z - pos.z) : 0;
        const maxD = type === 'step' ? 32 : 42;
        if (d > maxD || mv <= 0.01) return;
        const v = mv * 0.20 * Math.pow(1 - d / maxD, 1.8);
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!oCtx) oCtx = (window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC());
        if (oCtx.state === 'suspended') oCtx.resume();
        const t = oCtx.currentTime;
        if (type === 'step') {
          const o = oCtx.createOscillator(), g = oCtx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(72, t); o.frequency.exponentialRampToValueAtTime(24, t + 0.28);
          g.gain.setValueAtTime(v * 0.95, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
          o.connect(g); g.connect(oCtx.destination); o.start(t); o.stop(t + 0.31);
        } else if (type === 'roar' || type === 'slam') {
          const dur = type === 'roar' ? 1.15 : 0.45;
          const o = oCtx.createOscillator(), g = oCtx.createGain(), lp = oCtx.createBiquadFilter();
          lp.type = 'lowpass'; lp.frequency.value = type === 'roar' ? 185 : 240;
          o.type = 'sawtooth'; o.frequency.setValueAtTime(type === 'roar' ? 64 : 95, t);
          o.frequency.exponentialRampToValueAtTime(26, t + dur);
          g.gain.setValueAtTime(v * 1.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          o.connect(lp); lp.connect(g); g.connect(oCtx.destination); o.start(t); o.stop(t + dur + 0.02);
        } else if (type === 'aggrh') { const o1 = oCtx.createOscillator(), o2 = oCtx.createOscillator(), lfo = oCtx.createOscillator(), lfoG = oCtx.createGain(), bp = oCtx.createBiquadFilter(), g = oCtx.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.setValueAtTime(118, t); o1.frequency.linearRampToValueAtTime(84, t + 0.35); o1.frequency.exponentialRampToValueAtTime(42, t + 1.45); o2.frequency.setValueAtTime(59, t); o2.frequency.exponentialRampToValueAtTime(28, t + 1.45); lfo.frequency.value = 36; lfoG.gain.value = 24; lfo.connect(lfoG); lfoG.connect(o1.frequency); bp.type = 'bandpass'; bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(175, t + 1.4); bp.Q.value = 1.4; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v * 1.45, t + 0.08); g.gain.setValueAtTime(v * 1.25, t + 0.85); g.gain.exponentialRampToValueAtTime(0.001, t + 1.48); o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(oCtx.destination); o1.start(t); o2.start(t); lfo.start(t); o1.stop(t + 1.5); o2.stop(t + 1.5); lfo.stop(t + 1.5); } else if (type === 'block') {
          const o = oCtx.createOscillator(), g = oCtx.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.16);
          g.gain.setValueAtTime(v * 0.75, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
          o.connect(g); g.connect(oCtx.destination); o.start(t); o.stop(t + 0.18);
        }
      } catch (_) {}
    }

    function makeOgreSkinTex() {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      const x = cv.getContext('2d'); x.fillStyle = '#4d6b3c'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 420; i++) {
        x.fillStyle = i % 3 === 0 ? 'rgba(25,38,18,0.38)' : (i % 3 === 1 ? 'rgba(132,169,85,0.25)' : 'rgba(65,52,32,0.3)');
        x.beginPath(); x.arc((i * 53) % 128, (i * 89) % 128, 2 + (i % 5), 0, 6.28); x.fill();
      }
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3); return tex;
    }

    const skinTex = makeOgreSkinTex(); const RAGE_SKIN_COL = new THREE.Color(0x8c3424), BASE_SKIN_COL = new THREE.Color(0xffffff); const SNAKE_SEG_GEOS = Array.from({length:16},(_,i)=>new THREE.SphereGeometry(i===0?0.115:Math.max(0.022,(1-(i/15)*0.82)*0.098),8,7)); const SLIME_DROP_GEO = new THREE.SphereGeometry(0.08, 6, 6); const OGRE_CHUNK_GEO = new THREE.DodecahedronGeometry(0.26, 0);
    const MAT = {
      skin: new THREE.MeshStandardMaterial({ color: 0xffffff, map: skinTex, bumpMap: skinTex, bumpScale: 0.04, roughness: 0.76 }),
      belly: new THREE.MeshStandardMaterial({ color: 0x738c54, roughness: 0.82 }),
      wart: new THREE.MeshStandardMaterial({ color: 0x364726, roughness: 0.9 }),
      bark: new THREE.MeshStandardMaterial({ color: 0x3e2716, roughness: 0.94 }),
      woodCore: new THREE.MeshStandardMaterial({ color: 0x7c5330, roughness: 0.85 }),
      stone: new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88, metalness: 0.12 }),
      slime: new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x3f6212, emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.88 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.45, metalness: 0.78 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x29180d, roughness: 0.85 }),
      tusk: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 }),
      eye: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      snake1: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42 }),
      snake2: new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.45 }),
      snakeEye: new THREE.MeshBasicMaterial({ color: 0xef4444 })
    };
    function buildDetailedOgre() {
      const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 0.75, 14), MAT.leather);
      pelvis.position.y = 1.65; body.add(pelvis);
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.65, 0.08), p % 2 === 0 ? MAT.leather : MAT.iron);
        flap.position.set(Math.sin(a) * 0.92, 1.38, Math.cos(a) * 0.92); flap.rotation.y = a; flap.rotation.x = 0.18; body.add(flap);
      }
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.11, 8, 18), MAT.iron);
      belt.rotation.x = Math.PI / 2; belt.position.y = 1.98; body.add(belt);
      const buckle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), MAT.tusk);
      buckle.position.set(0, 1.98, 1.02); body.add(buckle);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(1.22, 18, 14), MAT.skin);
      torso.scale.set(1.12, 1.28, 0.92); torso.position.set(0, 2.85, 0.05); torso.castShadow = true; body.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), MAT.belly);
      belly.scale.set(1.04, 1.08, 0.88); belly.position.set(0, 2.52, 0.34); body.add(belly);
      const hump = new THREE.Mesh(new THREE.SphereGeometry(0.88, 14, 12), MAT.skin);
      hump.scale.set(1.15, 0.95, 0.85); hump.position.set(0, 3.68, -0.32); body.add(hump);

      [-1, 1].forEach(s => {
        const pec = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), MAT.skin);
        pec.position.set(s * 0.52, 3.35, 0.68); body.add(pec);
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), MAT.iron);
        pauldron.position.set(s * 1.28, 3.78, 0); pauldron.rotation.z = -s * 0.45; body.add(pauldron);
        for (let sp = 0; sp < 4; sp++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), MAT.iron);
          spike.position.set(s * (1.35 + sp * 0.08), 4.05 - sp * 0.14, (sp - 1.5) * 0.22);
          spike.rotation.z = -s * 0.55; body.add(spike);
        }
      });

      for (let w = 0; w < 22; w++) {
        const wa = (w * 2.399) % 6.28, wy = 2.1 + (w % 7) * 0.28;
        const wart = new THREE.Mesh(new THREE.SphereGeometry(0.06 + (w % 3) * 0.03, 7, 6), w % 4 === 0 ? MAT.slime : MAT.wart);
        wart.position.set(Math.sin(wa) * 1.18, wy, Math.cos(wa) * 0.98); body.add(wart);
      }
      const slimeNodes = [];
      for (let sl = 0; sl < 10; sl++) {
        const drip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 6), MAT.slime);
        drip.rotation.x = Math.PI; drip.position.set(((sl % 5) - 2) * 0.55, 2.25 + (sl % 3) * 0.45, 0.85 - (sl % 2) * 0.3);
        body.add(drip); slimeNodes.push(drip);
      }

      const head = new THREE.Group(); head.position.set(0, 4.25, 0.32); body.add(head);
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 12), MAT.skin);
      cranium.scale.set(0.96, 1.08, 1.05); head.add(cranium);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.28), MAT.wart);
      brow.position.set(0, 0.14, 0.42); head.add(brow);
      const nose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), MAT.belly);
      nose.position.set(0, -0.02, 0.54); head.add(nose);
      [-1, 1].forEach(s => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), MAT.eye);
        eye.position.set(s * 0.21, 0.07, 0.48); head.add(eye);
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), MAT.skin);
        ear.position.set(s * 0.56, 0.04, -0.05); ear.rotation.z = -s * 1.15; head.add(ear);
        const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10), MAT.iron);
        earRing.position.set(s * 0.66, -0.08, -0.05); head.add(earRing);
      });
      for (let cr = 0; cr < 5; cr++) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 6), MAT.tusk);
        horn.position.set(0, 0.54 - cr * 0.04, -0.15 - cr * 0.12); horn.rotation.x = -0.35 * cr; head.add(horn);
      }
      const jaw = new THREE.Group(); jaw.position.set(0, -0.22, 0.12); head.add(jaw);
      const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.52), MAT.skin);
      jawMesh.position.set(0, -0.04, 0.22); jaw.add(jawMesh);
      [-0.24, -0.12, 0, 0.12, 0.24].forEach((tx, idx) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(idx === 0 || idx === 4 ? 0.055 : 0.032, idx === 0 || idx === 4 ? 0.24 : 0.12, 6), MAT.tusk);
        f.position.set(tx, 0.12, 0.44); f.rotation.x = 0.22; jaw.add(f);
      });

      function makeLeg(sx) {
        const lp = new THREE.Group(); lp.position.set(sx * 0.56, 1.55, 0); body.add(lp);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.58, 6, 10), MAT.skin);
        thigh.position.y = -0.35; thigh.castShadow = true; lp.add(thigh);
        const knee = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), MAT.iron);
        knee.position.set(0, -0.74, 0.12); lp.add(knee);
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.56, 6, 10), MAT.skin);
        shin.position.y = -1.12; lp.add(shin);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.86), MAT.wart);
        foot.position.set(0, -1.42, 0.16); lp.add(foot);
        for (let t = -1; t <= 1; t++) {
          const toe = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), MAT.tusk);
          toe.rotation.x = Math.PI * 0.48; toe.position.set(t * 0.18, -1.46, 0.62); lp.add(toe);
        }
        return lp;
      }
      const legL = makeLeg(-1), legR = makeLeg(1);

      const armL = new THREE.Group(); armL.position.set(-1.38, 3.65, 0.05); body.add(armL);
      const uArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.95, 6, 10), MAT.skin);
      uArmL.position.y = -0.52; uArmL.castShadow = true; armL.add(uArmL);
      const fArmL = new THREE.Group(); fArmL.position.set(0, -1.08, 0); armL.add(fArmL);
      const lArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.05, 6, 10), MAT.skin);
      lArmL.position.y = -0.55; fArmL.add(lArmL);
      const bracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.55, 10), MAT.iron);
      bracerL.position.y = -0.68; fArmL.add(bracerL);
      for (let c = 0; c < 4; c++) {
        const cl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.25, 5), MAT.tusk);
        cl.position.set((c - 1.5) * 0.11, -1.18, 0.08); cl.rotation.x = Math.PI + 0.3; fArmL.add(cl);
      }

      const armR = new THREE.Group(); armR.position.set(1.42, 3.68, 0.08); body.add(armR);
      const uArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.05, 6, 10), MAT.skin);
      uArmR.position.y = -0.55; uArmR.castShadow = true; armR.add(uArmR);
      const fArmR = new THREE.Group(); fArmR.position.set(0, -1.16, 0); armR.add(fArmR);
      const lArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.12, 6, 10), MAT.skin);
      lArmR.position.y = -0.58; fArmR.add(lArmR);

      const stump = new THREE.Group(); stump.position.set(0, -1.18, 0.22); stump.rotation.x = Math.PI * 0.45; fArmR.add(stump);
      const stumpLog = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.74, 2.35, 12), MAT.bark);
      stumpLog.castShadow = true; stump.add(stumpLog);
      stump.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.38, 10), MAT.woodCore));
      for (let rt = 0; rt < 8; rt++) {
        const ra = (rt / 8) * Math.PI * 2;
        const rootSpur = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 6), MAT.bark);
        rootSpur.position.set(Math.cos(ra) * 0.68, -1.05, Math.sin(ra) * 0.68);
        rootSpur.rotation.set(Math.sin(ra) * 0.65, 0, -Math.cos(ra) * 0.65); stump.add(rootSpur);
      }
      for (let st = 0; st < 14; st++) {
        const sa = (st * 2.399) % 6.28, sy = -0.75 + (st % 6) * 0.34;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19 + (st % 3) * 0.07, 0), MAT.stone);
        rock.position.set(Math.cos(sa) * 0.62, sy, Math.sin(sa) * 0.62); rock.rotation.set(st, st * 1.4, st * 0.7); stump.add(rock);
      }
      [-0.45, 0.45].forEach(by => {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.045, 6, 14), MAT.iron);
        band.rotation.x = Math.PI / 2; band.position.y = by; stump.add(band);
      });
      for (let sd = 0; sd < 6; sd++) {
        const sDrip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 6), MAT.slime);
        sDrip.position.set(Math.cos(sd * 1.1) * 0.58, 0.3 + (sd % 3) * 0.35, Math.sin(sd * 1.1) * 0.58);
        stump.add(sDrip); slimeNodes.push(sDrip);
      }

      const shoulderSnakes = [];
      [-1, 1].forEach((side, idx) => {
        const snGrp = new THREE.Group(); snGrp.position.set(side * 0.82, 4.02, 0.18);
        const segs = [];
        for (let k = 0; k < 8; k++) {
          const seg = new THREE.Mesh(new THREE.SphereGeometry(0.075 - k * 0.005, 8, 8), idx === 0 ? MAT.snake1 : MAT.snake2);
          seg.position.set(side * k * 0.06, Math.sin(k * 0.7) * 0.12 + k * 0.05, k * 0.09);
          snGrp.add(seg); segs.push(seg);
        }
        const sHead = segs[segs.length - 1];
        [-0.03, 0.03].forEach(ex => {
          const se = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), MAT.snakeEye);
          se.position.set(ex, 0.02, 0.05); sHead.add(se);
        });
        body.add(snGrp); shoulderSnakes.push({ grp: snGrp, segs, side, phase: idx * 2.1 });
      });

      return { root, body, head, jaw, legL, legR, armL, fArmL, armR, fArmR, stump, slimeNodes, shoulderSnakes };
    }
    function spawnGroundSnake(sx, sz) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(sx, sz) : 0;
      const root = new THREE.Group(); root.position.set(sx, gy, sz);
      const segs = [], tongue = new THREE.Group();
      for (let i = 0; i < 16; i++) {
        const t = i / 15, rad = i === 0 ? 0.115 : Math.max(0.022, (1 - t * 0.82) * 0.098);
        const m = new THREE.Mesh(SNAKE_SEG_GEOS[i], i % 3 === 0 ? MAT.snake2 : MAT.snake1);
        if (i === 0) m.scale.set(1.15, 0.78, 1.45);
        m.position.set(0, rad * 0.9, -i * 0.13); root.add(m); segs.push(m);
      }
      [-0.042, 0.042].forEach(ex => {
        const ey = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), MAT.snakeEye);
        ey.position.set(ex, 0.035, 0.08); segs[0].add(ey);
      });
      [-0.015, 0.015].forEach(tx => {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.09), MAT.snakeEye);
        fork.position.set(tx, -0.01, 0.14); fork.rotation.y = tx * 8; tongue.add(fork);
      });
      segs[0].add(tongue);
      if (window.LocationManager) window.LocationManager.registerObject(root); else scene.add(root);
      const sn = { root, segs, tongue, hp: 65, alive: true, cd: 0, strikeT: 0, hitDone: false, phase: Math.random() * 6.28 };
      const tgt = {
        alive: true, isNpc: true, mesh: root, position: root.position,
        onDamage(dmg) {
          if (!sn.alive) return; sn.hp -= dmg;
          if (sn.hp <= 0) {
            sn.alive = false; tgt.alive = false;
            if (window.spawnBloodSplatter) window.spawnBloodSplatter(root.position.clone().add(new THREE.Vector3(0, 0.25, 0)), 8);
            if (root.parent) root.parent.remove(root);
            const idx = snakes.indexOf(sn); if (idx >= 0) snakes.splice(idx, 1); if (window.__DAMAGEABLE_TARGETS) { const ti = window.__DAMAGEABLE_TARGETS.indexOf(tgt); if (ti !== -1) window.__DAMAGEABLE_TARGETS.splice(ti, 1); }
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(tgt);
      snakes.push(sn);
    }

    function spawnOgreBurst(pos) {
      const grp = new THREE.Group(), list = [];
      for (let i = 0; i < 26; i++) {
        const m = new THREE.Mesh(OGRE_CHUNK_GEO, (i % 3 === 0 ? MAT.slime : (i % 2 === 0 ? MAT.skin : MAT.bark)));
        m.position.set(pos.x + (Math.random() - 0.5) * 1.4, pos.y + 1.0 + Math.random() * 2.4, pos.z + (Math.random() - 0.5) * 1.4);
        grp.add(m);
        const a = Math.random() * 6.28, spd = 4.2 + Math.random() * 7.5;
        list.push({ mesh: m, vx: Math.cos(a) * spd, vy: 5.0 + Math.random() * 6.0, vz: Math.sin(a) * spd });
      }
      scene.add(grp); chunks.push({ grp, list, age: 0 });
      if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(grp, { duration: 4.5, blinkStart: 2.6 });
    }

        const balloons = [], dropCrates = [];
    function spawnSupplyBalloon() {
      const bRoot = new THREE.Group();
      const palette = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7, 0xec4899];
      const envGroup = new THREE.Group(); envGroup.position.y = 9.5; bRoot.add(envGroup);
      for (let i = 0; i < 12; i++) {
        const gore = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 14, (i / 12) * Math.PI * 2, Math.PI / 6 + 0.02, 0.12, Math.PI * 0.76), new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.55, side: THREE.DoubleSide }));
        gore.scale.set(1, 1.28, 1); envGroup.add(gore);
      }
      const throat = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.25, 1.3, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, side: THREE.DoubleSide }));
      throat.position.y = -4.6; envGroup.add(throat);

      const basketPivot = new THREE.Group(); basketPivot.position.y = 4.6; bRoot.add(basketPivot);
      const strawMat = new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.92 });
      const darkStraw = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.95 });
      const basket = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 2.1), strawMat);
      basket.position.y = -3.8; basketPivot.add(basket);
      for (let w = 0; w < 6; w++) {
        const weave = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 6, 4), w % 2 === 0 ? darkStraw : strawMat);
        weave.rotation.x = Math.PI / 2; weave.rotation.z = Math.PI / 4; weave.position.y = -4.35 + w * 0.22; basketPivot.add(weave);
      }
      [[-0.95,-0.95],[0.95,-0.95],[0.95,0.95],[-0.95,0.95]].forEach(([rx,rz])=>{
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.8, 6), darkStraw);
        rope.position.set(rx * 1.15, -1.5, rz * 1.15); rope.rotation.z = -rx * 0.12; rope.rotation.x = rz * 0.12; basketPivot.add(rope);
      });
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.45, 10), MAT.iron);
      burner.position.y = -1.65; basketPivot.add(burner);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 10), new THREE.MeshBasicMaterial({ color: 0xffedd5 }));
      flame.position.y = -1.05; basketPivot.add(flame);

      const queue = [
        { id: 'shotgun', name: 'Дробовик', type: 'weapon', icon: '🔫', count: 1 },
        { id: 'rifle', name: 'Автомат', type: 'weapon', icon: '🪖', count: 1 },
        { id: 'wooden_stick', name: 'Крепкая палка', type: 'weapon', icon: '🪵', count: 1 }, { id: 'banknote', name: 'Крупная пачка', type: 'money', icon: '💵', amount: 1000 }, { id: 'gold_coin', name: 'Горсть золота', type: 'money', icon: '🪙', amount: 350 }, { id: 'medkit', name: 'Аптечка', type: 'heal', icon: '🩹', heal: 50, count: 2 }, { id: 'banknote', name: 'Заначка с шара', type: 'money', icon: '💵', amount: 750 },
        { id: 'shotgun', name: 'Дробовик', type: 'weapon', icon: '🔫', count: 1 },
        { id: 'viking_sword', name: 'Меч Викингов', type: 'weapon', icon: '⚔️', count: 1 },
        { id: 'rifle', name: 'Автомат', type: 'weapon', icon: '🪖', count: 1 },
        { id: 'wooden_stick', name: 'Крепкая палка', type: 'weapon', icon: '🪵', count: 1 }, { id: 'banknote', name: 'Крупная пачка', type: 'money', icon: '💵', amount: 1000 }, { id: 'gold_coin', name: 'Горсть золота', type: 'money', icon: '🪙', amount: 350 }, { id: 'medkit', name: 'Аптечка', type: 'heal', icon: '🩹', heal: 50, count: 2 }, { id: 'banknote', name: 'Заначка с шара', type: 'money', icon: '💵', amount: 750 },
        { id: 'shotgun', name: 'Дробовик', type: 'weapon', icon: '🔫', count: 1 },
        { id: 'wooden_stick', name: 'Крепкая палка', type: 'weapon', icon: '🪵', count: 1 }, { id: 'banknote', name: 'Крупная пачка', type: 'money', icon: '💵', amount: 1000 }, { id: 'gold_coin', name: 'Горсть золота', type: 'money', icon: '🪙', amount: 350 }, { id: 'medkit', name: 'Аптечка', type: 'heal', icon: '🩹', heal: 50, count: 2 }, { id: 'banknote', name: 'Заначка с шара', type: 'money', icon: '💵', amount: 750 }
      ];
      bRoot.position.set(840, 36, 400); bRoot.traverse(c=>{if(c.material){c.material=c.material.clone();c.material.transparent=true;c.material.opacity=0;}}); scene.add(bRoot); balloons.push({ root: bRoot, basketPivot, flame, ang: 0.45, rad: 935, dropT: 3.5, op: 0, queue });
      if (window.GAME_UI_API) window.GAME_UI_API.showToast('🎈 Над побережьем летит воздушный шар с припасами! Следи за сбросом груза!');
    }

    let ogreWave = { active: false, wave: 1, breakT: 0, rewardDropped: false };

    function spawnSingleOgre(sx, sz) {
      const rig = buildDetailedOgre();
      const gy = window.getTerrainHeight ? window.getTerrainHeight(sx, sz) : 0;
      rig.root.position.set(sx, gy, sz);
      const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.11), new THREE.MeshBasicMaterial({ color: 0x090a0f, side: THREE.DoubleSide }));
      const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.075), new THREE.MeshBasicMaterial({ color: 0x84cc16, side: THREE.DoubleSide }));
      hpFill.position.z = 0.006;
      const hpBar = new THREE.Group(); hpBar.position.y = 5.35; hpBar.add(hpBg, hpFill); rig.root.add(hpBar);
      if (window.LocationManager) window.LocationManager.registerObject(rig.root); else scene.add(rig.root);
      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x: sx, z: sz, r: 1.35, topY: gy + 4.8 }) : null;
      const maxHp = Math.round(1150 * (1 + (ogreWave.wave - 1) * 0.24));
      const ogreSkinMat = MAT.skin.clone(); ogreSkinMat.transparent = false; ogreSkinMat.opacity = 1; rig.root.visible = true; const ogre = { rig, hpBar, hpFill, col, skinMat: ogreSkinMat, hp: maxHp, maxHp, alive: true, walkPhase: 0, lastStepSide: 0, atkTimer: 0, atkCd: 1.4, atkHitDone: false, guardTimer: 0, slimeTimer: 0, stumpLostCd: 30.0, stumpPullT: 0 }; rig.root.traverse(ch => { if (ch.isMesh && ch.material === MAT.skin) ch.material = ogreSkinMat; });
      const dmgTgt = {
        alive: true, isNpc: true, mesh: rig.root, position: rig.root.position,
        onDamage(dmg, hitPos) {
          if (!ogre.alive) return;
          const eqW = (window.GAME_STATE && window.GAME_STATE.activeSlot >= 0) ? window.GAME_STATE.weaponSlots[window.GAME_STATE.activeSlot] : null; let finalDmg = (eqW && eqW.id === 'shotgun') ? dmg * 3 : dmg, isFrontal = true;
          if (hitPos) {
            const toHitX = hitPos.x - rig.root.position.x, toHitZ = hitPos.z - rig.root.position.z;
            const fwdX = Math.sin(rig.root.rotation.y), fwdZ = Math.cos(rig.root.rotation.y);
            isFrontal = ((toHitX * fwdX + toHitZ * fwdZ) / (Math.hypot(toHitX, toHitZ) || 1)) > -0.15;
          }
          if (ogre.stumpPullT > 0) { finalDmg *= 2; } else if (isFrontal && ogre.atkTimer <= 0.15) {
            finalDmg = Math.max(1, Math.round(dmg * 0.50));
            ogre.guardTimer = 1.35; playOgreSfx('block', rig.root.position);
          }
          ogre.hp -= finalDmg;
          const pct = Math.max(0, ogre.hp / ogre.maxHp);
          hpFill.scale.x = Math.max(0.001, pct); hpFill.position.x = -(1.58 * (1 - pct)) * 0.5;
          if (ogre.hp <= 0) {
            ogre.alive = false; dmgTgt.alive = false;
            if (ogre.col && window.removeDynamicCollider) window.removeDynamicCollider(ogre.col);
            playOgreSfx('roar', rig.root.position);
            if (window.spawnBloodSplatter) window.spawnBloodSplatter(rig.root.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 32);
            spawnOgreBurst(rig.root.position);
            if (window.spawnWorldLoot) {
              const rx = rig.root.position.x, rz = rig.root.position.z;
              window.spawnWorldLoot(rx, rz, { id: 'banknote', type: 'money', icon: '💵', name: 'Сокровище огра', amount: 650 });
              window.spawnWorldLoot(rx + 0.9, rz, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 2 }); window.spawnWorldLoot(rx - 0.9, rz + 0.5, { id: 'grenade', type: 'grenade', icon: '💣', name: 'Граната', count: 6 });
            }
            if (rig.root.parent) rig.root.parent.remove(rig.root); if (ogre.skinMat) ogre.skinMat.dispose();
            const idx = ogres.indexOf(ogre); if (idx >= 0) ogres.splice(idx, 1); if (window.__DAMAGEABLE_TARGETS) { const ti = window.__DAMAGEABLE_TARGETS.indexOf(dmgTgt); if (ti !== -1) window.__DAMAGEABLE_TARGETS.splice(ti, 1); }
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgTgt);
      ogres.push(ogre); playOgreSfx('roar', rig.root.position);
      for (let s = 0; s < 3; s++) { const sa = (s / 3) * Math.PI * 2; spawnGroundSnake(sx + Math.cos(sa) * 2.6, sz + Math.sin(sa) * 2.6); }
    }

    function launchOgreWave(wNum) {
      ogreWave.wave = wNum; ogreWave.breakT = 0;
      const cnt = Math.min(4, 1 + Math.floor((wNum - 1) * 0.25));
      if (window.GAME_UI_API) window.GAME_UI_API.showToast('👹 Идут Огры со змеями (Волна ' + wNum + ')!');
      for (let i = 0; i < cnt; i++) { const ang = (i / cnt) * Math.PI * 2 + wNum * 0.9; spawnSingleOgre(Math.cos(ang) * 72, Math.sin(ang) * 72); }
    }

    window.setOgreFrenzyEnabled = function(en) {
      if (en) { if (ogreWave.active) return; ogreWave.active = true; launchOgreWave(ogreWave.wave || 1); }
      else {
        ogreWave.active = false; ogreWave.breakT = 0;
        for (let i = ogres.length - 1; i >= 0; i--) { const o = ogres[i]; if (o.col && window.removeDynamicCollider) window.removeDynamicCollider(o.col); if (o.rig.root.parent) o.rig.root.parent.remove(o.rig.root); }
        ogres.length = 0;
        for (let i = snakes.length - 1; i >= 0; i--) { if (snakes[i].root.parent) snakes[i].root.parent.remove(snakes[i].root); }
        snakes.length = 0;
        if (window.GAME_UI_API) window.GAME_UI_API.showToast('🐍 Огры и змеи отозваны.');
      }
    };
    window.getOgreWaveInfo = function() { return { active: ogreWave.active, wave: ogreWave.wave || 1 }; };

    return function updateOgresAndSnakes(dt, elapsed) {
      if (!player || !player.root) return;
      const pPos = player.root.position;
      if (ogreWave.active) {
        if (ogres.length === 0 && snakes.length === 0 && ogreWave.breakT === 0) { if (ogreWave.wave === 2 && !ogreWave.rewardDropped) { ogreWave.rewardDropped = true; spawnSupplyBalloon(); } ogreWave.wave++; ogreWave.breakT = 15.0; if (window.GAME_UI_API) window.GAME_UI_API.showToast('🏆 Огры повержены! Следующая волна через 15 сек...'); }
        else if (ogreWave.breakT > 0) { ogreWave.breakT -= dt; if (ogreWave.breakT <= 0 && ogreWave.active) { ogreWave.breakT = 0; launchOgreWave(ogreWave.wave); } }
      }
      for (let i = slimeDrops.length - 1; i >= 0; i--) {
        const sd = slimeDrops[i]; sd.vy -= 14 * dt; sd.mesh.position.y += sd.vy * dt; sd.life -= dt;
        const gy = (window.getTerrainHeight ? window.getTerrainHeight(sd.mesh.position.x, sd.mesh.position.z) : 0) + 0.03;
        if (sd.mesh.position.y <= gy) { sd.mesh.position.y = gy; sd.mesh.scale.set(2.2, 0.18, 2.2); sd.vy = 0; }
        if (sd.life <= 0) { scene.remove(sd.mesh); slimeDrops.splice(i, 1); }
      }
      for (let i = chunks.length - 1; i >= 0; i--) {
        const c = chunks[i]; c.age += dt;
        if (c.age >= 4.5 || !c.grp.parent) { chunks.splice(i, 1); continue; }
        for (const p of c.list) { p.vy -= 18 * dt; p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt; const gy = (window.getTerrainHeight ? window.getTerrainHeight(p.mesh.position.x, p.mesh.position.z) : 0) + 0.15; if (p.mesh.position.y < gy) { p.mesh.position.y = gy; p.vy = Math.abs(p.vy) * 0.2; } }
      }
      for (let i = snakes.length - 1; i >= 0; i--) {
        const sn = snakes[i]; if (!sn.alive) continue;
        const sp = sn.root.position, dx = pPos.x - sp.x, dz = pPos.z - sp.z, dist = Math.hypot(dx, dz) || 0.01;
        sn.root.rotation.y = Math.atan2(dx, dz); sn.cd = Math.max(0, sn.cd - dt);
        if (dist > 1.35) { sp.x += (dx / dist) * 4.4 * dt; sp.z += (dz / dist) * 4.4 * dt; }
        else if (sn.cd <= 0 && window.GAME_STATE && window.GAME_UI_API) {
          sn.cd = 1.25; window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - 12); window.GAME_UI_API.updateHpBar(); window.GAME_UI_API.showToast('🐍 Укус ядовитой змеи! (-12 HP)');
          if (window.GAME_STATE.hp <= 0) { if (window.triggerPlayerDeathScreen) window.triggerPlayerDeathScreen(player); window.GAME_STATE.hp = window.GAME_STATE.maxHp; window.GAME_UI_API.updateHpBar(); pPos.set(0, (window.getTerrainHeight ? window.getTerrainHeight(0, 0) : 0) + 0.1, 4.2); }
        }
        sp.y = window.getTerrainHeight ? window.getTerrainHeight(sp.x, sp.z) : 0;
        for (let k = 0; k < sn.segs.length; k++) sn.segs[k].position.x = Math.sin(elapsed * 11 + sn.phase + k * 0.65) * 0.16 * (k / 9);
      }
      for (let i = ogres.length - 1; i >= 0; i--) {
        const o = ogres[i]; if (!o.alive) continue;
        const r = o.rig, pos = r.root.position;
        if (o.col) { o.col.x = pos.x; o.col.z = pos.z; }
        o.hpBar.lookAt(pPos.x, pos.y + 5.2, pPos.z);
        const dx = pPos.x - pos.x, dz = pPos.z - pos.z, dist = Math.hypot(dx, dz) || 0.01;
        let dYaw = Math.atan2(dx, dz) - r.root.rotation.y;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2; while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        r.root.rotation.y += dYaw * Math.min(1, 3.2 * dt);
        o.atkCd = Math.max(0, o.atkCd - dt); o.guardTimer = Math.max(0, o.guardTimer - dt); o.stumpLostCd = Math.max(0, o.stumpLostCd - dt); if (o.stumpLostCd <= 0 && o.stumpPullT <= 0 && o.atkTimer <= 0 && dist < 14) { o.stumpLostCd = 30.0; o.stumpPullT = 4.6; playOgreSfx("aggrh", pos); if (window.GAME_UI_API) window.GAME_UI_API.showToast("👹 АГГГГРХ!!! Огр в ярости уронил пень! Бей его (2x урон)!"); } if (o.stumpPullT > 0) { o.stumpPullT = Math.max(0, o.stumpPullT - dt); o.skinMat.color.lerp(RAGE_SKIN_COL, Math.min(1, 5 * dt)); const tug = Math.sin(elapsed * 22); r.body.rotation.x = 0.48 + tug * 0.06; r.armR.rotation.x = -0.55 + tug * 0.14; r.fArmR.rotation.x = -0.35; r.armL.rotation.x = -0.65 - tug * 0.14; r.fArmL.rotation.x = -0.45; r.stump.position.set(0, -1.55, 0.45); r.stump.rotation.x = Math.PI * 0.12; r.jaw.rotation.x = 0.48 + Math.abs(tug) * 0.2; if (o.stumpPullT === 0) { r.stump.position.set(0, -1.18, 0.22); r.stump.rotation.x = Math.PI * 0.45; playOgreSfx("slam", pos); } pos.y = window.getTerrainHeight ? window.getTerrainHeight(pos.x, pos.z) : 0; continue; } else { o.skinMat.color.lerp(BASE_SKIN_COL, Math.min(1, 4 * dt)); }
        o.slimeTimer -= dt;
        if (o.slimeTimer <= 0) {
          o.slimeTimer = 0.45 + Math.random() * 0.5;
          const drop = new THREE.Mesh(SLIME_DROP_GEO, MAT.slime);
          drop.position.set(pos.x + (Math.random() - 0.5) * 1.4, pos.y + 2.4, pos.z + (Math.random() - 0.5) * 1.4);
          scene.add(drop); slimeDrops.push({ mesh: drop, vy: -1.5, life: 3.5 });
        }
        r.slimeNodes.forEach((sn, idx) => { sn.scale.y = 0.8 + Math.sin(elapsed * 4 + idx) * 0.35; });
        r.shoulderSnakes.forEach(ss => { ss.grp.rotation.y = Math.sin(elapsed * 3.5 + ss.phase) * 0.32; ss.segs.forEach((sg, idx) => { sg.position.x = ss.side * idx * 0.06 + Math.sin(elapsed * 7 + idx + ss.phase) * 0.06; }); });
        if (o.atkTimer > 0) {
          o.atkTimer = Math.max(0, o.atkTimer - dt);
          const p = 1 - (o.atkTimer / 0.95);
          if (p < 0.42) { const k = p / 0.42; r.armR.rotation.x = -2.4 * k; r.fArmR.rotation.x = -0.8 * k; r.body.rotation.x = -0.22 * k; r.jaw.rotation.x = 0.55 * k; }
          else {
            const k = (p - 0.42) / 0.58, slam = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
            r.armR.rotation.x = -2.4 + 3.1 * slam; r.fArmR.rotation.x = -0.8 + 0.6 * slam; r.body.rotation.x = -0.22 + 0.52 * slam;
            if (!o.atkHitDone && p >= 0.58) {
              o.atkHitDone = true; playOgreSfx('slam', pos);
              if (dist < 42) shakeAmt = Math.max(shakeAmt, (1 - dist / 42) * 0.55);
              if (Array.isArray(window.__DAMAGEABLE_TARGETS)) { const smashPt = pos.clone().add(new THREE.Vector3(Math.sin(r.root.rotation.y)*2.8, 2.0, Math.cos(r.root.rotation.y)*2.8)); window.__DAMAGEABLE_TARGETS.slice().forEach(t=>{ if(t && t.alive && !t.isNpc && t.position && smashPt.distanceTo(t.position)<=8.5 && typeof t.onDamage==='function') t.onDamage(450, smashPt, 'grenade'); }); } if (dist <= 5.6 && Math.abs(pPos.y - pos.y) < 3.5 && window.GAME_STATE && window.GAME_UI_API) {
                window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - Math.min(58, 38 + ogreWave.wave * 4)); window.GAME_UI_API.updateHpBar(); window.GAME_UI_API.showToast('💥 Огр сокрушил вас пнём! (-58 HP)');
                pPos.x += (dx / dist) * 4.5; pPos.z += (dz / dist) * 4.5;
                if (window.GAME_STATE.hp <= 0) { if (window.triggerPlayerDeathScreen) window.triggerPlayerDeathScreen(player); window.GAME_STATE.hp = window.GAME_STATE.maxHp; window.GAME_UI_API.updateHpBar(); pPos.set(0, (window.getTerrainHeight ? window.getTerrainHeight(0, 0) : 0) + 0.1, 4.2); }
              }
            }
          }
        } else {
          r.body.rotation.x *= 0.88; r.jaw.rotation.x = 0.12 + Math.sin(elapsed * 2.5) * 0.08;
          const gK = Math.min(1, o.guardTimer * 2.5);
          r.armR.rotation.x += ((-1.35 * gK - 0.25 * (1 - gK)) - r.armR.rotation.x) * Math.min(1, 8 * dt);
          r.armR.rotation.y += ((-0.85 * gK) - r.armR.rotation.y) * Math.min(1, 8 * dt);
          r.fArmR.rotation.x += ((-0.95 * gK - 0.2 * (1 - gK)) - r.fArmR.rotation.x) * Math.min(1, 8 * dt);
          const pInHouse = Math.hypot(pPos.x, pPos.z) > 27 && Math.hypot(pPos.x, pPos.z) < 43 && (pPos.y - pos.y) > 0.25; if (dist > 4.6 && !(dist < 9.2 && ((pPos.y - pos.y) > 2.2 || pInHouse))) {
            if (window.steerMobWithAvoidanceAndBreak) window.steerMobWithAvoidanceAndBreak(o, pos, pPos.x, pPos.z, 1.55, 0, 0, dt);
            else { pos.x += (dx / dist) * 1.55 * dt; pos.z += (dz / dist) * 1.55 * dt; }
            o.walkPhase += dt * 3.4; const sw = Math.sin(o.walkPhase);
            r.legL.rotation.x = sw * 0.45; r.legR.rotation.x = -sw * 0.45; r.armL.rotation.x = -sw * 0.35;
            r.body.rotation.z = sw * 0.06; r.body.position.y = Math.abs(Math.cos(o.walkPhase)) * 0.14;
            const stepSign = sw >= 0 ? 1 : -1;
            if (stepSign !== o.lastStepSide && Math.abs(sw) > 0.85) { o.lastStepSide = stepSign; playOgreSfx('step', pos); if (dist < 24) shakeAmt = Math.max(shakeAmt, (1 - dist / 24) * 0.09); }
          } else if (o.atkCd <= 0) { o.atkTimer = 0.95; o.atkCd = 2.35; o.atkHitDone = false; playOgreSfx('roar', pos); }
        }
        pos.y = window.getTerrainHeight ? window.getTerrainHeight(pos.x, pos.z) : 0;
      }
      for (let bi = balloons.length - 1; bi >= 0; bi--) { const b = balloons[bi]; b.ang += dt * 0.028; const fadeIn = Math.min(1, (b.ang - 0.45) / 0.35), fadeOut = Math.max(0, Math.min(1, (3.95 - b.ang) / 0.40)); b.op = fadeIn * fadeOut; b.root.traverse(c=>{if(c.material) c.material.opacity = b.op;}); const bx = Math.cos(b.ang) * b.rad + Math.sin(elapsed * 0.5) * 10, bz = Math.sin(b.ang) * b.rad + Math.cos(elapsed * 0.4) * 10; const gy = window.getTerrainHeight ? window.getTerrainHeight(bx, bz) : 0; b.root.position.set(bx, Math.max(gy + 26, 30 + Math.sin(elapsed * 0.9) * 2.5), bz); b.root.rotation.y = -b.ang; b.basketPivot.rotation.z = Math.sin(elapsed * 1.8) * 0.085; b.basketPivot.rotation.x = Math.cos(elapsed * 1.5) * 0.065; b.flame.scale.setScalar(0.85 + Math.sin(elapsed * 24) * 0.25); b.dropT -= dt; if (b.dropT <= 0 && b.queue.length > 0) { b.dropT = 7.8; const item = b.queue.shift(); const box = new THREE.Group(); const crate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), MAT.woodCore); const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.42), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); const chute = new THREE.Mesh(new THREE.SphereGeometry(1.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })); chute.position.y = 2.6; box.add(crate, band, chute); box.position.copy(b.root.position); scene.add(box); dropCrates.push({ mesh: box, chute, item, vy: -5.2 }); if (window.GAME_UI_API) window.GAME_UI_API.showToast('🪂 С шара сброшен груз: ' + item.name + '!'); } if (b.ang >= 3.95) { scene.remove(b.root); balloons.splice(bi, 1); } } for (let di = dropCrates.length - 1; di >= 0; di--) { const dc = dropCrates[di]; dc.vy = Math.max(-14, dc.vy - 9.8 * dt); dc.mesh.position.y += dc.vy * dt; dc.mesh.rotation.y += dt * 1.5; const gy = window.getTerrainHeight ? window.getTerrainHeight(dc.mesh.position.x, dc.mesh.position.z) : 0; if (dc.mesh.position.y <= gy + 0.68) { dc.mesh.position.y = gy + 0.68; if (dc.chute) dc.chute.visible = false; if (window.registerInteractable) { const cBox = dc.mesh, cItem = dc.item, cCol = window.registerDynamicCollider ? window.registerDynamicCollider({ x: cBox.position.x, z: cBox.position.z, r: 0.95, isBox: true, rx: 0.72, rz: 0.72, rotY: cBox.rotation.y, topY: gy + 1.38 }) : null; window.registerInteractable({ position: cBox.position, radius: 3.0, label: 'Открыть ящик с шара: ' + cItem.name, onInteract() { if (this.opened) return; this.opened = true; this.disabled = true; this.radius = 0; if (window.spawnWorldLoot) { window.spawnWorldLoot(cBox.position.x, cBox.position.z, cItem); if (cItem.id === 'shotgun' || cItem.id === 'rifle') window.spawnWorldLoot(cBox.position.x + 1.1, cBox.position.z, { id: 'ammo_' + cItem.id, type: 'ammo', weaponId: cItem.id, icon: '📦', name: 'Ящик патронов', count: cItem.id === 'rifle' ? 120 : 36 }); } if (cCol && window.removeDynamicCollider) window.removeDynamicCollider(cCol); scene.remove(cBox); } }); } dropCrates.splice(di, 1); } } if (shakeAmt > 0.002 && camera) { camera.position.x += (Math.random() - 0.5) * shakeAmt; camera.position.y += (Math.random() - 0.5) * shakeAmt; shakeAmt *= Math.pow(0.015, dt); }
    };
  };
})();
