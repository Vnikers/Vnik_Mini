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
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 60;
    sun.shadow.camera.far = 2100;
    sun.shadow.camera.left = -125;
    sun.shadow.camera.right = 125;
    sun.shadow.camera.top = 125;
    sun.shadow.camera.bottom = -125;
    sun.shadow.bias = -0.00055;
    sun.shadow.normalBias = 0.045;
    scene.add(sun);

    let _bakeQueued = false; window.bakeWorldShadows = function() { if (_bakeQueued) return; _bakeQueued = true; requestAnimationFrame(() => { sun.shadow.needsUpdate = true; _bakeQueued = false; }); };
    renderer.shadowMap.autoUpdate = false;
    sun.shadow.autoUpdate = false;

    const skyUniforms = {
      topColor:    { value: new THREE.Color(0x3b82f6) },
      bottomColor: { value: new THREE.Color(0xbae6fd) },
      sunDir:      { value: new THREE.Vector3(0.4, 0.85, 0.3).normalize() },
      sunGlow:     { value: 0.14 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(2250, 18, 12),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: 'uniform vec3 topColor,bottomColor,sunDir; uniform float sunGlow; varying vec3 vW; void main(){ vec3 d = normalize(vW); float h = clamp(d.y,0.0,1.0); vec3 c = mix(bottomColor,topColor,pow(h,0.58)); float s = max(dot(d,normalize(sunDir)),0.0); float hFade = smoothstep(-0.04,0.12,d.y); float disk = pow(s,18.0)*0.042 + pow(s,165.0)*0.22; c += vec3(1.0,0.93,0.80) * disk * sunGlow * hFade; gl_FragColor = vec4(c,1.0); }'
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

    function makeRealisticMoonTex() {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#dde6f0'; ctx.fillRect(0, 0, 256, 256);
      const maria = [[95, 92, 46, 36, 0.22], [154, 118, 38, 44, 0.18], [116, 158, 52, 30, 0.16], [78, 146, 26, 24, 0.20]];
      for (const [mx, my, rx, ry, op] of maria) {
        ctx.save(); ctx.translate(mx, my); ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, `rgba(92,106,126,${op})`); g.addColorStop(1, 'rgba(92,106,126,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (let i = 0; i < 42; i++) {
        const cx = (i * 73 + 29) % 236 + 10, cy = (i * 119 + 41) % 236 + 10, cr = 3 + (i % 7) * 1.6;
        ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(110,124,144,0.16)'; ctx.beginPath(); ctx.arc(cx + 1, cy + 1, cr * 0.85, 0, Math.PI * 2); ctx.fill();
      }
      return new THREE.CanvasTexture(cv);
    }

    const sunGroup = new THREE.Group(); sunGroup.visible = false; sunGroup.userData.ignoreFlyDebug = true; scene.add(sunGroup);

    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(17, 24, 24), new THREE.MeshBasicMaterial({ map: makeRealisticMoonTex(), color: 0xeef5ff, fog: false }));
    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeSunRaysTex(), color: 0xbfd9ff, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
    moonHalo.scale.set(115, 115, 1); moonMesh.add(moonHalo); moonMesh.userData.ignoreFlyDebug = true; scene.add(moonMesh);

    const lensEl = document.createElement('div');
    lensEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;opacity:0;transition:opacity 0.08s linear;mix-blend-mode:screen;overflow:hidden;';

    lensEl.innerHTML = '<div id="lfCore" style="position:absolute;width:280px;height:280px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,254,244,0.48) 0%,rgba(255,240,195,0.20) 35%,rgba(255,220,150,0) 72%);"></div>' +
      '<div id="lfRing1" style="position:absolute;width:210px;height:210px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,transparent 56%,rgba(255,244,210,0.16) 66%,rgba(186,230,253,0.12) 72%,transparent 78%);"></div>' +
      '<div id="lfRing2" style="position:absolute;width:110px;height:110px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(254,240,138,0.08) 0%,rgba(147,197,253,0.15) 62%,transparent 76%);"></div>' +
      '<div id="lfRing3" style="position:absolute;width:160px;height:160px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,transparent 58%,rgba(253,224,71,0.13) 68%,rgba(244,114,182,0.09) 74%,transparent 80%);"></div>' +
      '<div id="lfRing4" style="position:absolute;width:68px;height:68px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,251,235,0.28) 0%,rgba(167,243,208,0.14) 55%,transparent 78%);"></div>';
    document.body.appendChild(lensEl);
    const lfCore = lensEl.querySelector('#lfCore'), lfR1 = lensEl.querySelector('#lfRing1'), lfR2 = lensEl.querySelector('#lfRing2'), lfR3 = lensEl.querySelector('#lfRing3'), lfR4 = lensEl.querySelector('#lfRing4');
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

    let cycleSec = 540.0, shadowBakeTimer = 99; const TOTAL_CYCLE = 960.0, DAY_SEC = 720.0;
    const sunRay = new THREE.Raycaster(); sunRay.firstHitOnly = true; let sunOccT = 0, tgtVis = 1, smVis = 1; function isSunBlocked(cp, d, pr){ if(window.getTerrainHeight){ for(let dist=8; dist<=1350; dist+=dist<90?12:32){ const ry=cp.y+d.y*dist; if(ry>240)break; if(window.getTerrainHeight(cp.x+d.x*dist, cp.z+d.z*dist) > ry-0.35) return true; } } return false; sunRay.set(cp, d); sunRay.near=0.8; sunRay.far=1450; for(let i=0;i<scene.children.length;i++){ const o=scene.children[i]; if(!o||!o.visible||o.isInstancedMesh||o===skyDome||o===stars||o===cloudPivot||o===sunGroup||o===moonMesh||o===playerShadowMesh||o===pr||o===window.FIXED_ISLAND||o.isLight||o.isPoints||o.isLine)continue; if(o.isSprite||(o.position&&o.position.lengthSq()>1&&o.position.distanceToSquared(cp)>90000))continue;if(sunRay.intersectObject(o,true).length>0)return true; } return false; } const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), camForward = new THREE.Vector3(), sunScreenPos = new THREE.Vector3();
    const cDayTop = new THREE.Color(0x3a86e8), cDayBot = new THREE.Color(0xbce6ff);
    const cSunsetTop = new THREE.Color(0x3b4d8c), cSunsetBot = new THREE.Color(0xf4a261);
    const cNightTop = new THREE.Color(0x233b69), cNightBot = new THREE.Color(0x4b74ab);
    const cCloudDay = new THREE.Color(0xffffff), cCloudSunset = new THREE.Color(0xffd2a8), cCloudNight = new THREE.Color(0x8cb3db);

    let ambT=0,ambCtx=null;function tickIslandAmbience(dt,px,py,pz){const hFade=Math.max(0,1-Math.max(0,(py-12)/55));ambT-=dt;if(ambT>0||window.__GAME_PAUSED)return;ambT=2.4;const mv=window.getMasterVol?window.getMasterVol(1):0.08;const z1=Math.min(1,Math.max(0,(Math.hypot(px,pz)-45)/50)),z2=Math.min(1,Math.max(0,(Math.hypot(px-383,pz-841)-85)/45)),z3=Math.min(1,Math.max(0,(Math.hypot(px+513,pz-330)-85)/45));const zMul=z1*z2*z3*hFade;if(mv<=0.005||zMul<=0.04)return;try{if(!ambCtx)ambCtx=window.getSharedAudioCtx?window.getSharedAudioCtx():new(window.AudioContext||window.webkitAudioContext)();if(ambCtx.state==="suspended")ambCtx.resume();const t=ambCtx.currentTime,dur=2.5,len=Math.floor(ambCtx.sampleRate*dur),buf=ambCtx.createBuffer(1,len,ambCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.sin((i/len)*Math.PI);const src=ambCtx.createBufferSource();src.buffer=buf;const flt=ambCtx.createBiquadFilter();flt.type="lowpass";flt.frequency.setValueAtTime(190,t);flt.frequency.linearRampToValueAtTime(340,t+1.25);flt.frequency.linearRampToValueAtTime(170,t+dur);const g=ambCtx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(mv*0.09*zMul,t+1.2);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);src.connect(flt);flt.connect(g);g.connect(ambCtx.destination);src.start(t);}catch(_){}}return function updateAtmosphere(dt, player) { if(player&&player.root)tickIslandAmbience(dt,player.root.position.x,player.root.position.y,player.root.position.z);
      cycleSec = (cycleSec + dt) % TOTAL_CYCLE;
      const orb = (cycleSec < DAY_SEC) ? (cycleSec / DAY_SEC) * Math.PI : Math.PI + ((cycleSec - DAY_SEC) / (TOTAL_CYCLE - DAY_SEC)) * Math.PI; const elev = Math.sin(orb) * 0.92, azim = 0.25 + orb;
      const hLen = Math.sqrt(Math.max(0.02, 1.0 - elev * elev));
      sunDir.set(Math.cos(azim) * hLen, elev, Math.sin(azim) * hLen).normalize();
      moonDir.set(-Math.cos(azim) * hLen, Math.max(0.16, -elev * 0.86), -Math.sin(azim) * hLen).normalize();

      const dayFactor = THREE.MathUtils.smoothstep(elev, -0.24, 0.32); const twilight = Math.exp(-Math.pow((elev - 0.01) / 0.15, 2.0)); const sunUp = THREE.MathUtils.smoothstep(elev, -0.10, 0.16);

      skyUniforms.topColor.value.copy(cNightTop).lerp(cDayTop, dayFactor).lerp(cSunsetTop, twilight * 0.55);
      skyUniforms.bottomColor.value.copy(cNightBot).lerp(cDayBot, dayFactor).lerp(cSunsetBot, twilight * 0.72);
      skyUniforms.sunDir.value.copy(sunDir);
      skyUniforms.sunGlow.value = 0.045 + dayFactor * 0.11 + twilight * 0.085;
      if (scene.fog) scene.fog.color.copy(skyUniforms.bottomColor.value);

      if (camera) {
        skyDome.position.copy(camera.position);
        stars.position.copy(camera.position);
        cloudPivot.position.set(camera.position.x, 0, camera.position.z);
        sunGroup.position.copy(camera.position).addScaledVector(sunDir, 6800);
        moonMesh.position.copy(camera.position).addScaledVector(moonDir, 2180);
        moonMesh.lookAt(camera.position);
      }
      sunGroup.visible = false;
      moonMesh.visible = dayFactor < 0.68;
      moonMesh.material.opacity = THREE.MathUtils.clamp((0.68 - dayFactor) * 2.2, 0, 1);
      starMat.opacity = THREE.MathUtils.clamp((0.55 - dayFactor) * 1.5, 0, 0.90);

      const activeLightDir = camForward.clone().copy(moonDir).lerp(sunDir, sunUp).normalize();
      sun.position.copy(activeLightDir).multiplyScalar(860);
      sun.intensity = THREE.MathUtils.lerp(1.12, 0.92 + dayFactor * 0.98, sunUp);
      sun.color.setHex(0xfff4de).lerp(cSunsetBot, twilight * 0.65).lerp(new THREE.Color(0xa5c8ff), (1.0 - sunUp) * 0.85);
      hemiLight.intensity = 0.85 + dayFactor * 0.16;

      shadowBakeTimer += dt;
      if (shadowBakeTimer >= 18.0) { shadowBakeTimer = 0; sun.shadow.needsUpdate = true; }

      cloudPivot.rotation.y += dt * 0.0042;
      const cloudCol = skyUniforms.bottomColor.value;
      for (let i = 0; i < clouds.length; i++) clouds[i].material.color.copy(cloudCol);

      if (elev > 0.08 && camera) {
        camera.getWorldDirection(camForward);
        const lookDot = camForward.dot(sunDir);
        const rawG = THREE.MathUtils.smoothstep(lookDot, 0.80, 0.992) * THREE.MathUtils.smoothstep(elev, -0.01, 0.16); if(rawG>0.005){ sunOccT-=dt; if(sunOccT<=0){ sunOccT=0.14; tgtVis=isSunBlocked(camera.position, sunDir, player?player.root:null)?0:1; } } else { tgtVis=0; sunOccT=0; } smVis += (tgtVis - smVis) * Math.min(1, 14*dt); const directGlare = rawG * smVis;
        if (directGlare > 0.01) {
          sunScreenPos.copy(sunGroup.position).project(camera);
          const sx = THREE.MathUtils.clamp((sunScreenPos.x * 0.5 + 0.5) * 100, 12, 88);
          const sy = THREE.MathUtils.clamp((-sunScreenPos.y * 0.5 + 0.5) * 100, 8, 75);
          const dx = 50 - sx, dy = 50 - sy;
          lfCore.style.left = sx.toFixed(1) + '%'; lfCore.style.top = sy.toFixed(1) + '%';
          lfR1.style.left = (sx + dx * 0.35).toFixed(1) + '%'; lfR1.style.top = (sy + dy * 0.35).toFixed(1) + '%';
          lfR2.style.left = (sx + dx * 0.78).toFixed(1) + '%'; lfR2.style.top = (sy + dy * 0.78).toFixed(1) + '%';
          lfR3.style.left = (sx + dx * 1.28).toFixed(1) + '%'; lfR3.style.top = (sy + dy * 1.28).toFixed(1) + '%';
          lfR4.style.left = (sx + dx * 1.68).toFixed(1) + '%'; lfR4.style.top = (sy + dy * 1.68).toFixed(1) + '%';
          lensEl.style.opacity = (directGlare * 0.62).toFixed(2);
          glareEl.style.background = `radial-gradient(circle at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,253,242,${(directGlare * 0.44).toFixed(2)}) 0%, rgba(255,242,200,${(directGlare * 0.16).toFixed(2)}) 26%, rgba(255,235,180,0) 58%)`;
          glareEl.style.opacity = '1';
          if (renderer) renderer.toneMappingExposure = 1.05 + directGlare * 0.34;
        } else {
          lensEl.style.opacity = '0';
          glareEl.style.opacity = '0';
          if (renderer && Math.abs(renderer.toneMappingExposure - 1.05) > 0.01) renderer.toneMappingExposure = 1.05;
        }
      } else {
        lensEl.style.opacity = '0';
        glareEl.style.opacity = '0';
        if (renderer && Math.abs(renderer.toneMappingExposure - 1.05) > 0.01) renderer.toneMappingExposure = 1.05;
      }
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
