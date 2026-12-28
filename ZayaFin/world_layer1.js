// =============================================================================
// [LAYER 01: FIXED WORLD & TERRAIN — ZAYA FIN]
// =============================================================================
(function() {
  window.ISLAND_RADIUS = 1050;
  window.WATER_LEVEL = -0.35;
  const TERRAIN_SEGMENTS = 340;

  function hash2D(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function valueNoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const u = xf * xf * (3.0 - 2.0 * xf);
    const v = zf * zf * (3.0 - 2.0 * zf);
    const a = hash2D(xi, zi), b = hash2D(xi + 1, zi);
    const c = hash2D(xi, zi + 1), d = hash2D(xi + 1, zi + 1);
    return (a * (1.0 - u) + b * u) * (1.0 - v) + (c * (1.0 - u) + d * u) * v;
  }
  function fbm(x, z, octaves = 4) {
    let val = 0.0, amp = 0.5, freq = 1.0;
    for (let i = 0; i < octaves; i++) {
      val += amp * (valueNoise(x * freq, z * freq) * 2.0 - 1.0);
      freq *= 2.03; amp *= 0.5;
    }
    return val;
  }
  function ridgedFbm(x, z) {
    let val = 0.0, amp = 0.55, freq = 1.0;
    for (let i = 0; i < 4; i++) {
      val += amp * (1.0 - Math.abs(fbm(x * freq, z * freq, 1)));
      freq *= 2.08; amp *= 0.48;
    }
    return val;
  }
  function smoothstep(e0, e1, x) {
    const t = Math.max(0.0, Math.min(1.0, (x - e0) / (e1 - e0)));
    return t * t * (3.0 - 2.0 * t);
  }

  window.getTerrainHeight = function(x, z) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const coastWarp = fbm(x * 0.0036, z * 0.0036, 4) * 115 + fbm(x * 0.010, z * 0.010, 3) * 34;
    const effR = r + coastWarp;

    // Плавный спуск берега в океан по всему периметру (без обрывов и вертикальных стен)
    const shoreT = 1.0 - smoothstep(window.ISLAND_RADIUS - 120, window.ISLAND_RADIUS - 36, effR);
    let h = -3.2 + shoreT * 5.6;

    const meadowT = 1.0 - smoothstep(380, 740, effR);
    h += meadowT * (2.8 + fbm(x * 0.0055, z * 0.0055, 4) * 2.6 + fbm(x * 0.020, z * 0.020, 3) * 0.75);

    // Горная дуга с плавным подъёмом спереди И плавным скалистым спуском к океану сзади!
    const mountainArc = smoothstep(-0.25, 0.45, Math.cos(angle + 0.65));
    if (mountainArc > 0.001 && r > 490 && r < window.ISLAND_RADIUS - 35) {
      const innerClimb = smoothstep(490, 730, r);
      const outerSlope = 1.0 - smoothstep(790, window.ISLAND_RADIUS - 40, r);
      const ridgeEnv = Math.pow(innerClimb, 1.45) * Math.pow(outerSlope, 1.35);

      const rawPeak = ridgedFbm(x * 0.0095 + 3.1, z * 0.0095 - 2.4);
      const sharpPeak = Math.pow(Math.max(0, rawPeak), 1.48) * 1.58;
      const spurs1 = Math.pow(Math.max(0, ridgedFbm(x * 0.026 - 5.2, z * 0.026 + 4.1)), 1.32) * 0.84;
      const hardFacets = Math.pow(Math.max(0, ridgedFbm(x * 0.040 + 1.4, z * 0.040 - 2.9)), 1.45) * 13.5;
      const microCrags = (1.0 - Math.abs(fbm(x * 0.072, z * 0.072, 2))) * 3.5;
      h += mountainArc * ridgeEnv * (62 + (sharpPeak + spurs1) * 126 + hardFacets + microCrags);
    }
    return h;
  };

  function createCrispGroundTexture() {
    const size = 256, cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n = valueNoise(x * 0.18, y * 0.18) * 0.65 + hash2D(x * 1.7, y * 2.3) * 0.35;
      const v = Math.floor(90 + n * 130);
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = v; img.data[idx + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(420, 420);
    return tex;
  }

  function buildStaticIsland(scene) {
    const plane = new THREE.PlaneGeometry(window.ISLAND_RADIUS * 2.5, window.ISLAND_RADIUS * 2.5, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > window.ISLAND_RADIUS * 1.22) { const k = (window.ISLAND_RADIUS * 1.22) / r; x *= k; z *= k; pos.setX(i, x); pos.setZ(i, z); }
      pos.setY(i, window.getTerrainHeight(x, z));
    }
    plane.computeVertexNormals();

    const crispTex = createCrispGroundTexture();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: false, bumpMap: crispTex, bumpScale: 0.42, roughness: 0.95, metalness: 0.02 });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying vec3 vLandPos;\n` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLandPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      shader.fragmentShader = `
        varying vec3 vLandPos;
        float lHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float lNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(lHash(i), lHash(i + vec2(1.0, 0.0)), u.x), mix(lHash(i + vec2(0.0, 1.0)), lHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float lFbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * lNoise(p); p *= 2.05; a *= 0.5; }
          return v;
        }
        vec2 mFastSplit(vec2 p) {
          float w = lFbm(p * 1.35);
          float d1 = abs(fract(p.x * 0.42 + p.y * 0.31 + w * 1.45) - 0.5) * 2.0;
          float d2 = abs(fract(p.x * 0.28 - p.y * 0.47 - w * 1.35) - 0.5) * 2.0;
          float edge = min(d1, d2);
          return vec2(1.0 - smoothstep(0.005, 0.018, edge), 1.0 - smoothstep(0.016, 0.048, edge));
        }
        float mFastPits(vec2 p) {
          float n = lNoise(p * 1.8) * 0.6 + lNoise(p * 4.3) * 0.4;
          return 1.0 - smoothstep(0.22, 0.42, n);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 rawWp = vLandPos.xz;
        vec2 wp = rawWp + vec2(lFbm(rawWp * 0.035), lFbm(rawWp * 0.035 + vec2(7.3, -4.9))) * 4.5;
        float h = vLandPos.y;
        float n1 = lFbm(wp * 0.022), n2 = lFbm(wp * 0.095 + vec2(3.7, -8.2)), n3 = lNoise(wp * 0.65);

        vec3 wetSand = vec3(0.24, 0.19, 0.11);
        vec3 drySand = mix(vec3(0.56, 0.48, 0.30), vec3(0.68, 0.59, 0.38), n1);
        vec3 sand = mix(wetSand, drySand, smoothstep(-0.3, 0.65, h)) * (0.90 + n3 * 0.18);

        float meadowPatch = lFbm(wp * 0.016 + vec2(-5.4, 8.2));
        float mossTint    = lFbm(wp * 0.045 + vec2(3.1, 6.7));
        vec3 grass = mix(vec3(0.028, 0.088, 0.024), vec3(0.058, 0.155, 0.042), smoothstep(0.18, 0.78, n1));
        grass = mix(grass, vec3(0.095, 0.205, 0.056), smoothstep(0.36, 0.84, meadowPatch) * 0.65);
        grass = mix(grass, vec3(0.082, 0.135, 0.036), smoothstep(0.50, 0.88, mossTint) * 0.48);
        grass = mix(grass, vec3(0.022, 0.072, 0.032), smoothstep(0.55, 0.90, n2) * 0.42);
        grass *= (0.84 + n3 * 0.26);

        vec3 wp3 = vLandPos;
        float mTone1 = lFbm(wp3.xz * 0.075 + wp3.y * 0.045);
        float mTone2 = lFbm(wp3.xz * 0.22 - wp3.y * 0.18);
        float mBrownZone = lFbm(wp * 0.024 + vec2(6.4, -8.1));
        float mSlateZone = lFbm(wp * 0.031 - vec2(4.2, 9.7));

        vec3 rockBase = mix(vec3(0.020, 0.022, 0.025), vec3(0.064, 0.067, 0.072), smoothstep(0.22, 0.78, mTone1));
        rockBase = mix(rockBase, vec3(0.112, 0.064, 0.034), smoothstep(0.36, 0.54, mBrownZone) * 0.85);
        rockBase = mix(rockBase, vec3(0.155, 0.094, 0.048), smoothstep(0.46, 0.64, mTone2 * 0.55 + mBrownZone * 0.45) * 0.72);
        rockBase = mix(rockBase, vec3(0.048, 0.058, 0.074), smoothstep(0.42, 0.68, mSlateZone) * 0.60);
        rockBase = mix(rockBase, vec3(0.158, 0.154, 0.150), smoothstep(0.48, 0.88, n2 * 0.65 + mTone2 * 0.35) * 0.54);

        float mPits = clamp(mFastPits(wp3.xz * 0.24 + wp3.y * 0.14) * 0.78 + mFastPits(wp3.xz * 0.62 - wp3.y * 0.31) * 0.48, 0.0, 1.0);
        rockBase = mix(rockBase, vec3(0.008, 0.009, 0.011), mPits * 0.84);

        vec2 jaggedWarp = vec2(lFbm(wp * 0.18), lFbm(wp * 0.18 + vec2(4.1, -3.7))) * 1.65;
        vec2 splitCoord = wp3.xz * 0.12 + wp3.y * 0.07 + jaggedWarp;
        vec2 sp1 = mFastSplit(splitCoord);
        vec2 sp2 = mFastSplit(splitCoord * 2.15 + vec2(3.7)) * 0.78;
        float splitRim = clamp(sp1.y + sp2.y, 0.0, 1.0), splitCore = clamp(sp1.x + sp2.x, 0.0, 1.0);

        vec3 rock = mix(rockBase, vec3(0.105, 0.056, 0.028), splitRim * 0.78);
        rock = mix(rock, vec3(0.002, 0.002, 0.003), splitCore * 0.96);

        float gMid = lNoise(wp3.xz * 1.65 + wp3.y * 1.15), gFine = lNoise(wp3.xz * 4.2 - wp3.y * 2.1);
        float crispDetail = clamp(gMid * 0.6 + gFine * 0.4, 0.0, 1.0);
        rock *= mix(0.78, 1.24, smoothstep(0.24, 0.76, crispDetail));
        rock *= mix(0.32, 0.96, smoothstep(6.0, 44.0, h));
        rock += vec3(0.055, 0.045, 0.038) * clamp(splitRim - splitCore, 0.0, 1.0) * 0.75;

        float peakMask = smoothstep(46.0, 128.0, h) * smoothstep(0.24, 0.76, n2 * 0.65 + mTone1 * 0.35);
        rock = mix(rock, mix(vec3(0.26, 0.265, 0.275), vec3(0.46, 0.468, 0.482), smoothstep(0.35, 0.88, n2)), peakMask * 0.86);

        // Плавный градиент влажного песка + шероховатость грунта, запечённая галька и клевер
        float tideWet = 1.0 - smoothstep(-0.45, 0.95, h);
        sand = mix(sand, vec3(0.25, 0.20, 0.11), tideWet * 0.74);

        // Сильно размазываем координаты шума (domain warp), чтобы полностью убрать регулярные штрихи и решётку
        vec2 smearWp = wp + vec2(lFbm(wp * 0.14 + vec2(3.1, -6.4)), lFbm(wp * 0.14 - vec2(8.2, 2.7))) * 8.5;
        float roughMacro = lFbm(smearWp * 0.35);
        float roughFine  = lFbm(smearWp * 1.15) * 0.65 + lNoise(smearWp * 2.8) * 0.35;
        float darkSoil   = smoothstep(0.56, 0.86, lFbm(smearWp * 0.18 + vec2(-4.6, 7.1)));
        float blackPatch = smoothstep(0.66, 0.90, lFbm(smearWp * 0.28 - vec2(9.1, -3.5)));
        float cloverPatch = smoothstep(0.58, 0.84, lFbm(smearWp * 0.22 - vec2(2.7, 5.3)));

        // Слой чёткой шероховатости: мелкие песчинки, камешки и зернистая фактура почвы вместо мыла
        float crispGrit1 = lNoise(wp * 11.5);
        float crispGrit2 = lNoise(wp * 29.0 + vec2(3.7, -5.1));
        float gritRelief = (crispGrit1 * 0.55 + crispGrit2 * 0.45) - 0.5;

        sand *= (0.88 + roughMacro * 0.16 + roughFine * 0.12 + gritRelief * 0.34);
        sand = mix(sand, vec3(0.18, 0.15, 0.11), darkSoil * 0.65);
        sand = mix(sand, vec3(0.035, 0.035, 0.040), blackPatch * 0.72);

        grass *= (0.86 + roughMacro * 0.18 + roughFine * 0.14 + gritRelief * 0.38);
        grass = mix(grass, vec3(0.055, 0.185, 0.048), cloverPatch * 0.58);
        grass = mix(grass, vec3(0.045, 0.055, 0.035), darkSoil * 0.62);
        grass = mix(grass, vec3(0.018, 0.020, 0.022), blackPatch * 0.68);

        // Затемняем горы и усиливаем эффектные чёрные расколы-тени
        rock *= 0.78;
        rock = mix(rock, vec3(0.001, 0.001, 0.002), clamp(splitCore * 1.15, 0.0, 0.98));

        // Широкие плавные градиентные переходы между песком, травой и тёмным основанием гор
        float sandToGrass = smoothstep(1.1, 3.8, h + (n1 - 0.5) * 1.25);
        float grassToRock = smoothstep(6.2, 13.5, h + (n2 - 0.5) * 2.8);
        vec3 baseBlend = mix(sand, grass, sandToGrass);
        diffuseColor.rgb = mix(baseBlend, rock, grassToRock);
      `);
    };
    const mesh = new THREE.Mesh(plane, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  window.WORLD_COLLIDERS = [];
  function buildStaticRocks(scene) {
    window.WORLD_COLLIDERS.length = 0;

    const rockGeo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const asymX = vx * (1.20 + 0.24 * Math.sin(vy * 2.1 + vz * 1.7));
      const asymZ = vz * (1.15 + 0.26 * Math.cos(vx * 1.9 - vy * 2.3));
      const asymY = vy * (vy > 0 ? 0.76 : 0.58);
      const ridge = (1.0 - Math.abs(fbm(vx * 2.4 + vy * 1.6, vz * 2.4 - vy * 1.4, 3))) * 0.24;
      const macro = fbm(vx * 1.9 + vy * 1.5, vz * 1.9 - vy * 1.3, 4) * 0.22;
      const scaleN = 0.74 + ridge + macro;
      pos.setXYZ(i, asymX * scaleN, asymY * scaleN, asymZ * scaleN);
    }
    rockGeo.computeVertexNormals();

    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.04 });
    rockMat.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying vec3 vRockWorld; varying vec3 vRockNorm; varying float vLocalY;\n` +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vLocalY = position.y;
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vRockWorld = (modelMatrix * wp).xyz;
          vRockNorm = normalize(mat3(modelMatrix) * objectNormal);
        `);
      shader.fragmentShader = `
        varying vec3 vRockWorld; varying vec3 vRockNorm; varying float vLocalY;
        float rHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float rNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), u.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float rFbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * rNoise(p); p *= 2.08; a *= 0.5; }
          return v;
        }
        float rSplit(vec2 p) {
          float w = rFbm(p * 1.4);
          float d = min(abs(fract(p.x * 0.55 + p.y * 0.42 + w * 1.4) - 0.5), abs(fract(p.x * 0.38 - p.y * 0.61 - w * 1.3) - 0.5)) * 2.0;
          return 1.0 - smoothstep(0.008, 0.028, d);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 rp = vRockWorld.xz + vRockWorld.y * 0.65;
        float tone1 = rFbm(rp * 0.45), tone2 = rFbm(rp * 1.25 - vec2(3.4, 5.1));
        float brown = rFbm(rp * 0.35 + vec2(7.1, -2.9)), grain = rNoise(rp * 7.5);
        float crack = rSplit(rp * 0.48) * smoothstep(0.25, 0.75, tone1);

        vec3 col = mix(vec3(0.032, 0.035, 0.040), vec3(0.165, 0.172, 0.182), smoothstep(0.16, 0.84, tone1));
        col = mix(col, vec3(0.245, 0.252, 0.264), smoothstep(0.45, 0.88, tone2) * 0.65);
        col = mix(col, vec3(0.125, 0.082, 0.054), smoothstep(0.42, 0.82, brown) * 0.48);

        float lit = clamp(dot(normalize(vRockNorm), normalize(vec3(220.0, 290.0, 190.0))), 0.0, 1.0);
        col *= mix(0.32, 1.18, lit * 0.8 + grain * 0.2) * mix(0.32, 1.04, smoothstep(-0.6, 0.4, vLocalY)) * (0.80 + grain * 0.30);
        col = mix(col, vec3(0.004, 0.004, 0.006), crack * 0.92);
        diffuseColor.rgb *= col;
      `);
    };

    const MAX_ROCKS = 4500;
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, MAX_ROCKS);
    inst.castShadow = true; inst.receiveShadow = true;
    const dummy = new THREE.Object3D(), tint = new THREE.Color();
    let count = 0;

    for (let i = 0; i < 290000 && count < MAX_ROCKS; i++) {
      const angle = hash2D(i * 1.37, 2.91) * Math.PI * 2;
      const dist = 485 + Math.sqrt(hash2D(i * 2.13, 5.17)) * (window.ISLAND_RADIUS - 520);
      const x = Math.cos(angle) * dist, z = Math.sin(angle) * dist;
      const y = window.getTerrainHeight(x, z);
      if (y < 8.5 || y > 46.0) continue;

      const shapeRoll = hash2D(i, 9.4);
      let sx, sy, sz;
      if (shapeRoll < 0.48) {
        // Широкие плоские скальные плиты слоями у подножия
        const sc = 1.75 + hash2D(i, 3.3) * 2.6;
        sx = sc * (1.05 + hash2D(i, 6.1) * 0.50); sy = sc * (0.34 + hash2D(i, 7.2) * 0.16); sz = sc * (1.05 + hash2D(i, 8.3) * 0.50);
      } else if (shapeRoll < 0.86) {
        // Крупные угловатые валуны
        const sc = 1.45 + hash2D(i, 3.3) * 2.4;
        sx = sc * (0.88 + hash2D(i, 6.1) * 0.40); sy = sc * (0.68 + hash2D(i, 7.2) * 0.42); sz = sc * (0.88 + hash2D(i, 8.3) * 0.40);
      } else {
        // Немного мелких камней рядом с валунами (14% вместо 30%)
        const sc = 0.48 + hash2D(i, 3.3) * 0.75;
        sx = sc * (0.85 + hash2D(i, 6.1) * 0.45); sy = sc * (0.42 + hash2D(i, 7.2) * 0.35); sz = sc * (0.85 + hash2D(i, 8.3) * 0.45);
      }

      const rad = Math.max(sx, sz) * 0.85;
      const hN = window.getTerrainHeight(x, z - rad), hS = window.getTerrainHeight(x, z + rad);
      const hE = window.getTerrainHeight(x + rad, z), hW = window.getTerrainHeight(x - rad, z);
      const minEdgeY = Math.min(hN, hS, hE, hW), maxEdgeY = Math.max(hN, hS, hE, hW);
      if (maxEdgeY - minEdgeY > Math.max(2.65, sy * 2.45)) continue;

      const tiltX = Math.atan2(hS - hN, rad * 2) * 0.55, tiltZ = -Math.atan2(hE - hW, rad * 2) * 0.55;
      const centerY = minEdgeY - sy * 0.18;
      const baseTopY = centerY + sy * 0.84;

      dummy.position.set(x, centerY, z);
      dummy.rotation.set(tiltX, hash2D(i, 5.4) * 6.28, tiltZ);
      dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      inst.setMatrixAt(count, dummy.matrix);

      if (Math.max(sx, sz) > 0.85) window.WORLD_COLLIDERS.push({ x, z, r: Math.max(sx, sz) * 1.12, topY: baseTopY });
      const shade = 0.76 + hash2D(i, 15.2) * 0.34;
      tint.setRGB(shade, shade * 0.94, shade * 0.88); inst.setColorAt(count, tint);
      count++;
    }
    inst.count = count; inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.matrixAutoUpdate = false; inst.updateMatrix(); scene.add(inst);
    const MAX_BOULDERS = 1100;
    const bInst = new THREE.InstancedMesh(rockGeo, rockMat, MAX_BOULDERS);
    bInst.castShadow = true; bInst.receiveShadow = true;
    let bCount = 0, baseLen = window.WORLD_COLLIDERS.length;
    for (let i = 0; i < baseLen && bCount < MAX_BOULDERS; i++) {
      const sup = window.WORLD_COLLIDERS[i];
      if (!sup || sup.r < 1.45 || hash2D(i * 3.17, 7.41) < 0.24) continue;
      const sc = 1.6 + hash2D(i * 2.71, 8.13) * 2.2;
      const bsx = sc * 1.05, bsy = sc * 0.85, bsz = sc * 0.98;
      const bCenterY = sup.topY + bsy * 0.35, bTopY = bCenterY + bsy * 0.88;
      dummy.position.set(sup.x, bCenterY, sup.z);
      dummy.rotation.set((hash2D(i, 16.1) - 0.5) * 0.25, hash2D(i, 18.3) * 6.28, (hash2D(i, 20.5) - 0.5) * 0.25);
      dummy.scale.set(bsx, bsy, bsz); dummy.updateMatrix();
      bInst.setMatrixAt(bCount, dummy.matrix);
      window.WORLD_COLLIDERS.push({ x: sup.x, z: sup.z, r: Math.max(bsx, bsz) * 1.12, topY: bTopY });
      const bShade = 0.72 + hash2D(i, 22.8) * 0.34;
      tint.setRGB(bShade, bShade * 0.93, bShade * 0.87); bInst.setColorAt(bCount, tint);
      bCount++;
    }
    bInst.count = bCount; bInst.instanceMatrix.needsUpdate = true;
    if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
    bInst.matrixAutoUpdate = false; bInst.updateMatrix(); scene.add(bInst);

    // Мелкие серые и тёмно-серые камни от подножия до середины гор (y = 7.5..58м, без вершин), впивающиеся в склон
    const MAX_SCREE = 1200;
    const screeInst = new THREE.InstancedMesh(rockGeo, rockMat, MAX_SCREE);
    screeInst.castShadow = false; screeInst.receiveShadow = true;
    let scCount = 0;

    for (let i = 0; i < 240000 && scCount < MAX_SCREE; i++) {
      const angle = hash2D(i * 1.61, 3.83) * Math.PI * 2;
      const dist = 482 + Math.sqrt(hash2D(i * 2.47, 6.19)) * (window.ISLAND_RADIUS - 505);
      const x = Math.cos(angle) * dist, z = Math.sin(angle) * dist;
      const y = window.getTerrainHeight(x, z);
      // Строго от подножия до середины высоты гор (на вершины > 58м не забрасываем)
      if (y < 7.5 || y > 58.0) continue;

      const sc = 0.28 + Math.pow(hash2D(i, 4.7), 1.3) * 0.85;
      const sx = sc * (0.85 + hash2D(i, 6.2) * 0.55);
      const sy = sc * (0.45 + hash2D(i, 7.3) * 0.42);
      const sz = sc * (0.85 + hash2D(i, 8.4) * 0.55);

      // Вычисляем наклон склона горы, чтобы мелкий камень впивался в склон и лежал по уклону
      const hN = window.getTerrainHeight(x, z - 0.8), hS = window.getTerrainHeight(x, z + 0.8);
      const hE = window.getTerrainHeight(x + 0.8, z), hW = window.getTerrainHeight(x - 0.8, z);
      const tiltX = Math.atan2(hS - hN, 1.6) * 0.82;
      const tiltZ = -Math.atan2(hE - hW, 1.6) * 0.82;

      // Глубоко втапливаем в породу (y - sy * 0.42), чтобы каждый камень сидел в горе как влитой
      dummy.position.set(x, y - sy * 0.42, z);
      dummy.rotation.set(tiltX, hash2D(i, 5.9) * 6.28, tiltZ);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      screeInst.setMatrixAt(scCount, dummy.matrix);

      const sTone = 0.52 + hash2D(i, 12.6) * 0.68;
      tint.setRGB(sTone * 0.96, sTone * 0.98, sTone * 1.03);
      screeInst.setColorAt(scCount, tint);
      scCount++;
    }
    screeInst.count = scCount; screeInst.instanceMatrix.needsUpdate = true;
    if (screeInst.instanceColor) screeInst.instanceColor.needsUpdate = true;
    screeInst.matrixAutoUpdate = false; screeInst.updateMatrix(); scene.add(screeInst);

    const CELL = 16, grid = new Map();
    for (let i = 0; i < window.WORLD_COLLIDERS.length; i++) {
      const c = window.WORLD_COLLIDERS[i], key = Math.floor(c.x / CELL) + '_' + Math.floor(c.z / CELL);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(c);
    }
    window.DYNAMIC_COLLIDERS = window.DYNAMIC_COLLIDERS || [];
    window.registerDynamicCollider = function(c) {
      window.DYNAMIC_COLLIDERS.push(c);
      if (Array.isArray(window.WORLD_COLLIDERS)) window.WORLD_COLLIDERS.push(c);
      return c;
    };
    window.removeDynamicCollider = function(c) {
      const di = window.DYNAMIC_COLLIDERS.indexOf(c);
      if (di !== -1) window.DYNAMIC_COLLIDERS.splice(di, 1);
      if (Array.isArray(window.WORLD_COLLIDERS)) {
        const wi = window.WORLD_COLLIDERS.indexOf(c);
        if (wi !== -1) window.WORLD_COLLIDERS.splice(wi, 1);
      }
    };
    window.getNearbyColliders = function(px, pz) {
      const gx = Math.floor(px / CELL), gz = Math.floor(pz / CELL), res = [];
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const list = grid.get((gx + dx) + '_' + (gz + dz));
        if (list) for (let k = 0; k < list.length; k++) res.push(list[k]);
      }
      for (let i = 0; i < window.DYNAMIC_COLLIDERS.length; i++) {
        const dc = window.DYNAMIC_COLLIDERS[i];
        if (Math.abs(dc.x - px) < 28 && Math.abs(dc.z - pz) < 28) res.push(dc);
      }
      return res;
    };
  }

  function buildStaticGrassAndDetails(scene) {
    // Тонкий изящный колосок травы
    const bladeGeo = new THREE.ConeGeometry(0.022, 0.48, 3);
    bladeGeo.translate(0, 0.24, 0);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b7a28, roughness: 0.82 });
    const MAX_BLADES = 26000;
    const inst = new THREE.InstancedMesh(bladeGeo, grassMat, MAX_BLADES);
    const dummy = new THREE.Object3D(), tint = new THREE.Color();
    let count = 0;

    // Спавним пучками по 5–8 тонких колосков в каждом пучке
    for (let c = 0; c < 12000 && count < MAX_BLADES - 8; c++) {
      const a = hash2D(c * 1.9, 4.1) * Math.PI * 2, d = Math.sqrt(hash2D(c * 3.1, 7.7)) * 780;
      const cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = window.getTerrainHeight(cx, cz);
      if (cy < 2.2 || cy > 11.2) continue;

      const tuftSize = 5 + Math.floor(hash2D(c, 2.3) * 4);
      const isTallTuft = hash2D(c, 5.7) > 0.65;
      for (let b = 0; b < tuftSize && count < MAX_BLADES; b++) {
        const ang = (b / tuftSize) * 6.28 + hash2D(c + b, 1.1);
        const rad = 0.04 + hash2D(c + b, 3.2) * 0.18;
        const bx = cx + Math.cos(ang) * rad, bz = cz + Math.sin(ang) * rad;
        const by = window.getTerrainHeight(bx, bz);

        dummy.position.set(bx, by - 0.03, bz);
        // Колоски расходятся веером из центра пучка
        dummy.rotation.set(Math.sin(ang) * 0.22, hash2D(c + b, 4.5) * 6.28, -Math.cos(ang) * 0.22);
        const hScale = (isTallTuft ? 0.85 : 0.42) + hash2D(c + b, 8.9) * 0.45;
        dummy.scale.set(0.85, hScale, 0.85);
        dummy.updateMatrix();
        inst.setMatrixAt(count, dummy.matrix);

        tint.setHSL(0.25 + (hash2D(c + b, 9.1) - 0.5) * 0.05, 0.58, 0.22 + hash2D(c + b, 9.2) * 0.16);
        inst.setColorAt(count, tint);
        count++;
      }
    }
    inst.count = count; inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.matrixAutoUpdate = false; inst.updateMatrix(); scene.add(inst);

    // 1. Богатая россыпь мелкой разноцветной гальки под ногами по всей суше (38 000 шт., 1 Draw Call)
    const pebGeo = new THREE.DodecahedronGeometry(0.088, 0);
    const pebMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.12 });
    const PEB_MAX = 6500;
    const pebInst = new THREE.InstancedMesh(pebGeo, pebMat, PEB_MAX);
    pebInst.receiveShadow = true;
    const PEB_PALETTE = [
      0xa3abb5, 0xbcc3cc, // светло-серые
      0x525861, 0x686f7a, // тёмно-серые
      0x262a30, 0x343940, // чёрно-серые
      0x2b2019, 0x3b2c22, // чёрно-коричневые
      0x63574c, 0x7a6c5e  // коричнево-серые
    ];
    let pebCnt = 0;
    for (let i = 0; i < 85000 && pebCnt < PEB_MAX; i++) {
      const a = hash2D(i * 2.17, 6.13) * 6.283;
      const d = Math.sqrt(hash2D(i * 1.43, 8.29)) * 995;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z);
      if (y < -0.15 || y > 16.0) continue;
      dummy.position.set(x, y + 0.008, z);
      dummy.rotation.set(hash2D(i, 1.4) * 3.1, hash2D(i, 2.5) * 6.2, hash2D(i, 3.6) * 3.1);
      const s = 0.38 + Math.pow(hash2D(i, 4.7), 1.4) * 1.45;
      dummy.scale.set(s * (0.95 + hash2D(i, 7.1) * 0.45), s * 0.46, s * (0.95 + hash2D(i, 8.3) * 0.45));
      dummy.updateMatrix();
      pebInst.setMatrixAt(pebCnt, dummy.matrix);

      const rCol = hash2D(i, 5.8);
      if (rCol > 0.965) {
        // Редкая тёмно-золотая галька (~3.5%)
        tint.setHex(rCol > 0.982 ? 0xb88e28 : 0x96721e);
      } else {
        const idx = Math.floor(rCol * PEB_PALETTE.length) % PEB_PALETTE.length;
        tint.setHex(PEB_PALETTE[idx]);
      }
      pebInst.setColorAt(pebCnt, tint);
      pebCnt++;
    }
    pebInst.count = pebCnt; pebInst.instanceMatrix.needsUpdate = true;
    if (pebInst.instanceColor) pebInst.instanceColor.needsUpdate = true;
    pebInst.matrixAutoUpdate = false; pebInst.updateMatrix(); scene.add(pebInst);

    // 2. Упавшие веточки и выступающие корни на земле
    const twigGeo = new THREE.CylinderGeometry(0.014, 0.024, 0.68, 5);
    twigGeo.rotateZ(Math.PI / 2);
    const twigMat = new THREE.MeshStandardMaterial({ color: 0x4a321f, roughness: 0.95 });
    const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, 2800);
    let twigCnt = 0;
    for (let i = 0; i < 16000 && twigCnt < 2800; i++) {
      const a = hash2D(i * 3.11, 2.71) * 6.283, d = Math.sqrt(hash2D(i * 1.87, 5.39)) * 840;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z);
      if (y < 1.8 || y > 12.0) continue;
      dummy.position.set(x, y + 0.012, z);
      dummy.rotation.set((hash2D(i, 7.1) - 0.5) * 0.25, hash2D(i, 8.2) * 6.28, (hash2D(i, 9.3) - 0.5) * 0.22);
      const ts = 0.65 + hash2D(i, 4.1) * 1.15;
      dummy.scale.set(ts, ts * (0.8 + hash2D(i, 6.2) * 0.6), ts);
      dummy.updateMatrix();
      twigInst.setMatrixAt(twigCnt, dummy.matrix);
      const bShade = 0.68 + hash2D(i, 3.9) * 0.45;
      tint.setRGB(bShade, bShade * 0.88, bShade * 0.78);
      twigInst.setColorAt(twigCnt, tint);
      twigCnt++;
    }
    twigInst.count = twigCnt; twigInst.instanceMatrix.needsUpdate = true;
    if (twigInst.instanceColor) twigInst.instanceColor.needsUpdate = true;
    twigInst.matrixAutoUpdate = false; twigInst.updateMatrix(); scene.add(twigInst);

    // 3. Опавшие листики и мелкие клеверочки по траве
    const leafGeo = new THREE.CircleGeometry(0.055, 5);
    leafGeo.rotateX(-Math.PI / 2);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, 6500);
    let leafCnt = 0;
    for (let i = 0; i < 24000 && leafCnt < 6500; i++) {
      const a = hash2D(i * 4.13, 1.93) * 6.283, d = Math.sqrt(hash2D(i * 2.29, 7.11)) * 820;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z);
      if (y < 2.0 || y > 11.5) continue;
      const isCloverFlower = hash2D(i, 8.8) > 0.72;
      dummy.position.set(x, y + (isCloverFlower ? 0.08 : 0.015), z);
      dummy.rotation.set((hash2D(i, 1.7) - 0.5) * 0.35, hash2D(i, 2.8) * 6.28, (hash2D(i, 3.9) - 0.5) * 0.35);
      dummy.scale.setScalar(isCloverFlower ? 0.85 : (0.65 + hash2D(i, 5.1) * 0.85));
      dummy.updateMatrix();
      leafInst.setMatrixAt(leafCnt, dummy.matrix);
      if (isCloverFlower) {
        // Соцветия клевера (нежно-розовые и кремово-белые)
        if (hash2D(i, 9.9) > 0.45) tint.setRGB(0.88, 0.56, 0.72);
        else tint.setRGB(0.92, 0.90, 0.82);
      } else {
        // Опавшие листья и листики клевера (изумрудные, золотисто-охристые, бурые)
        const rCol = hash2D(i, 6.4);
        if (rCol < 0.45) tint.setRGB(0.14, 0.38, 0.12);
        else if (rCol < 0.78) tint.setRGB(0.46, 0.32, 0.11);
        else tint.setRGB(0.32, 0.18, 0.09);
      }
      leafInst.setColorAt(leafCnt, tint);
      leafCnt++;
    }
    leafInst.count = leafCnt; leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafInst.matrixAutoUpdate = false; leafInst.updateMatrix(); scene.add(leafInst);
  }

  function buildOcean(scene) {
    const geo = new THREE.PlaneGeometry(14000, 14000, 160, 160);
    geo.rotateX(-Math.PI / 2);

    const waterUniforms = { uTime: { value: 0 }, uRadius: { value: window.ISLAND_RADIUS } };
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.09,
      metalness: 0.38,
      transparent: true,
      depthWrite: false
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms.uTime;
      shader.uniforms.uRadius = waterUniforms.uRadius;
      shader.vertexShader = `varying vec3 vWaterPos;\n` + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
      shader.fragmentShader = `
        uniform float uTime; uniform float uRadius;
        varying vec3 vWaterPos;
        float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float wNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float wFbm(vec2 p) {
          float v = 0.0, a = 0.5;
          mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 4; i++) { v += a * wNoise(p); p = rot * p * 2.04; a *= 0.5; }
          return v;
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 wp = vWaterPos.xz;
        float coastWarp = (wFbm(wp * 0.0036) - 0.5) * 230.0 + (wFbm(wp * 0.011) - 0.5) * 65.0;
        float effR = length(wp) + coastWarp;
        float distFromShore = effR - (uRadius - 92.0);

        // Многослойные разнонаправленные волны океана без регулярных полос
        vec2 flow1 = wp * 0.055 + vec2(uTime * 0.38, -uTime * 0.29);
        vec2 flow2 = wp * 0.140 + vec2(-uTime * 0.45, uTime * 0.52);
        vec2 warp  = vec2(wFbm(flow1), wFbm(flow2)) * 2.4;

        float waveH1 = wFbm(wp * 0.09 + warp + vec2(uTime * 0.32, uTime * 0.21));
        float waveH2 = wFbm(wp * 0.26 - warp * 0.7 - vec2(uTime * 0.48, -uTime * 0.36));
        float microRipple = wNoise(wp * 0.95 + vec2(uTime * 0.9, uTime * 0.7));
        float surfaceH = waveH1 * 0.52 + waveH2 * 0.34 + microRipple * 0.14;

        // Попиксельная нормаль волн для живых солнечных бликов и глубины
        float eps = 0.45;
        float hX = wFbm((wp + vec2(eps, 0.0)) * 0.14 + warp) - wFbm((wp - vec2(eps, 0.0)) * 0.14 + warp);
        float hZ = wFbm((wp + vec2(0.0, eps)) * 0.14 + warp) - wFbm((wp - vec2(0.0, eps)) * 0.14 + warp);
        vec3 wNorm = normalize(vec3(-hX * 2.2, 1.0, -hZ * 2.2));
        vec3 sunDir = normalize(vec3(0.55, 0.72, 0.42));
        float sunSpec = pow(max(0.0, dot(reflect(-sunDir, wNorm), vec3(0.0, 0.85, 0.52))), 28.0);
        float crestLight = smoothstep(0.45, 0.85, surfaceH);

        // Чистый голубой цвет у берега (без белёсости) и невидимый дальний переход глубины
        float depthT = smoothstep(-12.0, 155.0, distFromShore + (waveH1 - 0.5) * 38.0);
        vec3 clearBlueShore = vec3(0.06, 0.54, 0.82);
        vec3 midAzureBlue   = vec3(0.04, 0.41, 0.70);
        vec3 deepOceanBlue  = vec3(0.025, 0.28, 0.55);

        vec3 waterCol = mix(clearBlueShore, midAzureBlue, smoothstep(0.0, 0.45, depthT));
        waterCol = mix(waterCol, deepOceanBlue, smoothstep(0.30, 1.0, depthT));
        waterCol += vec3(0.03, 0.11, 0.16) * (crestLight - 0.35);
        waterCol += vec3(0.92, 0.97, 1.0) * sunSpec * 0.42;

        // Эффект прилива и отлива + кружевная пенка волн, бегущих издали к ногам персонажа
        float tideShift = sin(uTime * 0.35) * 6.5;
        float shoreRel = distFromShore + tideShift;
        float swashPhase = sin(shoreRel * 0.22 + uTime * 2.4 + waveH1 * 3.8) * 0.5 + 0.5;
        float foamLace = wFbm(wp * 0.55 + warp * 1.4);
        float shoreBand = smoothstep(-12.0, 3.0, shoreRel) * (1.0 - smoothstep(3.0, 36.0, shoreRel));
        float foamMask = shoreBand * smoothstep(0.52, 0.86, swashPhase * 0.62 + foamLace * 0.58);
        float edgeKiss = exp(-abs(shoreRel) * 0.28) * smoothstep(0.45, 0.80, foamLace);

        float totalFoam = clamp(foamMask * 0.72 + edgeKiss * 0.80, 0.0, 1.0);
        waterCol = mix(waterCol, vec3(0.92, 0.98, 1.0), totalFoam * 0.72);

        float horizonFade = 1.0 - smoothstep(2800.0, 6600.0, effR);
        // Сверхплавный оптический вход воды (56 метров градиента от 0.0) без единого видимого контура стыка
        float entryAlpha = smoothstep(2.0, 58.0, shoreRel + (waveH1 - 0.5) * 14.0);
        if (entryAlpha <= 0.002) discard;
        float smoothEntry = pow(entryAlpha, 2.4);
        float alpha = smoothEntry * mix(0.22, 0.995, smoothstep(0.0, 1.0, depthT)) * horizonFade;

        diffuseColor.rgb = waterCol;
        diffuseColor.a = clamp(alpha + totalFoam * 0.16 * pow(entryAlpha, 2.2), 0.0, 0.98);
      `);
    };

    const ocean = new THREE.Mesh(geo, mat);
    ocean.position.y = window.WATER_LEVEL;
    scene.add(ocean);

    const pos = geo.attributes.position;
    const baseX = new Float32Array(pos.count), baseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { baseX[i] = pos.getX(i); baseZ[i] = pos.getZ(i); }

    return {
      update(t) {
        waterUniforms.uTime.value = t;
        ocean.position.y = window.WATER_LEVEL + Math.sin(t * 0.35) * 0.16;
        for (let i = 0; i < pos.count; i++) {
          const d = Math.hypot(baseX[i], baseZ[i]);
          if (d < 2400) {
            const swellIn = Math.sin(d * 0.065 + t * 2.2) * 0.14;
            const crossW  = Math.cos(baseX[i] * 0.028 - baseZ[i] * 0.032 + t * 1.5) * 0.08;
            pos.setY(i, swellIn + crossW);
          }
        }
        pos.needsUpdate = true;
      }
    };
  }

  function buildMarineLife(scene) {
    // 1. Миниатюрные 3D-ракушки (5-9 см, соразмерные ступне героя) на прозрачном мелководье (2 400 шт.)
    const shellGeo = new THREE.ConeGeometry(0.042, 0.065, 6);
    shellGeo.rotateX(Math.PI / 2);
    shellGeo.scale(1.25, 0.42, 1.0);
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.40, metalness: 0.14 });
    const shellInst = new THREE.InstancedMesh(shellGeo, shellMat, 2400);
    const dummy = new THREE.Object3D(), tint = new THREE.Color();
    let sCnt = 0;

    for (let i = 0; i < 32000 && sCnt < 2400; i++) {
      const a = hash2D(i * 1.93, 5.41) * 6.283;
      const d = (window.ISLAND_RADIUS - 135) + hash2D(i * 2.77, 3.19) * 145;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const y = window.getTerrainHeight(x, z);
      if (y < -1.45 || y > -0.05) continue;

      dummy.position.set(x, y + 0.01, z);
      dummy.rotation.set((hash2D(i, 1.2) - 0.5) * 0.25, hash2D(i, 2.3) * 6.28, (hash2D(i, 3.4) - 0.5) * 0.25);
      dummy.scale.setScalar(0.65 + hash2D(i, 4.5) * 0.85);
      dummy.updateMatrix();
      shellInst.setMatrixAt(sCnt, dummy.matrix);

      const pal = hash2D(i, 6.7);
      if (pal < 0.38) tint.setRGB(0.95, 0.88, 0.78);
      else if (pal < 0.72) tint.setRGB(0.92, 0.68, 0.64);
      else tint.setRGB(0.76, 0.74, 0.82);
      shellInst.setColorAt(sCnt, tint);
      sCnt++;
    }
    shellInst.count = sCnt; shellInst.instanceMatrix.needsUpdate = true;
    if (shellInst.instanceColor) shellInst.instanceColor.needsUpdate = true;
    shellInst.matrixAutoUpdate = false; shellInst.updateMatrix();
    scene.add(shellInst);

    // 2. Мелкие рыбки-мальки (8-14 см) стайками в прозрачной воде у берега (420 рыбок)
    const fishGeo = new THREE.ConeGeometry(0.018, 0.11, 4);
    fishGeo.rotateX(Math.PI / 2);
    fishGeo.scale(0.55, 1.0, 1.0);
    const fishMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.45 });
    const FISH_COUNT = 420;
    const fishInst = new THREE.InstancedMesh(fishGeo, fishMat, FISH_COUNT);
    const schools = [];

    for (let s = 0; s < 42; s++) {
      schools.push({
        baseAngle: (s / 42) * 6.283 + hash2D(s, 1.7) * 0.12,
        radius: window.ISLAND_RADIUS - 62 + (hash2D(s, 3.3) - 0.5) * 26,
        speed: (0.008 + hash2D(s, 5.1) * 0.010) * (s % 2 === 0 ? 1 : -1),
        phase: hash2D(s, 7.9) * 6.28
      });
    }
    for (let f = 0; f < FISH_COUNT; f++) {
      const cRoll = hash2D(f, 9.1);
      if (cRoll < 0.45) tint.setRGB(0.24, 0.66, 0.90);
      else if (cRoll < 0.80) tint.setRGB(0.90, 0.62, 0.22);
      else tint.setRGB(0.76, 0.85, 0.92);
      fishInst.setColorAt(f, tint);
    }
    if (fishInst.instanceColor) fishInst.instanceColor.needsUpdate = true;
    scene.add(fishInst);

    return {
      update(t) {
        for (let f = 0; f < FISH_COUNT; f++) {
          const sc = schools[f % 42];
          const mIdx = Math.floor(f / 42);
          const ang = sc.baseAngle + t * sc.speed + Math.sin(t * 0.8 + sc.phase + mIdx) * 0.006;
          const rad = sc.radius + Math.cos(t * 1.1 + mIdx * 1.7) * 1.4 + (mIdx - 5) * 0.22;
          const fx = Math.cos(ang) * rad, fz = Math.sin(ang) * rad;
          const groundY = window.getTerrainHeight(fx, fz);
          const fy = Math.min(window.WATER_LEVEL - 0.16, Math.max(groundY + 0.10, window.WATER_LEVEL - 0.36));

          dummy.position.set(fx, fy, fz);
          const dirSign = sc.speed >= 0 ? 1 : -1;
          dummy.rotation.set(0, -ang + (dirSign > 0 ? 0 : Math.PI) + Math.sin(t * 12.0 + f * 1.9) * 0.24, 0);
          dummy.scale.setScalar(0.70 + (f % 4) * 0.14);
          dummy.updateMatrix();
          fishInst.setMatrixAt(f, dummy.matrix);
        }
        fishInst.instanceMatrix.needsUpdate = true;
      }
    };
  }

  window.initFixedWorld = function(scene) {
    const islandMesh = buildStaticIsland(scene);
    buildStaticRocks(scene);
    buildStaticGrassAndDetails(scene);
    const ocean = buildOcean(scene);
    const marine = buildMarineLife(scene);
    return {
      islandMesh,
      WATER_LEVEL: window.WATER_LEVEL,
      updateOcean(t) { ocean.update(t); marine.update(t); }
    };
  };
})();
























