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
        ctx.fillRect(cx - tankHalf, 0, tankHalf * 2, 512);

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
    const pantsMat   = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.80, map: makeMicroTex('#263142', 24) });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3d2516, roughness: 0.48, metalness: 0.14 });
    const metalMat   = new THREE.MeshStandardMaterial({ color: 0xb0bac5, roughness: 0.26, metalness: 0.86 });
    const bootMat    = new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.58 });
    const soleMat    = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.88 });
    const gloveMat   = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.70 });

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.182, 0.20, 20), pantsMat);
    pelvis.scale.set(1.08, 1.0, 0.72); pelvis.position.set(0, 0.85, 0); pelvis.castShadow = true; root.add(pelvis);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.202, 0.055, 22), leatherMat);
    belt.scale.set(1.08, 1.0, 0.73); belt.position.set(0, 0.91, 0); root.add(belt);

    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 14), metalMat);
    buckle.rotation.x = Math.PI / 2; buckle.position.set(0, 0.91, 0.148); root.add(buckle);

    const holster = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.028, 0.16, 12), leatherMat);
    holster.scale.set(0.75, 1.0, 1.15); holster.position.set(-0.22, 0.77, 0.01); holster.rotation.z = 0.08; root.add(holster);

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
    torsoPivot.add(collarBack);

    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.016), jacketMat);
      lapel.position.set(s * 0.082, 0.51, 0.125);
      lapel.rotation.set(-0.22, s * 0.25, s * -0.28);
      torsoPivot.add(lapel);
    }

    // Аккуратный нагрудный карманчик на левой стороне рубашки
    const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.016), jacketMat);
    chestPocket.position.set(0.125, 0.39, 0.132);
    chestPocket.rotation.y = 0.28;
    const pocketFlapMat = new THREE.MeshStandardMaterial({ color: 0x290e13, roughness: 0.75 });
    const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.019), pocketFlapMat);
    pocketFlap.position.set(0.126, 0.422, 0.134);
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
    headPivot.position.set(0, 0.58, 0.01); torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.11, 14), skinMat);
    neck.position.set(0, 0.04, 0); headPivot.add(neck);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.148, 24, 20), skinMat);
    skull.scale.set(0.90, 1.14, 0.96); skull.position.set(0, 0.21, 0); skull.castShadow = true; headPivot.add(skull);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 10), skinMat);
    nose.rotation.x = 0.32; nose.position.set(0, 0.20, 0.145); headPivot.add(nose);

    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), lipMat);
    lips.scale.set(1.25, 0.36, 0.48); lips.position.set(0, 0.145, 0.132); headPivot.add(lips);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), skinMat);
      ear.scale.set(0.42, 1.22, 0.82); ear.position.set(s * 0.134, 0.205, -0.01);
      headPivot.add(ear);

      const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 }));
      eyeSocket.scale.set(1.15, 0.62, 0.45); eyeSocket.position.set(s * 0.050, 0.222, 0.129);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 10), new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.2 }));
      iris.scale.set(1.0, 1.0, 0.45); iris.position.set(s * 0.049, 0.222, 0.135);

      const upperLid = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 10, 1, false, 0, Math.PI), skinMat);
      upperLid.rotation.z = Math.PI / 2; upperLid.rotation.y = Math.PI / 2; upperLid.position.set(s * 0.050, 0.227, 0.130);

      const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0045, 0.046, 8), hairMat);
      brow.rotation.z = Math.PI / 2 + s * -0.06; brow.position.set(s * 0.050, 0.244, 0.133);

      headPivot.add(eyeSocket, iris, upperLid, brow);
    }

    const hairTopVol = new THREE.Mesh(new THREE.SphereGeometry(0.156, 22, 16), hairMat);
    hairTopVol.scale.set(0.95, 0.86, 1.02); hairTopVol.position.set(0, 0.295, -0.024); hairTopVol.castShadow = true;

    const hairBackVol = new THREE.Mesh(new THREE.SphereGeometry(0.152, 20, 16), hairMat);
    hairBackVol.scale.set(0.93, 1.04, 0.85); hairBackVol.position.set(0, 0.225, -0.052);
    headPivot.add(hairTopVol, hairBackVol);

    for (let i = -3; i <= 3; i++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), hairMat);
      tuft.scale.set(1.15, 0.78, 1.65);
      tuft.position.set(i * 0.032, 0.355 - Math.abs(i) * 0.012, 0.045 - Math.abs(i) * 0.015);
      tuft.rotation.set(-0.28, i * 0.08, i * -0.18); tuft.castShadow = true;
      headPivot.add(tuft);
    }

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

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), gloveMat);
      palm.scale.set(0.84, 1.10, 0.60); palm.position.set(0, -0.23, 0.004);

      const thumb = makeRoundedLimb(0.010, 0.0075, 0.038, skinMat, 8);
      thumb.position.set(sideX > 0 ? -0.028 : 0.028, -0.22, 0.020);
      thumb.rotation.set(-0.4, 0, sideX > 0 ? 0.5 : -0.5);
      forearmPivot.add(lowerArm, palm, thumb);

      for (let f = 0; f < 4; f++) {
        const finger = makeRoundedLimb(0.008, 0.006, 0.040, skinMat, 8);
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

      const thigh = makeRoundedLimb(0.096, 0.076, 0.39, pantsMat, 16);
      legPivot.add(thigh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.39, 0);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.073, 14, 12), pantsMat);
      kneeCap.scale.set(0.98, 0.95, 0.98); kneeCap.position.set(0, 0, 0.004);

      const shin = makeRoundedLimb(0.073, 0.058, 0.32, pantsMat, 16);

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
      root, torsoPivot, headPivot, backpackMesh,
      legLPivot: legLObj.legPivot, kneeLPivot: legLObj.kneePivot, ankleLPivot: legLObj.anklePivot,
      legRPivot: legRObj.legPivot, kneeRPivot: legRObj.kneePivot, ankleRPivot: legRObj.anklePivot,
      armLPivot: leftArmObj.armPivot, forearmLPivot: leftArmObj.forearmPivot,
      armRPivot: rightArmObj.armPivot, forearmRPivot: rightArmObj.forearmPivot,
      vy: 0, onGround: true, stamina: 100, walkCycle: 0
    };
  };
})();












