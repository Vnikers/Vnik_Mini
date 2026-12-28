// =============================================================================
// [LAYER 01B: REALISTIC SKY, SLOW DAY/NIGHT CYCLE, SUN GLARE, CLOUDS & SHADOWS]
// =============================================================================
(function() {
  window.initAtmosphereAndLighting = function(scene, renderer, camera) {
    const glareEl = document.createElement('div');
    glareEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;opacity:0;transition:opacity 0.08s linear;mix-blend-mode:screen;';
    document.body.appendChild(glareEl);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2b2118, 0.58);
    scene.add(hemiLight);

    const sun = new THREE.DirectionalLight(0xfff4de, 1.85);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 60;
    sun.shadow.camera.far = 2100;
    sun.shadow.camera.left = -1060;
    sun.shadow.camera.right = 1060;
    sun.shadow.camera.top = 1060;
    sun.shadow.camera.bottom = -1060;
    sun.shadow.bias = -0.00055;
    sun.shadow.normalBias = 0.045;
    scene.add(sun);

    window.bakeWorldShadows = function() { sun.shadow.needsUpdate = true; };
    renderer.shadowMap.autoUpdate = false;
    sun.shadow.autoUpdate = false;

    const skyUniforms = {
      topColor:    { value: new THREE.Color(0x3b82f6) },
      bottomColor: { value: new THREE.Color(0xbae6fd) },
      sunDir:      { value: new THREE.Vector3(0.4, 0.85, 0.3).normalize() },
      sunGlow:     { value: 0.35 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(2250, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: 'uniform vec3 topColor,bottomColor,sunDir; uniform float sunGlow; varying vec3 vW; void main(){ vec3 d = normalize(vW); float h = clamp(d.y,0.0,1.0); vec3 c = mix(bottomColor,topColor,pow(h,0.58)); float s = max(dot(d,normalize(sunDir)),0.0); c += vec3(1.0,0.90,0.72)*pow(s,10.0)*sunGlow + vec3(1.0,0.96,0.88)*pow(s,90.0)*sunGlow*1.4; gl_FragColor = vec4(c,1.0); }'
      })
    );
    skyDome.userData.ignoreFlyDebug = true;
    scene.add(skyDome);

    const starCount = 900, starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - u * u)), y = Math.abs(u) * 0.92 + 0.08;
      starPos[i * 3] = r * Math.cos(th) * 2100; starPos[i * 3 + 1] = y * 2100; starPos[i * 3 + 2] = r * Math.sin(th) * 2100;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 7.5, transparent: true, opacity: 0, fog: false, depthWrite: false });
    const stars = new THREE.Points(starGeo, starMat);
    stars.userData.ignoreFlyDebug = true;
    scene.add(stars);

    function makeSunRaysTex() {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
      g.addColorStop(0.0, 'rgba(255,253,245,1.0)'); g.addColorStop(0.18, 'rgba(255,242,205,0.85)');
      g.addColorStop(0.45, 'rgba(255,220,150,0.28)'); g.addColorStop(1.0, 'rgba(255,210,130,0.0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.save(); ctx.translate(128, 128);
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        const lg = ctx.createLinearGradient(0, 0, 124, 0);
        lg.addColorStop(0.0, 'rgba(255,248,225,0.42)'); lg.addColorStop(0.55, 'rgba(255,232,175,0.14)'); lg.addColorStop(1.0, 'rgba(255,220,150,0.0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.lineTo(124, -0.4); ctx.lineTo(124, 0.4); ctx.lineTo(0, 2.5); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      return new THREE.CanvasTexture(cv);
    }

    const sunGroup = new THREE.Group(); sunGroup.userData.ignoreFlyDebug = true;
    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeSunRaysTex(), color: 0xfff8e6, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
    sunSprite.scale.set(420, 420, 1); sunGroup.add(sunSprite); scene.add(sunGroup);

    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(34, 20, 20), new THREE.MeshBasicMaterial({ color: 0xeef6ff, fog: false }));
    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeSunRaysTex(), color: 0xcbe4ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
    moonHalo.scale.set(260, 260, 1); moonMesh.add(moonHalo); moonMesh.userData.ignoreFlyDebug = true; scene.add(moonMesh);
    function makeBrushCloudTex(seed) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const ctx = cv.getContext('2d');
      for (let i = 0; i < 14; i++) {
        const t = i / 13, cx = 44 + t * 168 + Math.sin(seed * 7.1 + i * 2.3) * 14;
        const cy = 66 - Math.sin(t * Math.PI) * 18 + Math.cos(seed * 4.3 + i * 1.9) * 9;
        const rx = 32 + Math.sin(t * Math.PI) * 24 + (i % 3) * 6, ry = rx * 0.56;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        g.addColorStop(0.0, 'rgba(255,255,255,0.36)'); g.addColorStop(0.55, 'rgba(252,254,255,0.16)'); g.addColorStop(1.0, 'rgba(250,253,255,0.0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; return tex;
    }

    const cloudTextures = [makeBrushCloudTex(1.2), makeBrushCloudTex(3.7), makeBrushCloudTex(6.4)];
    const clouds = [], cloudPivot = new THREE.Group(); cloudPivot.userData.ignoreFlyDebug = true; scene.add(cloudPivot);
    for (let i = 0; i < 18; i++) {
      const randOp = 0.14 + ((i * 37) % 100) / 100 * 0.24;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTextures[i % 3], color: 0xffffff, transparent: true, opacity: randOp, depthWrite: false, fog: false }));
      const a = (i / 18) * Math.PI * 2 + (i % 7) * 0.17, d = 1350 + ((i * 211) % 680), h = 340 + ((i * 79) % 420);
      sp.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
      const sw = 280 + (i % 5) * 55; sp.scale.set(sw, sw * 0.42, 1); sp.userData.ignoreFlyDebug = true;
      cloudPivot.add(sp); clouds.push(sp);
    }

    const shCv = document.createElement('canvas'); shCv.width = 128; shCv.height = 128;
    const shCtx = shCv.getContext('2d'), grad = shCtx.createRadialGradient(64, 64, 2, 64, 64, 46);
    grad.addColorStop(0.0, 'rgba(10,14,20,0.44)'); grad.addColorStop(0.45, 'rgba(10,14,20,0.20)');
    grad.addColorStop(0.80, 'rgba(10,14,20,0.04)'); grad.addColorStop(1.0, 'rgba(10,14,20,0.0)');
    shCtx.fillStyle = grad; shCtx.fillRect(0, 0, 128, 128);
    const shTex = new THREE.CanvasTexture(shCv); shTex.wrapS = shTex.wrapT = THREE.ClampToEdgeWrapping;
    const playerShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.55),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    playerShadowMesh.rotation.order = 'YXZ'; playerShadowMesh.rotation.x = -Math.PI / 2; playerShadowMesh.userData.ignoreFlyDebug = true; scene.add(playerShadowMesh);

    let dayAngle = 1.18, shadowBakeTimer = 99;
    const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), camForward = new THREE.Vector3(), sunScreenPos = new THREE.Vector3();
    const cDayTop = new THREE.Color(0x3a86e8), cDayBot = new THREE.Color(0xbce6ff);
    const cSunsetTop = new THREE.Color(0x3b4d8c), cSunsetBot = new THREE.Color(0xf4a261);
    const cNightTop = new THREE.Color(0x162747), cNightBot = new THREE.Color(0x33537d);
    const cCloudDay = new THREE.Color(0xffffff), cCloudSunset = new THREE.Color(0xffd2a8), cCloudNight = new THREE.Color(0x8cb3db);

    return function updateAtmosphere(dt, player) {
      dayAngle += dt * ((Math.PI * 2) / 1440);
      const elev = Math.sin(dayAngle), horiz = Math.cos(dayAngle);
      sunDir.set(horiz * 0.62, elev, horiz * 0.45 + 0.35).normalize();
      moonDir.copy(sunDir).negate(); moonDir.y = Math.max(0.18, -elev * 0.92); moonDir.normalize();

      const dayFactor = THREE.MathUtils.smoothstep(elev, -0.18, 0.35);
      const twilight = Math.max(0, 1 - Math.abs(elev) * 4.2);

      skyUniforms.topColor.value.copy(cNightTop).lerp(cDayTop, dayFactor).lerp(cSunsetTop, twilight * 0.55);
      skyUniforms.bottomColor.value.copy(cNightBot).lerp(cDayBot, dayFactor).lerp(cSunsetBot, twilight * 0.72);
      skyUniforms.sunDir.value.copy(sunDir); skyUniforms.sunGlow.value = 0.12 + dayFactor * 0.34 + twilight * 0.25;
      if (scene.fog) scene.fog.color.copy(skyUniforms.bottomColor.value);

      if (camera) {
        skyDome.position.copy(camera.position);
        stars.position.copy(camera.position);
        cloudPivot.position.set(camera.position.x, 0, camera.position.z);
        sunGroup.position.copy(camera.position).addScaledVector(sunDir, 2050);
        moonMesh.position.copy(camera.position).addScaledVector(moonDir, 2020);
      } else {
        sunGroup.position.copy(sunDir).multiplyScalar(2050);
        moonMesh.position.copy(moonDir).multiplyScalar(2020);
      }
      sunGroup.visible = elev > -0.15;
      sunSprite.material.opacity = THREE.MathUtils.clamp((elev + 0.15) * 4, 0, 1);
      moonMesh.visible = dayFactor < 0.75;
      starMat.opacity = THREE.MathUtils.clamp((0.65 - dayFactor) * 1.4, 0, 0.92);

      const activeLightDir = elev > 0.05 ? sunDir : moonDir;
      sun.position.copy(activeLightDir).multiplyScalar(860);
      sun.intensity = elev > 0.05 ? (0.65 + dayFactor * 1.25) : 0.62;
      sun.color.setHex(elev > 0.05 ? 0xfff4de : 0xbcd8ff);
      hemiLight.intensity = 0.44 + dayFactor * 0.22;

      shadowBakeTimer += dt;
      if (shadowBakeTimer >= 35.0) { shadowBakeTimer = 0; sun.shadow.needsUpdate = true; }

      cloudPivot.rotation.y += dt * 0.0045;
      const cloudCol = cCloudNight.clone().lerp(cCloudDay, dayFactor).lerp(cCloudSunset, twilight * 0.6);
      for (let i = 0; i < clouds.length; i++) clouds[i].material.color.copy(cloudCol);

      if (elev > 0.05 && camera) {
        camera.getWorldDirection(camForward);
        const lookDot = camForward.dot(sunDir);
        const sunRay = new THREE.Raycaster(camera.position, sunDir, 2, 2200);
        const blockedByMountain = window.FIXED_ISLAND ? sunRay.intersectObject(window.FIXED_ISLAND, true).length > 0 : false;
        if (lookDot > 0.72 && !blockedByMountain) {
          sunScreenPos.copy(sunGroup.position).project(camera);
          const sx = (sunScreenPos.x * 0.5 + 0.5) * 100, sy = (-sunScreenPos.y * 0.5 + 0.5) * 100;
          const gs = Math.pow((lookDot - 0.72) / 0.28, 1.8) * dayFactor * 0.68;
          glareEl.style.background = `radial-gradient(circle at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,252,240,0.75) 0%, rgba(255,228,175,0.32) 26%, rgba(255,210,140,0.0) 64%)`;
          glareEl.style.opacity = gs.toFixed(3);
        } else glareEl.style.opacity = '0';
      } else glareEl.style.opacity = '0';

      if (player && player.root) {
        const gY = window.getTerrainHeight ? window.getTerrainHeight(player.root.position.x, player.root.position.z) : 0;
        const hAbove = Math.max(0, player.root.position.y - gY), sScale = Math.max(0.35, 1.0 - hAbove * 0.08);
        playerShadowMesh.rotation.y = Math.atan2(activeLightDir.x, activeLightDir.z);
        playerShadowMesh.position.set(player.root.position.x - activeLightDir.x * 0.22, gY + 0.055, player.root.position.z - activeLightDir.z * 0.22);
        playerShadowMesh.scale.set(sScale, sScale * (1 + hAbove * 0.06), 1);
        playerShadowMesh.material.opacity = Math.max(0.12, 1.0 - hAbove * 0.06);
      }
    };
  };
})();



