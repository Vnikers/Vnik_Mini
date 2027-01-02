// =============================================================================
// [LAYER 00: ATHLETIC ANATOMICAL PLAYER MODEL — ZAYA FIN]
// =============================================================================
(function() {
  function makeMicroTex(baseHex, grainAmt) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
      const v = Math.floor((Math.sin(x * 1.9 + y * 2.7) * 0.5 + 0.5) * grainAmt);
      ctx.fillStyle = `rgba(255,255,255,${v / 255})`;
      ctx.fillRect(x, y, 1, 1);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return t;
  }

  function makeHawaiianShirtTex(includeWhiteTank, baseHex = '#3b171d') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');

    // Тёмный бордово-коричневый фон рубашки
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Богатый зелёный тропический узор (листья пальм, монстеры и папоротника)
    const greens = ['#1b5e20', '#2e7d32', '#388e3c', '#4caf50', '#1e4620'];
    for (let i = 0; i < 115; i++) {
      const lx = (i * 67 + 23) % 512, ly = (i * 103 + 19) % 512;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate((i * 0.85) % 6.28);
      const sc = 0.72 + (i % 4) * 0.24; ctx.scale(sc, sc);
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 9.5, 0, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#81c784'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke();
      ctx.restore();
    }

    // Белая майка строго по центру груди спереди (u = 0 / 1 -> cx = 0 и cx = 512 в LatheGeometry)
    if (includeWhiteTank) {
      const tankHalf = 46;
      for (const cx of [0, 512]) {
        const grad = ctx.createLinearGradient(cx - tankHalf, 0, cx + tankHalf, 0);
        grad.addColorStop(0.0, '#cbd5e1');
        grad.addColorStop(0.3, '#f1f5f9');
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(0.7, '#f1f5f9');
        grad.addColorStop(1.0, '#cbd5e1');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - tankHalf, 0, tankHalf * 2, 512); ctx.save(); ctx.filter = "blur(2.2px)"; for(let ty=0;ty<512;ty+=16){for(let tx=cx-tankHalf;tx<cx+tankHalf;tx+=16){if(((Math.floor((tx+512)/16)+Math.floor(ty/16))%2)===0){ctx.fillStyle="rgba(148,163,184,0.28)";ctx.fillRect(tx,ty,16,16);}}} ctx.strokeStyle="rgba(203,213,225,0.38)"; ctx.lineWidth=1.5; for(let gy=0;gy<512;gy+=16){ctx.beginPath();ctx.moveTo(cx-tankHalf,gy);ctx.lineTo(cx+tankHalf,gy);ctx.stroke();} for(let gx=cx-tankHalf;gx<=cx+tankHalf;gx+=16){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,512);ctx.stroke();} ctx.restore();

        // Тёмно-бордовая планка расстёгнутой рубашки и пуговицы по краям белой майки
        for (const side of [-1, 1]) {
          const edgeX = cx + side * tankHalf;
          ctx.fillStyle = '#290e13';
          ctx.fillRect(edgeX - 4, 0, 8, 512);
          ctx.fillStyle = '#e2e8f0';
          for (let b = 90; b < 480; b += 62) {
            ctx.beginPath(); ctx.arc(edgeX, b, 3.0, 0, 6.28); ctx.fill();
          }
        }
      }
    }

    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  function makeRoundedLimb(rTop, rBot, len, mat, radialSegs = 16) {
    const grp = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs), mat);
    cyl.position.y = -len * 0.5; cyl.castShadow = true;
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(rTop, radialSegs, 10), mat);
    const capBot = new THREE.Mesh(new THREE.SphereGeometry(rBot, radialSegs, 10), mat);
    capBot.position.y = -len;
    grp.add(cyl, capTop, capBot);
    return grp;
  }

  window.createDetailedPlayer = function(scene) {
    const root = new THREE.Group();

    const skinMat    = new THREE.MeshStandardMaterial({ color: 0xefc09b, roughness: 0.52, metalness: 0.02 });
    const lipMat     = new THREE.MeshStandardMaterial({ color: 0xc98270, roughness: 0.62 });
    const hairMat    = new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.80, map: makeMicroTex('#2c1d13', 30) });
    const torsoShirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, map: makeHawaiianShirtTex(true) });
    const jacketMat     = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, map: makeHawaiianShirtTex(false) });
    const trimMat    = new THREE.MeshStandardMaterial({ color: 0x115870, roughness: 0.72, map: makeHawaiianShirtTex(false) });
    const shirtMat   = new THREE.MeshStandardMaterial({ color: 0x6b1d2f, roughness: 0.74, map: makeMicroTex('#6b1d2f', 16) });
    function makeDenimTex() { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const ctx = cv.getContext('2d'); ctx.fillStyle = '#2d4363'; ctx.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 2) { for (let x = 0; x < 256; x += 2) { const n = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1); const v = Math.abs(n); ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(10,16,28,0.05)'; ctx.fillRect(x, y, 2, 2); } } const dnG = ctx.createLinearGradient(0, 0, 0, 256); dnG.addColorStop(0.0, "rgba(0,0,0,0.04)"); dnG.addColorStop(0.5, "rgba(0,0,0,0.08)"); dnG.addColorStop(1.0, "rgba(0,0,0,0.22)"); ctx.fillStyle = dnG; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = 'rgba(195, 218, 248, 0.055)'; ctx.lineWidth = 1; for (let i = -256; i < 512; i += 5) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 256, 256); ctx.stroke(); } const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2); tex.anisotropy = 4; return tex; } const denimMap = makeDenimTex(); const pantsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.01, emissive: 0x0b1320, emissiveIntensity: 0.24, map: denimMap, bumpMap: denimMap, bumpScale: 0.004 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3d2516, roughness: 0.48, metalness: 0.14 });
    const metalMat   = new THREE.MeshStandardMaterial({ color: 0xb0bac5, roughness: 0.26, metalness: 0.86 });
    const bootMat    = new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.58 });
    const soleMat    = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.88 });
    const gloveMat   = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.70 });

    const pelvisPivot = new THREE.Group(); pelvisPivot.position.set(0, 0.87, 0); root.add(pelvisPivot); const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.184, 24, 16), pantsMat); pelvis.scale.set(1.06, 0.56, 0.72); pelvis.position.set(0, -0.005, 0); pelvis.castShadow = true; pelvisPivot.add(pelvis);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.202, 0.055, 22), leatherMat);
    belt.scale.set(1.08, 1.0, 0.73); belt.position.set(0, 0.04, 0); pelvisPivot.add(belt);

    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 14), metalMat);
    buckle.rotation.x = Math.PI / 2; buckle.position.set(0, 0.04, 0.148); pelvisPivot.add(buckle);


    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.88, 0); root.add(torsoPivot);

    // Более строгий, структурированный покрой рубашки (навыпуск, плотно перекрывает пояс брюк без зазоров)
    const torsoProfile = [
      new THREE.Vector2(0.001, 0.00),
      new THREE.Vector2(0.196, 0.01),
      new THREE.Vector2(0.194, 0.16),
      new THREE.Vector2(0.202, 0.32),
      new THREE.Vector2(0.214, 0.48),
      new THREE.Vector2(0.186, 0.55),
      new THREE.Vector2(0.084, 0.585),
      new THREE.Vector2(0.001, 0.59)
    ];
    const smoothTorsoGeo = new THREE.LatheGeometry(torsoProfile, 36);
    smoothTorsoGeo.computeVertexNormals();
    const smoothTorso = new THREE.Mesh(smoothTorsoGeo, torsoShirtMat);
    smoothTorso.scale.set(1.05, 1.0, 0.68);
    smoothTorso.castShadow = true;
    torsoPivot.add(smoothTorso);

    // Отложной гавайский воротник (левый и правый лацканы + стойка сзади)
    const collarBack = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.022, 10, 22, Math.PI * 1.35), jacketMat);
    collarBack.rotation.x = Math.PI / 2 + 0.18;
    collarBack.rotation.z = -Math.PI * 0.18;
    collarBack.position.set(0, 0.57, -0.004);
    torsoPivot.add(collarBack);const backCollar=new THREE.Mesh(new THREE.CylinderGeometry(0.078,0.095,0.026,28,1,true,Math.PI*0.55,Math.PI*0.90),new THREE.MeshStandardMaterial({map:jacketMat.map,color:0xffffff,roughness:0.75,side:THREE.DoubleSide}));backCollar.position.set(0,0.560,-0.032);backCollar.rotation.x=0.24;torsoPivot.add(backCollar);

    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.016), jacketMat);
      lapel.position.set(s * 0.078, 0.538, 0.098);
      lapel.rotation.set(-0.22, s * 0.25, s * -0.28);
      torsoPivot.add(lapel);
    }

    // Аккуратный нагрудный карманчик на левой стороне рубашки
    const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.016), jacketMat);
    chestPocket.position.set(0.152, 0.392, 0.096);
    chestPocket.rotation.y = 0.28;
    const pocketFlapMat = new THREE.MeshStandardMaterial({ color: 0x290e13, roughness: 0.75 });
    const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.019), pocketFlapMat);
    pocketFlap.position.set(0.153, 0.418, 0.097);
    pocketFlap.rotation.y = 0.28;
        torsoPivot.add(chestPocket, pocketFlap);
    const OUTFIT_STYLES = {
      outfit_maroon: { base: '#3b171d', sleeve: '#6b1d2f', flap: 0x290e13 },
      outfit_blue:   { base: '#1b6ca8', sleeve: '#2b8cbe', flap: 0x10456e }
    };
    window.__PLAYER_OUTFIT = { currentId: 'outfit_maroon', torsoShirtMat, jacketMat, shirtMat, pocketFlapMat, makeHawaiianShirtTex, makeMicroTex };
    window.setPlayerOutfit = function(outfitId) {
      const m = window.__PLAYER_OUTFIT;
      const st = OUTFIT_STYLES[outfitId] || OUTFIT_STYLES.outfit_maroon;
      if (!m) return;
      m.torsoShirtMat.map = m.makeHawaiianShirtTex(true, st.base);
      m.jacketMat.map = m.makeHawaiianShirtTex(false, st.base);
      m.shirtMat.color.set(st.sleeve);
      m.shirtMat.map = m.makeMicroTex(st.sleeve, 16);
      m.pocketFlapMat.color.setHex(st.flap);
      m.torsoShirtMat.needsUpdate = true;
      m.jacketMat.needsUpdate = true;
      m.shirtMat.needsUpdate = true;
      m.currentId = outfitId;
    };
    const backpackMesh = new THREE.Group();
    backpackMesh.position.set(0, 0.28, -0.19);
    const bpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.36, 16), new THREE.MeshStandardMaterial({ color: 0x384d3a, roughness: 0.82 }));
    bpBody.scale.set(1.12, 1.0, 0.60); bpBody.castShadow = true;
    const bpCap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 10), leatherMat);
    bpCap.scale.set(1.14, 0.40, 0.62); bpCap.position.set(0, 0.17, 0);
    backpackMesh.add(bpBody, bpCap);
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 8, 18, Math.PI), leatherMat);
      strap.rotation.y = Math.PI / 2; strap.position.set(s * 0.135, 0.06, 0.13);
      backpackMesh.add(strap);
    }
    backpackMesh.visible = false;
    torsoPivot.add(backpackMesh);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.562, 0.012); headPivot.rotation.x = -0.04; torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.11, 14), skinMat);
    neck.position.set(0, 0.032, 0); headPivot.add(neck);

    function makeFaceStubbleTex() { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const ctx = cv.getContext('2d'); ctx.fillStyle = '#efc09b'; ctx.fillRect(0, 0, 256, 256); const jawGrad = ctx.createLinearGradient(0, 132, 0, 232); jawGrad.addColorStop(0.0, 'rgba(62, 42, 28, 0.0)'); jawGrad.addColorStop(0.45, 'rgba(0,0,0,0)'); jawGrad.addColorStop(0.92, 'rgba(0,0,0,0)'); jawGrad.addColorStop(1.0, 'rgba(58, 38, 25, 0.05)'); ctx.fillStyle = jawGrad; ctx.fillRect(72, 132, 112, 100); ctx.fillStyle = 'rgba(32, 19, 11, 0.42)'; for (let i = 0; i < 0; i++) { const a = ((i * 73) % 100) / 100; const px = 104 + ((i * 47) % 48); const py = 176 + ((i * 61) % 46); if (py < 176 && Math.abs(px - 128) < 14 && py > 160) continue; ctx.fillRect(px, py, 1.3, 1.3); } const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; return tex; } const faceSkinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0.02, map: makeFaceStubbleTex() }); const hPts=new Array(new THREE.Vector2(0.001,-0.155),new THREE.Vector2(0.042,-0.148),new THREE.Vector2(0.078,-0.122),new THREE.Vector2(0.104,-0.078),new THREE.Vector2(0.124,-0.025),new THREE.Vector2(0.132,0.020),new THREE.Vector2(0.136,0.068),new THREE.Vector2(0.124,0.118),new THREE.Vector2(0.088,0.148),new THREE.Vector2(0.001,0.158));const hGeo=new THREE.LatheGeometry(hPts,32);hGeo.computeVertexNormals();const skull=new THREE.Mesh(hGeo,faceSkinMat);skull.scale.set(0.88,1.08,0.95);skull.position.set(0,0.215,0.004);skull.rotation.y=-Math.PI*0.5; headPivot.add(skull); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.046, 10), faceSkinMat); nose.rotation.x = 0.30; nose.position.set(0, 0.200, 0.132); const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.018), faceSkinMat); bridge.rotation.x = -0.22; bridge.position.set(0, 0.222, 0.125); headPivot.add(bridge); headPivot.add(nose); const lips = new THREE.Group(); lips.position.set(0, 0.142, 0.104); const uLip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.0045, 0.010), lipMat); uLip.position.y = 0.0022; const lLip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.0055, 0.011), new THREE.MeshStandardMaterial({ color: 0xd48e7b, roughness: 0.55 })); lLip.position.y = -0.0022; lLip.scale.x = 0.88; lips.add(uLip, lLip); const mustL = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.020, 5, 10), hairMat); mustL.position.set(-0.013, 0.009, 0.005); mustL.rotation.set(0, 0.28, 1.28); const mustR = mustL.clone(); mustR.position.x = 0.013; mustR.rotation.set(0, -0.28, -1.28); const soul = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.017, 8), hairMat); soul.rotation.x = Math.PI; soul.position.set(0, -0.011, 0.003); const goatee = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), hairMat); goatee.scale.set(1.08, 1.12, 0.88); goatee.position.set(0, -0.032, -0.016); lips.add(mustL, mustR, soul, goatee); headPivot.add(lips); const upperLids = new Array(), eyeTrackers = new Array(); for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), skinMat); ear.scale.set(0.42, 1.20, 0.80); ear.position.set(s * 0.116, 0.215, -0.012); headPivot.add(ear); const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, emissive: 0x334155, emissiveIntensity: 0.22 })); eyeSocket.scale.set(1.15, 0.62, 0.45); eyeSocket.position.set(s * 0.044, 0.222, 0.118); const iris = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 10), new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.2 })); iris.scale.set(1.0, 1.0, 0.45); iris.position.set(s * 0.044, 0.222, 0.125); const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), new THREE.MeshBasicMaterial({ color: 0x090a0f })); pupil.position.set(s * 0.044, 0.222, 0.129); const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(s * 0.046, 0.224, 0.131); headPivot.add(pupil, glint); eyeTrackers.push({ iris, pupil, glint, bx: s * 0.044, by: 0.222 }); const upperLid = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 10, 1, false, 0, Math.PI), faceSkinMat); upperLid.rotation.z = Math.PI / 2; upperLid.rotation.y = Math.PI / 2; upperLid.position.set(s * 0.044, 0.231, 0.120); upperLid.scale.y = 0.05; const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0045, 0.046, 8), hairMat); brow.rotation.z = Math.PI / 2 + s * -0.04; brow.position.set(s * 0.044, 0.242, 0.123); const sb = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.044, 0.018), hairMat); sb.position.set(s * 0.114, 0.232, 0.006); headPivot.add(sb); upperLids.push(upperLid); headPivot.add(eyeSocket, iris, upperLid, brow); } const hairGroup = new THREE.Group(); const hairHighlightMat = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.72, map: makeMicroTex('#3f2a1d', 24) }); const strandPts = [new THREE.Vector2(0.0075, 0.0), new THREE.Vector2(0.0068, 0.028), new THREE.Vector2(0.0046, 0.056), new THREE.Vector2(0.0018, 0.078), new THREE.Vector2(0.0001, 0.088)]; const strandGeo = new THREE.LatheGeometry(strandPts, 7); const capBase = new THREE.Mesh(new THREE.SphereGeometry(0.144, 24, 18), hairMat); capBase.scale.set(0.83, 0.82, 0.88); capBase.position.set(0, 0.296, -0.024); hairGroup.add(capBase); const backFade = new THREE.Mesh(new THREE.SphereGeometry(0.141, 20, 14), hairMat); backFade.scale.set(0.81, 0.94, 0.85); backFade.position.set(0, 0.244, -0.038); hairGroup.add(backFade); for (let i = 0; i < 65; i++) { const u = (i * 0.6180339) % 1, v = ((i * 73) % 100) / 100, ang = (u - 0.5) * 5.4, rad = 0.116 + v * 0.010, yBase = 0.278 + v * 0.042; const st = new THREE.Mesh(strandGeo, i % 3 === 0 ? hairHighlightMat : hairMat); st.position.set(Math.sin(ang) * rad * 0.82, yBase + 0.008, Math.cos(ang) * rad * 0.88 - 0.018); st.rotation.set(-0.22 + Math.cos(ang) * 0.24, ang * 0.4, -Math.sin(ang) * 0.26); st.scale.set(1.12, 0.55 + v * 0.28, 1.12); hairGroup.add(st); } for (let c = 0; c < 95; c++) { const fx = (((c * 37) % 100) / 100 - 0.5) * 0.175, fz = (((c * 53) % 100) / 100) * 0.175 - 0.068, crownR = Math.hypot(fx / 0.102, (fz - 0.005) / 0.115); if (crownR > 1.05) continue; const frontness = Math.max(0, (fz + 0.068) / 0.175); const st = new THREE.Mesh(strandGeo, c % 2 === 0 ? hairHighlightMat : hairMat); st.position.set(fx, 0.334 + (1 - crownR * 0.42) * 0.026, fz); st.rotation.set(-0.18 - frontness * 0.24 + ((c % 5) - 2) * 0.04, fx * 1.6, -fx * 1.8 + ((c % 3) - 1) * 0.06); st.scale.set(1.15, 0.62 + frontness * 0.34, 1.15); hairGroup.add(st); } for (let c = 0; c < 75; c++) { const fx = (((c * 37) % 100) / 100 - 0.5) * 0.165; const fz = (((c * 53) % 100) / 100) * 0.155 - 0.055; const crownR = Math.hypot(fx / 0.095, (fz - 0.01) / 0.11); if (crownR > 1.05) continue; const frontness = Math.max(0, (fz + 0.055) / 0.155); const st = new THREE.Mesh(strandGeo, c % 2 === 0 ? hairHighlightMat : hairMat); st.position.set(fx + 0.008, 0.326 + (1 - crownR * 0.45) * 0.028, fz); st.rotation.set(-0.55 - frontness * 0.38, fx * 1.4 + 0.18, -fx * 1.5 - 0.12); st.scale.set(1.15, 0.95 + frontness * 0.55, 1.15); hairGroup.add(st); } headPivot.add(hairGroup);

    function buildRoundedArm(sideX) {
      const armPivot = new THREE.Group();
      armPivot.position.set(sideX, 0.50, 0);

      // Аккуратное прижатое плечо и плавный переход от бицепса к локтю без резкой ступеньки
      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), jacketMat);
      deltoid.scale.set(0.95, 1.12, 0.96); deltoid.castShadow = true;

      const sleeve = makeRoundedLimb(0.060, 0.057, 0.11, jacketMat, 16);
      const upperArm = makeRoundedLimb(0.056, 0.049, 0.25, skinMat, 16);
      const bicep = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), skinMat);
      bicep.scale.set(0.94, 1.32, 1.04);
      bicep.position.set(0, -0.14, 0.008); bicep.castShadow = true;

      armPivot.add(deltoid, sleeve, upperArm, bicep);

      const forearmPivot = new THREE.Group();
      forearmPivot.position.set(0, -0.25, 0);
      // Гладкий локтевой шарнир строго в размер стыка (без выпирающего локтя)
      const lowerArm = makeRoundedLimb(0.049, 0.039, 0.20, skinMat, 16);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), gloveMat);
      palm.scale.set(0.96, 1.14, 0.76); palm.position.set(0, -0.23, 0.004);

      const thumb = makeRoundedLimb(0.013, 0.010, 0.042, skinMat, 8);
      thumb.position.set(sideX > 0 ? -0.028 : 0.028, -0.22, 0.020);
      thumb.rotation.set(-0.4, 0, sideX > 0 ? 0.5 : -0.5);
      forearmPivot.add(lowerArm, palm, thumb);

      for (let f = 0; f < 4; f++) {
        const finger = makeRoundedLimb(0.011, 0.0085, 0.044, skinMat, 8);
        finger.position.set((f - 1.5) * 0.015, -0.262, 0.008);
        finger.rotation.x = -0.25;
        forearmPivot.add(finger);
      }

      armPivot.add(forearmPivot);
      torsoPivot.add(armPivot);
      return { armPivot, forearmPivot };
    }
    const leftArmObj  = buildRoundedArm(-0.268);
    const rightArmObj = buildRoundedArm(0.268);

    function buildRoundedLeg(sideX) {
      const legPivot = new THREE.Group();
      legPivot.position.set(sideX, 0.82, 0);

      const sgn = sideX < 0 ? -1 : 1; const hipSeat = new THREE.Mesh(new THREE.SphereGeometry(0.104, 22, 16), pantsMat); hipSeat.scale.set(0.98, 1.22, 0.90); hipSeat.position.set(-sgn * 0.014, -0.008, -0.010); hipSeat.castShadow = true; legPivot.add(hipSeat); const thigh = makeRoundedLimb(0.095, 0.075, 0.39, pantsMat, 20); legPivot.add(thigh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.39, 0);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 14), pantsMat);
      kneeCap.scale.set(0.98, 0.95, 0.98); kneeCap.position.set(0, 0, 0.004);

      const shin = makeRoundedLimb(0.074, 0.059, 0.33, pantsMat, 20);

      const anklePivot = new THREE.Group();
      anklePivot.position.set(0, -0.33, 0);

      const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.070, 0.08, 14), bootMat);
      bootAnkle.position.set(0, -0.01, 0.01); bootAnkle.castShadow = true;
      const bootFoot = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), bootMat);
      bootFoot.scale.set(0.95, 0.66, 1.85); bootFoot.position.set(0, -0.055, 0.065); bootFoot.castShadow = true;
      const bootSole = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.080, 0.026, 14), soleMat);
      bootSole.scale.set(0.98, 1.0, 1.88); bootSole.position.set(0, -0.092, 0.065);

      anklePivot.add(bootAnkle, bootFoot, bootSole);
      kneePivot.add(kneeCap, shin, anklePivot);
      legPivot.add(kneePivot);
      root.add(legPivot);
      return { legPivot, kneePivot, anklePivot };
    }
    const legLObj = buildRoundedLeg(-0.118);
    const legRObj = buildRoundedLeg(0.118);

    root.position.set(0, window.getTerrainHeight(0, 0), 0);
    scene.add(root);

    return {
      root, pelvisPivot, torsoPivot, headPivot, upperLids, eyeTrackers, backpackMesh,
      legLPivot: legLObj.legPivot, kneeLPivot: legLObj.kneePivot, ankleLPivot: legLObj.anklePivot,
      legRPivot: legRObj.legPivot, kneeRPivot: legRObj.kneePivot, ankleRPivot: legRObj.anklePivot,
      armLPivot: leftArmObj.armPivot, forearmLPivot: leftArmObj.forearmPivot,
      armRPivot: rightArmObj.armPivot, forearmRPivot: rightArmObj.forearmPivot,
      vy: 0, onGround: true, stamina: 100, walkCycle: 0
    };
  };
})();
