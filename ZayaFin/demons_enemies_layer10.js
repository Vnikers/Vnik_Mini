// =============================================================================
// [LAYER 10: ROUNDED ANATOMICAL DEMONS (3 CLASSES), BURROWS & 3-WAVE AI]
// =============================================================================
(function() {
  window.initDemonsLayer = function(scene, player) {
        function makeDemonFurTex(hex){const cv=document.createElement("canvas");cv.width=128;cv.height=128;const x=cv.getContext("2d");x.fillStyle=hex;x.fillRect(0,0,128,128);for(let i=0;i<900;i++){const px=(i*47)%128,py=(i*73)%128;x.strokeStyle=i%2?"rgba(10,5,5,0.42)":"rgba(255,190,170,0.14)";x.lineWidth=1.2;x.beginPath();x.moveTo(px,py);x.lineTo(px+((i%5)-2)*2,py+9);x.stroke();}const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;}
    const CHUNK_GEO = new THREE.DodecahedronGeometry(0.16, 0);
    const activeChunks = [];
    function spawnDemonBurstChunks(pos, kind) {
      const grp = new THREE.Group();
      const mainCol = kind === 'mage' ? 0x6d28d9 : (kind === 'brute' ? 0x991b1b : 0xdc2626);
      const fleshCol = kind === 'mage' ? 0x3b0764 : 0x450a0a;
      const glowCol = kind === 'mage' ? 0x38bdf8 : 0xfacc15;
      const cMat = new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.55 });
      const fMat = new THREE.MeshStandardMaterial({ color: fleshCol, roughness: 0.42 });
      const bMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.3 });
      const gMat = new THREE.MeshBasicMaterial({ color: glowCol });
      const list = [];
      const count = kind === 'brute' ? 24 : (kind === 'mage' ? 18 : 15);
      for (let i = 0; i < count; i++) {
        const isHorn = (i < 3);
        const isGlow = (i >= 3 && i < 6);
        const geo = isHorn ? GEO.hornSeg1 : (isGlow ? GEO.eyeSph : CHUNK_GEO);
        const mat = isHorn ? bMat : (isGlow ? gMat : (i % 2 === 0 ? cMat : fMat));
        const m = new THREE.Mesh(geo, mat);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.55, pos.y + 0.45 + Math.random() * 1.15, pos.z + (Math.random() - 0.5) * 0.55);
        m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
        const sc = isHorn ? (kind === 'brute' ? 1.35 : 1.05) : (isGlow ? 1.45 : ((kind === 'brute' ? 0.95 : 0.65) + Math.random() * 0.85));
        m.scale.set(sc * 1.18, sc * 0.84, sc);
        grp.add(m);
        const a = Math.random() * Math.PI * 2, spd = 3.8 + Math.random() * 6.6;
        list.push({ mesh: m, vx: Math.cos(a) * spd, vy: 4.2 + Math.random() * 5.2, vz: Math.sin(a) * spd, rx: (Math.random() - 0.5) * 15 });
      }
      scene.add(grp);
      activeChunks.push({ grp, list, age: 0 });
      if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(grp, { duration: 4.2, blinkStart: 2.5 });
    }
        // Универсальный ИИ-навигатор для всех мобов: приоритет — спокойный обход домов/препятствий; при тупике — разрушение стены
    window.steerMobWithAvoidanceAndBreak = function(mobState, pos, goalX, goalZ, speed, sepX, sepZ, dt) {
      const dx = goalX - pos.x, dz = goalZ - pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const baseAng = Math.atan2(dx, dz);
      const cols = window.getNearbyColliders ? window.getNearbyColliders(pos.x, pos.z) : (window.WORLD_COLLIDERS || []);
      const mobR = (mobState.col && mobState.col.r) ? mobState.col.r : 0.48;

      function isAngleClear(ang, checkDist) {
        const sx = Math.sin(ang), sz = Math.cos(ang);
        for (let step = 1.4; step <= checkDist; step += 1.4) {
          const px = pos.x + sx * step, pz = pos.z + sz * step;
          for (let i = 0; i < cols.length; i++) {
            const c = cols[i];
            if (!c || c === mobState.col) continue;
            if (pos.y >= (c.topY || 2.0) - 0.15) continue;
            const md = (c.r || 0.4) + mobR + 0.12;
            const cdx = px - c.x, cdz = pz - c.z;
            if (cdx * cdx + cdz * cdz < md * md) return false;
          }
        }
        return true;
      }

      // Проверяем углы веером: 0°, ±28°, ±58°, ±92°, ±128° (приоритет плавному обходу домов)
      const candOffsets = [0, 0.42, -0.42, 0.95, -0.95, 1.55, -1.55, 2.35, -2.35];
      let chosenAng = null;
      for (let i = 0; i < candOffsets.length; i++) {
        const testAng = baseAng + candOffsets[i];
        if (isAngleClear(testAng, 2.6)) { chosenAng = testAng; break; }
      }

      const prevX = pos.x, prevZ = pos.z;
      if (chosenAng !== null) {
        pos.x += (Math.sin(chosenAng) * speed + sepX) * dt;
        pos.z += (Math.cos(chosenAng) * speed + sepZ) * dt;
      } else {
        // Все углы перекрыты — идём прямо и готовимся разнести стену
        pos.x += (Math.sin(baseAng) * speed * 0.5 + sepX) * dt;
        pos.z += (Math.cos(baseAng) * speed * 0.5 + sepZ) * dt;
      }

      // Жёсткое выталкивание из оставшихся коллайдеров (чтобы не проходить сквозь неразрушимые объекты)
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (!c || c === mobState.col) continue;
        if (pos.y >= (c.topY || 2.0) - 0.15) continue;
        const cdx = pos.x - c.x, cdz = pos.z - c.z;
        const md = (c.r || 0.4) + mobR, dSq = cdx * cdx + cdz * cdz;
        if (dSq < md * md && dSq > 0.00001) {
          const d = Math.sqrt(dSq), push = (md - d) / d;
          pos.x += cdx * push;
          pos.z += cdz * push;
        }
      }

      // Если моб упёрся в разрушаемую стену/ящик и стоит почти на месте > 1.1с — он ломает препятствие и проходит сквозь него!
      const moved = Math.hypot(pos.x - prevX, pos.z - prevZ);
      if (moved < speed * dt * 0.28 || chosenAng === null) {
        mobState.stuckTimer = (mobState.stuckTimer || 0) + dt;
        if (mobState.stuckTimer >= 1.15) {
          mobState.stuckTimer = 0;
          if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
            const smashPt = new THREE.Vector3(pos.x + Math.sin(baseAng) * 1.4, pos.y + 1.1, pos.z + Math.cos(baseAng) * 1.4);
            const list = window.__DAMAGEABLE_TARGETS.slice();
            for (let i = 0; i < list.length; i++) {
              const t = list[i];
              if (!t || !t.alive || !t.position || t.isNpc || t.mesh === mobState.rig.root) continue;
              if (smashPt.distanceTo(t.position) <= 4.6 && typeof t.onDamage === 'function') {
                t.onDamage(220, smashPt, 'grenade');
              }
            }
          }
        }
      } else {
        mobState.stuckTimer = Math.max(0, (mobState.stuckTimer || 0) - dt * 0.5);
      }
    };
    const activeDemons = [];
    const activeFireballs = [];
    const activeBurrows = [];

    const GEO_RIG_CACHE = {}; function getCachedGeo(k, fn){ return GEO_RIG_CACHE[k] || (GEO_RIG_CACHE[k] = fn()); } const GEO = {
      hornSeg1: new THREE.ConeGeometry(0.052, 0.24, 10),
      hornSeg2: new THREE.ConeGeometry(0.036, 0.26, 10),
      clawCone: new THREE.ConeGeometry(0.018, 0.14, 7),
      eyeSph:   new THREE.SphereGeometry(0.030, 8, 8),
      jointSph: new THREE.SphereGeometry(0.085, 10, 8),
      tailSeg:  new THREE.CylinderGeometry(0.016, 0.030, 0.34, 8),
      tailTip:  new THREE.ConeGeometry(0.055, 0.16, 6),
      fbCore:   new THREE.SphereGeometry(0.20, 12, 10),
      fbHalo:   new THREE.SphereGeometry(0.36, 12, 10)
    };

    const MAT_SHARED = {
      hornBone:   new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.42, metalness: 0.25 }),
      clawMat:    new THREE.MeshStandardMaterial({ color: 0x090a0f, roughness: 0.30 }),
      eyeGlow:    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      mageEye:    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      fireCore:   new THREE.MeshBasicMaterial({ color: 0xffedd5 }),
      fireOuter:  new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.86 }),
      burrowRim:  new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.95 }),
      burrowHole: new THREE.MeshBasicMaterial({ color: 0x09090b })
    };

    // Округлённая органическая 3D-модель чёрта (без квадратных блоков!)
    function buildDemonRig(kind) {
      const root = new THREE.Group();
      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const isImp = (kind === 'imp');
      const isMage = (kind === 'mage');
      const isBrute = (kind === 'brute');

      // Индивидуальный материал кожи на каждого чёрта (исключает общее затухание живых врагов)
      if (!MAT_SHARED.skins) { MAT_SHARED.skins = {}; ['imp','mage','brute'].forEach(k => { const hx = k === 'imp' ? '#a31d1d' : (k === 'mage' ? '#5821a8' : '#7f1d1d'); const ft = makeDemonFurTex(hx); MAT_SHARED.skins[k] = new THREE.MeshStandardMaterial({ map: ft, bumpMap: ft, bumpScale: 0.03, roughness: 0.68 }); }); MAT_SHARED.mane = new THREE.MeshStandardMaterial({ color: 0x181010, roughness: 0.92 }); MAT_SHARED.robe = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.85 }); } const skinMat = MAT_SHARED.skins[kind];
      const scale = isImp ? 0.88 : (isMage ? 1.12 : 1.42);
      bodyPivot.scale.setScalar(scale);

      // Округлый таз и мускулистый торс (CapsuleGeometry / сферы)
      const torsoR = isBrute ? 0.38 : (isMage ? 0.19 : 0.23);
      const torsoH = isBrute ? 0.52 : (isMage ? 0.62 : 0.42);
      const pelvis = new THREE.Mesh(getCachedGeo("pel_"+kind, ()=>new THREE.SphereGeometry(torsoR * 0.92, 10, 8)), skinMat);
      pelvis.scale.set(1.05, 0.72, 0.82);
      pelvis.position.y = 0.82; const maneMat = MAT_SHARED.mane; for (let m = 0; m < 5; m++) { const spk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), maneMat); spk.position.set(0, 0.95 + m * 0.12, -torsoR * 0.78); spk.rotation.x = -0.85; bodyPivot.add(spk); }
      bodyPivot.add(pelvis);

      const torso = new THREE.Mesh(getCachedGeo("tor_"+kind, ()=>new THREE.CapsuleGeometry(torsoR, torsoH, 6, 10)), skinMat);
      torso.scale.set(1.12, 1.0, isBrute ? 0.88 : 0.76);
      torso.position.y = 0.86 + torsoH * 0.65;
      torso.castShadow = (activeDemons.length < 18);
      bodyPivot.add(torso);

      // Округлые грудные мышцы / наплечные рога
      [-1, 1].forEach(s => {
        const pec = new THREE.Mesh(getCachedGeo("pec_"+kind, ()=>new THREE.SphereGeometry(torsoR * 0.55, 8, 6)), skinMat);
        pec.position.set(s * torsoR * 0.48, 0.92 + torsoH * 0.85, torsoR * 0.46);
        bodyPivot.add(pec);

        const spike = new THREE.Mesh(GEO.hornSeg1, MAT_SHARED.hornBone);
        spike.position.set(s * (torsoR * 1.15), 0.95 + torsoH * 1.05, 0);
        spike.rotation.z = -s * 0.78;
        bodyPivot.add(spike);
      });

      if (isMage) {
        const robeMat = MAT_SHARED.robe;
        const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.44, 0.92, 14), robeMat);
        robe.position.y = 0.52;
        bodyPivot.add(robe);
      }

      // Округлая демоническая голова, подвижная челюсть с клыками и 4 изогнутых сегмента рогов
      const headY = 0.92 + torsoH * 1.25 + 0.16;
      const headPivot = new THREE.Group();
      headPivot.position.set(0, headY, 0.05);

      const cranium = new THREE.Mesh(getCachedGeo("crn_"+kind, ()=>new THREE.SphereGeometry(isBrute ? 0.22 : 0.17, 10, 8)), skinMat);
      cranium.scale.set(0.95, 1.08, 1.12);
      headPivot.add(cranium);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(isBrute ? 0.14 : 0.11, 10, 8), skinMat);
      snout.scale.set(1.0, 0.75, 1.25);
      snout.position.set(0, -0.04, 0.13);
      headPivot.add(snout);

      // Подвижная нижняя челюсть с белыми клыками
      const jawPivot = new THREE.Group();
      jawPivot.position.set(0, -0.08, 0.04);
      const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(isBrute ? 0.065 : 0.05, 0.11, 6, 8), skinMat);
      jaw.rotation.x = Math.PI * 0.5;
      jaw.position.set(0, 0, 0.09);
      jawPivot.add(jaw);
      [-0.055, 0.055].forEach(fx => {
        const fang = new THREE.Mesh(GEO.clawCone, MAT_SHARED.hornBone);
        fang.scale.setScalar(0.6);
        fang.position.set(fx, 0.045, 0.15);
        jawPivot.add(fang);
      });
      headPivot.add(jawPivot);

      const eMat = isMage ? MAT_SHARED.mageEye : MAT_SHARED.eyeGlow;
      [-0.075, 0.075].forEach(ex => {
        const eye = new THREE.Mesh(GEO.eyeSph, eMat);
        eye.position.set(ex, 0.03, 0.17);
        headPivot.add(eye);
      });

      [-1, 1].forEach(s => {
        const h1 = new THREE.Mesh(GEO.hornSeg1, MAT_SHARED.hornBone);
        h1.position.set(s * 0.13, 0.16, -0.02);
        h1.rotation.set(-0.30, 0, -s * 0.52);
        const h2 = new THREE.Mesh(GEO.hornSeg2, MAT_SHARED.hornBone);
        h2.position.set(s * 0.22, 0.31, -0.09);
        h2.rotation.set(0.32, 0, -s * 0.14);
        headPivot.add(h1, h2);
      });
      bodyPivot.add(headPivot);

      // Округлые руки с плечевым суставом, предплечьем и 3 когтями
      const armLPivot = new THREE.Group(); armLPivot.position.set(-(torsoR * 1.15), 0.90 + torsoH * 1.05, 0);
      const armRPivot = new THREE.Group(); armRPivot.position.set(torsoR * 1.15, 0.90 + torsoH * 1.05, 0);
      [armLPivot, armRPivot].forEach(ap => {
        const shoulder = new THREE.Mesh(GEO.jointSph, skinMat);
        shoulder.scale.setScalar(isBrute ? 1.35 : 0.95);
        ap.add(shoulder);

        const armCap = new THREE.Mesh(getCachedGeo("arm_"+kind, ()=>new THREE.CapsuleGeometry(isBrute ? 0.095 : 0.06, 0.52, 4, 8)), skinMat);
        armCap.position.y = -0.32;
        ap.add(armCap);

        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(GEO.clawCone, MAT_SHARED.clawMat);
          claw.position.set(c * 0.032, -0.64, 0.03);
          claw.rotation.x = Math.PI + 0.28;
          ap.add(claw);
        }
        if (isMage) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), MAT_SHARED.fireOuter);
          orb.position.y = -0.64;
          ap.add(orb);
        }
      });
      bodyPivot.add(armLPivot, armRPivot);

      // Округлые мускулистые ноги с копытами
      const legLPivot = new THREE.Group(); legLPivot.position.set(-torsoR * 0.52, 0.78, 0);
      const legRPivot = new THREE.Group(); legRPivot.position.set(torsoR * 0.52, 0.78, 0);
      [legLPivot, legRPivot].forEach(lp => {
        const legCap = new THREE.Mesh(getCachedGeo("leg_"+kind, ()=>new THREE.CapsuleGeometry(isBrute ? 0.115 : 0.072, 0.58, 4, 8)), skinMat);
        legCap.position.y = -0.36;
        lp.add(legCap);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(isBrute ? 0.09 : 0.06, isBrute ? 0.11 : 0.075, 0.12, 8), MAT_SHARED.clawMat);
        hoof.position.set(0, -0.72, 0.02);
        lp.add(hoof);
      });
      bodyPivot.add(legLPivot, legRPivot);

      // Гибкий хвост с острым наконечником
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.84, -torsoR * 0.78);
      const t1 = new THREE.Mesh(GEO.tailSeg, skinMat); t1.position.set(0, -0.07, -0.15); t1.rotation.x = -1.1;
      const t2 = new THREE.Mesh(GEO.tailSeg, skinMat); t2.position.set(0, -0.01, -0.41); t2.rotation.x = -1.65;
      const tip = new THREE.Mesh(GEO.tailTip, MAT_SHARED.hornBone); tip.position.set(0, 0.05, -0.62); tip.rotation.x = -Math.PI * 0.5;
      tailPivot.add(t1, t2, tip);
      bodyPivot.add(tailPivot);

      root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;}); return { root, bodyPivot, headPivot, jawPivot, armLPivot, armRPivot, legLPivot, legRPivot, tailPivot, scale };
    }
    function createBurrow(bx, bz) {
      const gy = window.getTerrainHeight ? window.getTerrainHeight(bx, bz) : 0;
      const bRoot = new THREE.Group();
      bRoot.position.set(bx, gy, bz);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.45, 10, 20), MAT_SHARED.burrowRim);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.14;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.35, 20), MAT_SHARED.burrowHole);
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.06;
      bRoot.add(rim, hole);

      if (window.LocationManager) window.LocationManager.registerObject(bRoot); else scene.add(bRoot);
      activeBurrows.push(bRoot);
      setTimeout(() => {
        if (window.scheduleFadeAndDispose) window.scheduleFadeAndDispose(bRoot, { duration: 4.5, blinkStart: 2.8 });
      }, 18000);
    }

    function damagePlayer(amount, pushDir, pushPower = 1.4) {
      if (!window.GAME_STATE || !window.GAME_UI_API) return;
      window.GAME_STATE.hp = Math.max(0, window.GAME_STATE.hp - amount);
      window.GAME_UI_API.updateHpBar();
      if (pushDir && player && player.root) {
        player.root.position.x += pushDir.x * pushPower;
        player.root.position.z += pushDir.z * pushPower;
      }
      if (window.GAME_STATE.hp <= 0) {
        if(window.triggerPlayerDeathScreen)window.triggerPlayerDeathScreen(player);
        window.GAME_STATE.hp = window.GAME_STATE.maxHp;
        window.GAME_UI_API.updateHpBar();
        if (player && player.root) player.root.position.set(0, (window.getTerrainHeight ? window.getTerrainHeight(0, 0) : 0) + 0.1, 0);
      }
    }

    let dActx=null;function playDemonSfx(tp,p){try{const mv=(window.getMasterVol ? window.getMasterVol(1.0) : 0.08);const dist=(player&&player.root&&p)?Math.hypot(player.root.position.x-p.x,player.root.position.z-p.z):0;const maxD=(tp==="fb"?11:16);if(!p||dist>maxD)return;const v=mv*Math.pow(1-dist/maxD,2.2)*(tp==="fb"?0.24:0.42);if(v<=0.01)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!dActx)dActx=(window.getSharedAudioCtx ? window.getSharedAudioCtx() : new AC());if(dActx.state==="suspended")dActx.resume();const t=dActx.currentTime,o=dActx.createOscillator(),g=dActx.createGain();if(tp==="jump"){o.type="triangle";o.frequency.setValueAtTime(175,t);o.frequency.exponentialRampToValueAtTime(410,t+0.09);o.frequency.exponentialRampToValueAtTime(220,t+0.15);g.gain.setValueAtTime(v*0.32,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.16);o.connect(g);g.connect(dActx.destination);o.start(t);o.stop(t+0.17);}else if(tp==="roar"){const lp=dActx.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(220,t);lp.frequency.exponentialRampToValueAtTime(115,t+0.92);lp.Q.value=4.5;o.type="sawtooth";o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(34,t+0.92);const sub=dActx.createOscillator();sub.type="triangle";sub.frequency.setValueAtTime(48,t);sub.frequency.exponentialRampToValueAtTime(24,t+0.92);const nBuf=dActx.createBuffer(1,Math.floor(dActx.sampleRate*0.9),dActx.sampleRate),nd=nBuf.getChannelData(0);for(let k=0;k<nd.length;k++)nd[k]=(Math.random()*2-1)*Math.sin((k/nd.length)*Math.PI);const ns=dActx.createBufferSource();ns.buffer=nBuf;const nf=dActx.createBiquadFilter();nf.type="bandpass";nf.frequency.value=145;nf.Q.value=3.0;const ng=dActx.createGain();ng.gain.setValueAtTime(v*0.42,t);ng.gain.exponentialRampToValueAtTime(0.001,t+0.9);g.gain.setValueAtTime(0.001,t);g.gain.linearRampToValueAtTime(v*0.85,t+0.07);g.gain.exponentialRampToValueAtTime(0.001,t+0.94);o.connect(lp);sub.connect(lp);lp.connect(g);ns.connect(nf);nf.connect(ng);ng.connect(dActx.destination);g.connect(dActx.destination);o.start(t);sub.start(t);ns.start(t);o.stop(t+0.95);sub.stop(t+0.95);ns.stop(t+0.91);}else if(tp==="cast"){o.type="triangle";o.frequency.setValueAtTime(145,t);o.frequency.exponentialRampToValueAtTime(680,t+0.34);o.frequency.exponentialRampToValueAtTime(195,t+0.55);g.gain.setValueAtTime(v*0.52,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.56);o.connect(g);g.connect(dActx.destination);o.start(t);o.stop(t+0.58);}else if(tp==="fb"){const dur=0.16,b=dActx.createBuffer(1,Math.floor(dActx.sampleRate*dur),dActx.sampleRate),dt=b.getChannelData(0);for(let k=0;k<dt.length;k++)dt[k]=(Math.random()*2-1)*Math.sin((k/dt.length)*Math.PI);const s=dActx.createBufferSource();s.buffer=b;const f=dActx.createBiquadFilter();f.type="bandpass";f.frequency.value=320;f.Q.value=1.7;g.gain.setValueAtTime(v*0.52,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(f);f.connect(g);g.connect(dActx.destination);s.start(t);}}catch(_){}}
    const fbRay = new THREE.Raycaster();
    function spawnFireball(startPos, targetPos) {
      const grp = new THREE.Group(); grp.position.copy(startPos);
      const core = new THREE.Mesh(GEO.fbCore, MAT_SHARED.fireCore);
      const halo = new THREE.Mesh(GEO.fbHalo, MAT_SHARED.fireOuter);
      grp.add(core, halo); scene.add(grp);
      // Летит прямо в точку, где игрок стоял при касте (без самонаведения — можно легко отойти в сторону!)
      const dir = targetPos.clone().sub(startPos).normalize();
      activeFireballs.push({ mesh: grp, halo, vel: dir.multiplyScalar(10.5), life: 6.0 });
    }

    let waveState = { active: false, currentWave: 1, savedWave: 1, breakTimer: 0 };

    function spawnSingleDemon(kind, sx, sz, flankAngle) {
      const rig = buildDemonRig(kind);
      const gy = window.getTerrainHeight ? window.getTerrainHeight(sx, sz) : 0;
      rig.root.position.set(sx, gy - 1.35, sz);

      const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.038), new THREE.MeshBasicMaterial({ color: 0x090a0f, side: THREE.DoubleSide }));
      const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.024), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
      hpFill.position.z = 0.005;
      const hpBar = new THREE.Group();
      hpBar.position.y = (kind === 'brute' ? 2.95 : (kind === 'mage' ? 2.55 : 2.05));
      const hpGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.072), new THREE.MeshBasicMaterial({ color: 0xff1e42, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); hpBar.add(hpGlow, hpBg, hpFill);
      rig.root.add(hpBar);

      if (window.LocationManager) window.LocationManager.registerObject(rig.root); else scene.add(rig.root);

      // Не сквозной коллайдер для каждого чёрта (обновляется каждый кадр по его позиции)
      const colRadius = kind === 'brute' ? 0.72 : (kind === 'mage' ? 0.48 : 0.42);
      const col = window.registerDynamicCollider ? window.registerDynamicCollider({ x: sx, z: sz, r: colRadius, topY: gy + 2.4 }) : null;

      const hpMult = 1 + Math.max(0, (waveState.currentWave || 1) - 1) * 0.08; const maxHp = Math.round((kind === 'brute' ? 360 : (kind === 'mage' ? 130 : 90)) * hpMult);
      const demon = {
        kind, rig, hpBar, hpFill, col, flankAngle,
        hp: maxHp, maxHp, alive: true,
        emergeDur: 1.85, emergeTimer: 1.85,
        vy: 0, onGround: true, walkPhase: Math.random() * 6.28,
        actionCooldown: 1.0 + Math.random() * 1.2,
        attackAnim: 0, chargeState: 'idle', chargeTimer: 0, chargeDir: new THREE.Vector3(), chargeHitDone: false
      };

      const dmgTarget = {
        alive: true, isNpc: true, mesh: rig.root, position: rig.root.position,
        onDamage(dmg) {
          if (!demon.alive) return;
          demon.hp -= dmg;
          const pct = Math.max(0, demon.hp / demon.maxHp);
          demon.hpFill.scale.x = Math.max(0.001, pct);
          demon.hpFill.position.x = -(0.64 * (1 - pct)) * 0.5;

          if (demon.hp <= 0) {
            demon.alive = false;
            dmgTarget.alive = false;
            demon.hpBar.visible = false;
            if (demon.col && window.removeDynamicCollider) { window.removeDynamicCollider(demon.col); demon.col = null; }
            const burstPos = demon.rig.root.position.clone(); if (window.spawnBloodSplatter) window.spawnBloodSplatter(burstPos.clone().add(new THREE.Vector3(0, kind === "brute" ? 1.35 : 0.95, 0)), kind === "brute" ? 22 : 15); spawnDemonBurstChunks(burstPos, kind); demon.rig.root.visible = false; if (demon.rig.root.parent) demon.rig.root.parent.remove(demon.rig.root);

            // С каждого чёрта выпадают деньги и аптечки!
            if (window.spawnWorldLoot) {
              const rx = demon.rig.root.position.x, rz = demon.rig.root.position.z;
              if (kind === 'brute') { const billAmt = 190 + Math.floor(Math.random() * 130); window.spawnWorldLoot(rx - 0.35, rz, { id: 'banknote', type: 'money', icon: '💵', name: 'Крупная купюра', amount: billAmt }); } else { const coinAmt = kind === 'mage' ? (14 + Math.floor(Math.random() * 14)) : (7 + Math.floor(Math.random() * 11)); window.spawnWorldLoot(rx - 0.35, rz, { id: 'gold_coin', type: 'money', icon: '🪙', name: 'Золотые монеты', amount: coinAmt }); }
              if ((kind === 'brute' && Math.random() < 0.25) || Math.random() < 0.14) {
                window.spawnWorldLoot(rx + 0.4, rz + 0.2, { id: 'medkit', type: 'heal', icon: '🩹', name: 'Аптечка', heal: 50, count: 1 });
              }
            }

            const dIdx = activeDemons.indexOf(demon); if (dIdx !== -1) activeDemons.splice(dIdx, 1); if (window.__DAMAGEABLE_TARGETS) { const ti = window.__DAMAGEABLE_TARGETS.indexOf(dmgTarget); if (ti !== -1) window.__DAMAGEABLE_TARGETS.splice(ti, 1); }
          }
        }
      };
      if (window.registerDamageable) window.registerDamageable(dmgTarget);
      activeDemons.push(demon);
    }

    function launchWaveNumber(wNum) { waveState.currentWave = wNum; waveState.savedWave = wNum; waveState.breakTimer = 0; const targetCount = Math.min(60, 6 + (wNum - 1) * 5); if (window.GAME_UI_API) window.GAME_UI_API.showToast('😈 Волна ' + wNum + ' (' + targetCount + ' чертей)! Черти выходят из нор!'); const burrowCount = Math.min(8, 2 + Math.floor((wNum - 1) * 0.75)); let spawned = 0; for (let b = 0; b < burrowCount && spawned < targetCount; b++) { const ang = (b / burrowCount) * Math.PI * 2 + wNum * 0.55; const dist = 66 + (b % 2) * 6; const bx = Math.cos(ang) * dist, bz = Math.sin(ang) * dist; if (activeBurrows.length >= 8) { const oldB = activeBurrows.shift(); if (oldB && oldB.parent) oldB.parent.remove(oldB); } createBurrow(bx, bz); const perBurrow = Math.ceil((targetCount - spawned) / (burrowCount - b)); for (let k = 0; k < perBurrow && spawned < targetCount; k++) { const r = Math.random(); const kind = (wNum >= 2 && r < Math.min(0.28, 0.10 + wNum * 0.018)) ? 'brute' : ((wNum >= 1 && r < 0.42) ? 'mage' : 'imp'); const offA = (k / Math.max(1, perBurrow)) * Math.PI * 2; spawnSingleDemon(kind, bx + Math.cos(offA) * 1.4, bz + Math.sin(offA) * 1.4, ang + (k % 2 === 0 ? 0.35 : -0.35)); spawned++; } } } window.setDemonFrenzyEnabled = function(enabled) { if (enabled) { if (waveState.active) return; waveState.active = true; if (window.spawnVikingSwordTent) window.spawnVikingSwordTent(); const startW = Math.max(1, waveState.savedWave || 1); launchWaveNumber(startW); } else { waveState.active = false; waveState.breakTimer = 0; const stoppedAt = Math.max(1, waveState.currentWave || waveState.savedWave || 1); waveState.savedWave = stoppedAt; for(let k=activeFireballs.length-1;k>=0;k--){scene.remove(activeFireballs[k].mesh);activeFireballs.splice(k,1);} for(let k=activeDemons.length-1;k>=0;k--){const dm=activeDemons[k];if(dm.col&&window.removeDynamicCollider)window.removeDynamicCollider(dm.col);if(dm.rig&&dm.rig.root&&dm.rig.root.parent)dm.rig.root.parent.remove(dm.rig.root);} activeDemons.length=0; if (window.GAME_UI_API) window.GAME_UI_API.showToast('🐭 Притормози мышей! Остановлено на волне ' + stoppedAt + '.'); } }; window.getDemonWaveInfo = function() { return { active: waveState.active, wave: waveState.savedWave || waveState.currentWave || 1 }; }; window.spawnDemonWave = function() { window.setDemonFrenzyEnabled(true); };
    window.setDemonFrenzyEnabled = function(enabled) { if (enabled) { if (waveState.active) return; waveState.active = true; if (window.spawnVikingSwordTent) window.spawnVikingSwordTent(); launchWaveNumber(Math.max(1, waveState.savedWave || 1)); } else { waveState.active = false; waveState.breakTimer = 0; waveState.savedWave = Math.max(1, waveState.currentWave || waveState.savedWave || 1); for(let k=activeFireballs.length-1;k>=0;k--){scene.remove(activeFireballs[k].mesh);activeFireballs.splice(k,1);} for(let k=activeDemons.length-1;k>=0;k--){const dm=activeDemons[k];if(dm.col&&window.removeDynamicCollider)window.removeDynamicCollider(dm.col);if(dm.rig&&dm.rig.root&&dm.rig.root.parent)dm.rig.root.parent.remove(dm.rig.root);} activeDemons.length=0; if (window.GAME_UI_API) window.GAME_UI_API.showToast("🐭 Притормози мышей! Остановлено на волне " + waveState.savedWave + "."); } }; window.getDemonWaveInfo = function() { return { active: waveState.active, wave: waveState.savedWave || waveState.currentWave || 1 }; }; window.spawnDemonWave = function() { window.setDemonFrenzyEnabled(true); }; return function updateDemons(dt, elapsed) {
      if (!player || !player.root) return;
      for (let i = activeChunks.length - 1; i >= 0; i--) {
        const c = activeChunks[i]; c.age += dt;
        if (c.age >= 4.5 || !c.grp.parent) { activeChunks.splice(i, 1); continue; }
        for (let j = 0; j < c.list.length; j++) {
          const p = c.list[j]; p.vy -= 17.5 * dt;
          p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += p.rx * dt;
          const gy = (window.getTerrainHeight ? window.getTerrainHeight(p.mesh.position.x, p.mesh.position.z) : 0) + 0.08;
          if (p.mesh.position.y < gy) { p.mesh.position.y = gy; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.6; p.vz *= 0.6; }
        }
      }
      const pPos = player.root.position;

      if (waveState.active) { const aliveCnt = activeDemons.length; if (aliveCnt === 0 && waveState.breakTimer === 0) { waveState.savedWave = waveState.currentWave + 1; waveState.breakTimer = 12.0; if (window.GAME_UI_API) window.GAME_UI_API.showToast('✨ Волна ' + waveState.currentWave + ' зачищена! Через 12 сек начнётся волна ' + waveState.savedWave + '...'); } else if (waveState.breakTimer > 0) { waveState.breakTimer -= dt; if (waveState.breakTimer <= 0 && waveState.active) { waveState.breakTimer = 0; launchWaveNumber(waveState.savedWave); } } }

      for (let i = activeFireballs.length - 1; i >= 0; i--) {
        const fb = activeFireballs[i]; fb.life -= dt;
        const step = fb.vel.clone().multiplyScalar(dt), stepLen = step.length();
        let hitBuilding = false;
        if (stepLen > 0.001 && Array.isArray(window.__DAMAGEABLE_TARGETS)) { const list = window.__DAMAGEABLE_TARGETS; for (let ti = 0; ti < list.length; ti++) { const t = list[ti]; if (!t || !t.alive || t.isNpc || !t.position) continue; if (fb.mesh.position.distanceToSquared(t.position) <= 5.2 && typeof t.onDamage === "function") { hitBuilding = true; t.onDamage(220, fb.mesh.position, "grenade"); break; } } } fb.mesh.position.add(step); fb.st = (fb.st || 0) - dt; if (fb.st <= 0) { fb.st = 0.28; playDemonSfx('fb', fb.mesh.position); }
        fb.halo.scale.setScalar(0.95 + Math.sin(elapsed * 22 + i) * 0.18);
        const gy = window.getTerrainHeight ? window.getTerrainHeight(fb.mesh.position.x, fb.mesh.position.z) : 0;
        const hitPlayer = fb.mesh.position.distanceTo(pPos.clone().add(new THREE.Vector3(0, 1.1, 0))) < 0.82;
        if (hitPlayer) {
          damagePlayer(32, fb.vel.clone().normalize(), 1.6);
          if (window.GAME_UI_API) window.GAME_UI_API.showToast('🔥 Попадание фаерболом! (-32 HP)');
        }
        if (hitPlayer || hitBuilding || fb.life <= 0 || fb.mesh.position.y <= gy + 0.1) { scene.remove(fb.mesh); activeFireballs.splice(i, 1); }
      }

      for (let i = activeDemons.length - 1; i >= 0; i--) {
        const d = activeDemons[i];
        if (!d.rig.root.parent) { activeDemons.splice(i, 1); continue; }
        if (!d.alive) { const gyD = window.getTerrainHeight ? window.getTerrainHeight(d.rig.root.position.x, d.rig.root.position.z) : 0; if (!d.onGround || d.rig.root.position.y > gyD + 0.01) { d.vy -= 19.5 * dt; d.rig.root.position.y += d.vy * dt; d.rig.root.position.x += (d.chargeDir ? d.chargeDir.x * 3.5 : 0) * dt; d.rig.root.position.z += (d.chargeDir ? d.chargeDir.z * 3.5 : 0) * dt; if (d.rig.root.position.y <= gyD) { d.rig.root.position.y = gyD; d.vy = 0; d.onGround = true; } } d.deathTime = Math.min(0.58, (d.deathTime || 0) + dt); const k = 1 - Math.pow(1 - d.deathTime / 0.58, 2.5); d.rig.bodyPivot.rotation.x = -k * (Math.PI * 0.48); d.rig.bodyPivot.rotation.z = k * d.deathSide * 0.22; d.rig.bodyPivot.position.y = k * 0.24; d.rig.armLPivot.rotation.x = -k * 0.9; d.rig.armRPivot.rotation.x = -k * 1.1; d.rig.jawPivot.rotation.x = k * 0.55; continue; }

        const pos = d.rig.root.position;
        if (d.col) { d.col.x = pos.x; d.col.z = pos.z; }
        d.hpBar.lookAt(pPos.x, pos.y + 2.5, pPos.z);
        const gy = window.getTerrainHeight ? window.getTerrainHeight(pos.x, pos.z) : 0;

        if (d.emergeTimer > 0) {
          d.emergeTimer = Math.max(0, d.emergeTimer - dt);
          const prog = 1.0 - (d.emergeTimer / d.emergeDur);
          pos.y = gy - (1.0 - prog) * 1.35;
          d.rig.bodyPivot.rotation.x = (1.0 - prog) * 0.45;
          d.walkPhase += dt * 10;
          d.rig.armLPivot.rotation.x = -0.8 + Math.sin(d.walkPhase) * 0.45;
          d.rig.armRPivot.rotation.x = -0.8 - Math.sin(d.walkPhase) * 0.45;
          continue;
        }

        let sepX = 0, sepZ = 0;
        for (let j = 0; j < activeDemons.length; j++) {
          if (i === j || !activeDemons[j].alive) continue;
          const other = activeDemons[j].rig.root.position;
          const dx = pos.x - other.x, dz = pos.z - other.z, dd = Math.hypot(dx, dz);
          if (dd > 0.01 && dd < 2.6) { const push = (2.6 - dd) / 2.6; sepX += (dx / dd) * push * 3.8; sepZ += (dz / dd) * push * 3.8; }
        }

        const rawDist = Math.hypot(pPos.x - pos.x, pPos.z - pos.z) || 0.001; if (rawDist > 100.0) continue;
        const flankRadius = rawDist > 6.5 ? Math.min(5.5, rawDist * 0.35) : 0;
        const goalX = pPos.x + Math.cos(d.flankAngle) * flankRadius, goalZ = pPos.z + Math.sin(d.flankAngle) * flankRadius;
        const toGoalX = goalX - pos.x, toGoalZ = goalZ - pos.z, goalDist = Math.hypot(toGoalX, toGoalZ) || 0.001;
        const moveDirX = toGoalX / goalDist, moveDirZ = toGoalZ / goalDist;
        const directDir = new THREE.Vector3((pPos.x - pos.x) / rawDist, 0, (pPos.z - pos.z) / rawDist);
        d.actionCooldown = Math.max(0, d.actionCooldown - dt);
        d.rig.tailPivot.rotation.y = Math.sin(elapsed * 6.5 + i) * 0.38;
        if (!d.onGround) { d.vy -= 17.5 * dt; pos.y += d.vy * dt; if (pos.y <= gy) { pos.y = gy; d.vy = 0; d.onGround = true; } } else pos.y = gy;
        if (d.kind === 'imp') {
          d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
          if (!d.onGround) {
            pos.x += d.chargeDir.x * 10.2 * dt; pos.z += d.chargeDir.z * 10.2 * dt;
            d.rig.bodyPivot.rotation.x = 0.58; d.rig.jawPivot.rotation.x = 0.55;
            d.rig.armLPivot.rotation.x = -2.1; d.rig.armRPivot.rotation.x = -2.1;
            d.rig.legLPivot.rotation.x = 0.65; d.rig.legRPivot.rotation.x = 0.65;
          } else {
            d.rig.bodyPivot.rotation.x *= 0.82;
            if (rawDist > 1.85) {
              window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 3.1, sepX, sepZ, dt);
              if (rawDist > 4.5 && rawDist < 10.5 && d.actionCooldown <= 0) {
                d.vy = 6.2; d.onGround = false; playDemonSfx('jump', pos); d.actionCooldown = 2.6; d.chargeDir.copy(directDir);
              }
            } else if (d.actionCooldown <= 0) { d.attackAnim = 0.48; d.actionCooldown = 1.15; damagePlayer(14, directDir, 0.9); }

            d.walkPhase += dt * 8.5;
            d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.55; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.55;
            if (d.attackAnim > 0) {
              d.attackAnim = Math.max(0, d.attackAnim - dt);
              const p = 1.0 - (d.attackAnim / 0.48), slash = Math.sin(p * Math.PI);
              d.rig.bodyPivot.rotation.x = slash * 0.35; d.rig.jawPivot.rotation.x = slash * 0.78;
              d.rig.armLPivot.rotation.x = -2.2 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
              d.rig.armRPivot.rotation.x = -2.2 * Math.sin(Math.max(0, (p - 0.25) * 1.35) * Math.PI);
            } else {
              d.rig.jawPivot.rotation.x = 0.08;
              d.rig.armLPivot.rotation.x = -0.25 + Math.cos(d.walkPhase) * 0.32; d.rig.armRPivot.rotation.x = -0.25 - Math.cos(d.walkPhase) * 0.32;
            }
          }
        } else if (d.kind === 'mage') {
          d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
          if (rawDist > 18.0) { window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 2.8, sepX, sepZ, dt); }
          else if (rawDist < 11.5) { pos.x += (-directDir.x * 2.4 + sepX) * dt; pos.z += (-directDir.z * 2.4 + sepZ) * dt; }
          else { pos.x += sepX * dt; pos.z += sepZ * dt; }
          d.walkPhase += dt * 6.5;
          d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.35; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.35;

          if (rawDist < 100.0 && d.actionCooldown <= 0) {
            d.attackAnim = 0.65; d.actionCooldown = 3.1; playDemonSfx('cast', pos);
            spawnFireball(pos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(directDir, 0.75), pPos.clone().add(new THREE.Vector3(0, 1.15, 0)));
          }
          if (d.attackAnim > 0) {
            d.attackAnim = Math.max(0, d.attackAnim - dt);
            const lift = Math.sin((d.attackAnim / 0.65) * Math.PI) * 2.3;
            d.rig.armLPivot.rotation.x = -lift; d.rig.armRPivot.rotation.x = -lift;
          } else {
            d.rig.armLPivot.rotation.x = -0.35 + Math.sin(elapsed * 3) * 0.15; d.rig.armRPivot.rotation.x = -0.35 - Math.sin(elapsed * 3) * 0.15;
          }
        } else if (d.kind === 'brute') {
          if (d.chargeState === 'idle') {
            d.rig.root.rotation.y = Math.atan2(directDir.x, directDir.z);
            d.rig.bodyPivot.rotation.x *= 0.85; d.rig.bodyPivot.position.y *= 0.85;
            if (rawDist > 14.0) {
              window.steerMobWithAvoidanceAndBreak(d, pos, goalX, goalZ, 2.5, sepX, sepZ, dt);
              d.walkPhase += dt * 5.8;
              d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.42; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.42;
            } else if (d.actionCooldown <= 0) { d.chargeState = 'windup'; d.chargeTimer = 0.85; playDemonSfx('roar', pos); d.chargeDir.copy(directDir); }
          } else if (d.chargeState === 'windup') {
            d.chargeTimer -= dt; d.rig.bodyPivot.rotation.x = 0.30;
            d.rig.armLPivot.rotation.x = -1.2; d.rig.armRPivot.rotation.x = -1.2;
            if (d.chargeTimer <= 0) { d.chargeState = 'charging'; d.chargeTimer = 1.15; d.chargeHitDone = false; }
          } else if (d.chargeState === 'charging') {
            d.chargeTimer -= dt; pos.x += d.chargeDir.x * 13.5 * dt; pos.z += d.chargeDir.z * 13.5 * dt;
            if (Array.isArray(window.__DAMAGEABLE_TARGETS)) {
              const list = window.__DAMAGEABLE_TARGETS.slice();
              for (let w = 0; w < list.length; w++) {
                const t = list[w];
                if (!t || !t.alive || !t.position || t.isNpc || t.mesh === d.rig.root) continue;
                if (pos.distanceTo(t.position) <= 4.4 && typeof t.onDamage === 'function') {
                  t.onDamage(240, pos, 'grenade');
                }
              }
            }
            d.rig.bodyPivot.rotation.x = 0.46; d.walkPhase += dt * 20;
            d.rig.legLPivot.rotation.x = Math.sin(d.walkPhase) * 0.85; d.rig.legRPivot.rotation.x = -Math.sin(d.walkPhase) * 0.85;
            if (!d.chargeHitDone && rawDist < 2.05) {
              d.chargeHitDone = true; damagePlayer(42, d.chargeDir, 3.2);
              if (window.GAME_UI_API) window.GAME_UI_API.showToast('💥 Толстый чёрт сбил вас с ног! (-42 HP)');
            }
            if (d.chargeTimer <= 0) { d.chargeState = 'fallen'; d.chargeTimer = 3.0; }
          } else if (d.chargeState === 'fallen') {
            d.chargeTimer -= dt;
            const standT = d.chargeTimer < 0.8 ? (1.0 - d.chargeTimer / 0.8) : 0.0;
            d.rig.bodyPivot.rotation.x = (1.0 - standT) * (Math.PI * 0.47); d.rig.bodyPivot.position.y = (1.0 - standT) * 0.36;
            if (d.chargeTimer <= 0) { d.chargeState = 'idle'; d.actionCooldown = 1.6; }
          }
        }
      }
    };
  };
})();








