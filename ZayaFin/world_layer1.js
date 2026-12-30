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
                float neonSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
        float neonChar(int ch, vec2 u) {
          float d = 9.0;
          if (ch == 0) { d = min(neonSeg(u, vec2(-0.35, 0.5), vec2(0.0, -0.5)), neonSeg(u, vec2(0.35, 0.5), vec2(0.0, -0.5))); }
          else if (ch == 1) { d = min(neonSeg(u, vec2(-0.32, -0.5), vec2(-0.32, 0.5)), min(neonSeg(u, vec2(-0.32, 0.5), vec2(0.32, -0.5)), neonSeg(u, vec2(0.32, -0.5), vec2(0.32, 0.5)))); }
          else if (ch == 2) { d = min(neonSeg(u, vec2(0.0, -0.5), vec2(0.0, 0.5)), min(neonSeg(u, vec2(-0.22, 0.5), vec2(0.22, 0.5)), neonSeg(u, vec2(-0.22, -0.5), vec2(0.22, -0.5)))); }
          else if (ch == 3) { d = min(neonSeg(u, vec2(-0.28, -0.5), vec2(-0.28, 0.5)), min(neonSeg(u, vec2(-0.28, 0.0), vec2(0.32, 0.5)), neonSeg(u, vec2(-0.28, 0.0), vec2(0.32, -0.5)))); }
          else if (ch == 4) { d = min(neonSeg(u, vec2(-0.36, -0.5), vec2(-0.36, 0.5)), min(neonSeg(u, vec2(-0.36, 0.5), vec2(0.0, 0.05)), min(neonSeg(u, vec2(0.36, 0.5), vec2(0.0, 0.05)), neonSeg(u, vec2(0.36, -0.5), vec2(0.36, 0.5))))); }
          else if (ch == 5) { d = min(min(neonSeg(u, vec2(0.30, 0.45), vec2(-0.26, 0.45)), neonSeg(u, vec2(-0.26, 0.45), vec2(-0.26, 0.0))), min(neonSeg(u, vec2(-0.26, 0.0), vec2(0.26, 0.0)), min(neonSeg(u, vec2(0.26, 0.0), vec2(0.26, -0.45)), neonSeg(u, vec2(0.26, -0.45), vec2(-0.30, -0.45))))); }
          else if (ch == 6) { d = min(min(neonSeg(u, vec2(0.30, 0.45), vec2(-0.30, 0.45)), neonSeg(u, vec2(-0.30, 0.45), vec2(-0.30, -0.45))), min(neonSeg(u, vec2(-0.30, -0.45), vec2(0.30, -0.45)), min(neonSeg(u, vec2(0.30, -0.45), vec2(0.30, 0.0)), neonSeg(u, vec2(0.02, 0.0), vec2(0.30, 0.0))))); }
          else if (ch == 7) { d = min(neonSeg(u, vec2(-0.34, -0.5), vec2(0.0, 0.5)), min(neonSeg(u, vec2(0.34, -0.5), vec2(0.0, 0.5)), neonSeg(u, vec2(-0.19, -0.05), vec2(0.19, -0.05)))); }
          else if (ch == 8) { d = min(min(neonSeg(u, vec2(-0.28, -0.5), vec2(-0.28, 0.5)), neonSeg(u, vec2(-0.28, 0.5), vec2(0.28, 0.5))), min(neonSeg(u, vec2(-0.28, 0.0), vec2(0.20, 0.0)), neonSeg(u, vec2(-0.28, -0.5), vec2(0.28, -0.5)))); }
          else if (ch == 9) { d = min(neonSeg(u, vec2(-0.30, -0.5), vec2(-0.30, 0.5)), min(neonSeg(u, vec2(0.30, -0.5), vec2(0.30, 0.5)), neonSeg(u, vec2(-0.30, 0.0), vec2(0.30, 0.0)))); }
          else if (ch == 10) { d = min(neonSeg(u, vec2(-0.34, 0.5), vec2(0.34, 0.5)), neonSeg(u, vec2(0.0, -0.5), vec2(0.0, 0.5))); }
          else if (ch == 11) { d = min(min(neonSeg(u, vec2(-0.28, -0.5), vec2(-0.28, 0.5)), neonSeg(u, vec2(-0.28, 0.5), vec2(0.26, 0.5))), min(neonSeg(u, vec2(0.26, 0.5), vec2(0.26, 0.02)), neonSeg(u, vec2(0.26, 0.02), vec2(-0.28, 0.02)))); }
          else if (ch == 12) { d = min(min(neonSeg(u, vec2(-0.28, 0.5), vec2(0.28, 0.5)), neonSeg(u, vec2(-0.28, -0.5), vec2(0.28, -0.5))), min(neonSeg(u, vec2(-0.28, 0.5), vec2(-0.28, -0.5)), neonSeg(u, vec2(0.28, 0.5), vec2(0.28, -0.5)))); }
          else if (ch == 13) { d = min(neonSeg(u, vec2(-0.28, -0.5), vec2(-0.28, 0.5)), neonSeg(u, vec2(-0.28, 0.02), vec2(0.26, 0.02))); }
          else if (ch == 14) { d = neonSeg(u, vec2(-0.28, -0.5), vec2(0.28, 0.5)); }
          else if (ch == 15) { d = length(u - vec2(0.0, -0.44)) - 0.04; }
          else if (ch == 16) { d = min(length(u - vec2(0.0, 0.16)) - 0.04, length(u - vec2(0.0, -0.22)) - 0.04); }
          else if (ch == 17) { d = min(neonSeg(u, vec2(-0.28, -0.5), vec2(-0.28, 0.5)), min(neonSeg(u, vec2(-0.28, 0.5), vec2(0.26, 0.5)), min(neonSeg(u, vec2(0.26, 0.5), vec2(0.26, 0.04)), min(neonSeg(u, vec2(0.26, 0.04), vec2(-0.28, 0.04)), neonSeg(u, vec2(-0.04, 0.04), vec2(0.28, -0.5)))))); }
          else if (ch == 18) { d = min(neonSeg(u, vec2(-0.28, 0.5), vec2(-0.28, -0.5)), min(neonSeg(u, vec2(0.28, 0.5), vec2(0.28, -0.5)), neonSeg(u, vec2(-0.28, -0.5), vec2(0.28, -0.5)))); }
          return d;
        }
        vec2 evalNeonSigns(vec3 wp) {
          vec3 dir = normalize(vec3(cos(-0.65), 0.0, sin(-0.65)));
          vec3 tangent = vec3(-dir.z, 0.0, dir.x);
          float along = dot(wp, dir);
          if (along < 760.0) return vec2(9.0);
          float uX = dot(wp, tangent), uY = wp.y;
          float dTop = 9.0;
          if (abs(uX) < 135.0 && abs(uY - 118.0) < 18.0) {
            int tCh[15];
            tCh[0]=0; tCh[1]=1; tCh[2]=2; tCh[3]=3; tCh[4]=99;
            tCh[5]=4; tCh[6]=2; tCh[7]=1; tCh[8]=2; tCh[9]=99;
            tCh[10]=6; tCh[11]=7; tCh[12]=4; tCh[13]=8; tCh[14]=5;
            float cellW = 16.5, cellH = 22.0;
            float fx = (uX + 7.5 * cellW) / cellW;
            int idx = int(floor(fx));
            if (idx >= 0 && idx < 15) {
              int cCode = tCh[idx];
              if (cCode != 99) {
                vec2 lu = vec2(fract(fx) - 0.5, (uY - 118.0) / cellH);
                dTop = neonChar(cCode, lu);
              }
            }
          }
          float dBot = 9.0;
          if (abs(uX) < 145.0 && abs(uY - 94.0) < 12.0) {
            int bCh[33];
            bCh[0]=9; bCh[1]=10; bCh[2]=10; bCh[3]=11; bCh[4]=5; bCh[5]=16; bCh[6]=14; bCh[7]=14;
            bCh[8]=0; bCh[9]=1; bCh[10]=2; bCh[11]=3; bCh[12]=8; bCh[13]=17; bCh[14]=5; bCh[15]=15;
            bCh[16]=6; bCh[17]=2; bCh[18]=10; bCh[19]=9; bCh[20]=18; bCh[21]=13; bCh[22]=15; bCh[23]=2; bCh[24]=12; bCh[25]=14;
            bCh[26]=0; bCh[27]=1; bCh[28]=2; bCh[29]=3; bCh[30]=4; bCh[31]=2; bCh[32]=14;
            float bW = 7.8, bH = 11.5;
            float bfx = (uX + 16.5 * bW) / bW;
            int bIdx = int(floor(bfx));
            if (bIdx >= 0 && bIdx < 33) {
              vec2 blu = vec2(fract(bfx) - 0.5, (uY - 94.0) / bH);
              dBot = neonChar(bCh[bIdx], blu);
            }
            float underD = neonSeg(vec2(uX, uY), vec2(-128.0, 86.2), vec2(128.0, 86.2)) / bH;
            dBot = min(dBot, underD);
          }
          return vec2(dTop, dBot);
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

        float crispGrit1 = lNoise(wp * 3.2);
        float crispGrit2 = lNoise(wp * 6.5 + vec2(3.7, -5.1));
        float gAa = 1.0 - smoothstep(16.0, 62.0, length(vLandPos - cameraPosition)); float gritRelief = ((crispGrit1 * 0.55 + crispGrit2 * 0.45) - 0.5) * gAa;
        float scuffDir = lFbm(smearWp * 0.42 + vec2(lFbm(wp * 0.9) * 1.4, -lFbm(wp * 0.9) * 1.1));
        float scuffLines = smoothstep(0.62, 0.88, scuffDir) * smoothstep(0.35, 0.75, lNoise(wp * 4.8 + vec2(scuffDir * 3.0)));
        float dAa = 1.0 - smoothstep(12.0, 42.0, length(vLandPos - cameraPosition)); float debrisSpecks = (smoothstep(0.80, 0.90, lNoise(wp * 5.5)) * 0.55 + smoothstep(0.85, 0.94, lNoise(wp * 9.5 + vec2(5.2, -3.1))) * 0.45) * dAa;
        sand *= (0.88 + roughMacro * 0.16 + roughFine * 0.12 + gritRelief * 0.34);
        sand = mix(sand, vec3(0.18, 0.15, 0.11), darkSoil * 0.65);
        sand = mix(sand, vec3(0.035, 0.035, 0.040), blackPatch * 0.72);
        grass = mix(vec3(0.018, 0.058, 0.018), vec3(0.046, 0.132, 0.034), smoothstep(0.15, 0.82, n1)); grass = mix(grass, vec3(0.072, 0.172, 0.044), smoothstep(0.35, 0.85, meadowPatch) * 0.62); grass = mix(grass, vec3(0.030, 0.085, 0.024), smoothstep(0.42, 0.88, mossTint) * 0.55); float bladeMicro = lNoise(wp * 18.0) * 0.6 + lNoise(wp * 36.0) * 0.4; grass *= (0.82 + roughMacro * 0.18 + roughFine * 0.14 + (bladeMicro - 0.5) * 0.36); grass = mix(grass, vec3(0.052, 0.158, 0.040), cloverPatch * 0.50); grass = mix(grass, vec3(0.034, 0.044, 0.024), darkSoil * 0.52);
        rock *= 0.78;
        rock = mix(rock, vec3(0.001, 0.001, 0.002), clamp(splitCore * 1.15, 0.0, 0.98));
        float sandToGrass = smoothstep(1.1, 3.8, h + (n1 - 0.5) * 1.25);
        float grassToRock = smoothstep(6.2, 13.5, h + (n2 - 0.5) * 2.8);
        vec3 baseBlend = mix(sand, grass, sandToGrass);
                vec2 nSigns = evalNeonSigns(vLandPos);
        if (nSigns.x < 1.5) {
          float coreP = 1.0 - smoothstep(0.032, 0.068, nSigns.x);
          float haloP = exp(-nSigns.x * 5.2) * 0.85;
          diffuseColor.rgb += vec3(0.76, 0.14, 0.98) * haloP + vec3(0.96, 0.72, 1.0) * coreP * 1.65;
        }
        if (nSigns.y < 1.5) {
          float coreB = 1.0 - smoothstep(0.036, 0.075, nSigns.y);
          float whiteHalo = exp(-nSigns.y * 4.4) * 1.15;
          diffuseColor.rgb += vec3(0.95, 0.97, 1.0) * whiteHalo;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.52, 1.0), coreB * 0.96);
          diffuseColor.rgb += vec3(0.08, 0.45, 1.0) * coreB * 0.75;
        }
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
    const bCv = document.createElement("canvas"); bCv.width = 512; bCv.height = 512; const bCtx = bCv.getContext("2d");
    bCtx.fillStyle = "#808080"; bCtx.fillRect(0, 0, 512, 512);
    for (let p = 0; p < 420; p++) { const px = (p * 97) % 512, py = (p * 173) % 512, pr = 4 + (p % 11); bCtx.fillStyle = p % 2 === 0 ? "rgba(35,35,35,0.45)" : "rgba(220,220,220,0.42)"; bCtx.beginPath(); bCtx.arc(px, py, pr, 0, 6.28); bCtx.fill(); }
    for (let i = 0; i < 28000; i++) { const bx = (i * 73) % 512, by = (i * 139) % 512, v = (i % 3 === 0) ? 20 : ((i % 3 === 1) ? 235 : 128); bCtx.fillStyle = "rgb("+v+","+v+","+v+")"; bCtx.fillRect(bx, by, 1 + (i % 2), 1 + ((i + 1) % 2)); }
    const rockBump = new THREE.CanvasTexture(bCv); rockBump.wrapS = rockBump.wrapT = THREE.RepeatWrapping; rockBump.repeat.set(7, 7); rockBump.anisotropy = 4;
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.05, bumpMap: rockBump, bumpScale: 0.34, roughnessMap: rockBump });
    rockMat.onBeforeCompile = function(sh) {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos;\nvarying vec3 vLPos;\nvarying vec3 vSeed;\nfloat vHash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLPos = position;\nvec4 wp = vec4(transformed, 1.0);\nvec3 instOrigin = vec3(0.0);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\ninstOrigin = instanceMatrix[3].xyz;\n#endif\nvec3 sd = floor(instOrigin * 0.5 + 0.5);\nfloat bulge = 1.0 + 0.16 * sin(position.x * 3.6 + vHash(sd) * 6.28) * cos(position.z * 3.4 + vHash(sd + 4.1) * 6.28) + 0.12 * cos(position.y * 4.8 + vHash(sd + 8.3) * 6.28);\ntransformed *= bulge;\nwp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvSeed = instOrigin;\nvWPos = (modelMatrix * wp).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos;\nvarying vec3 vLPos;\nvarying vec3 vSeed;\nfloat rHash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat rSmooth(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(rHash(i),rHash(i+vec3(1,0,0)),f.x),mix(rHash(i+vec3(0,1,0)),rHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(rHash(i+vec3(0,0,1)),rHash(i+vec3(1,0,1)),f.x),mix(rHash(i+vec3(0,1,1)),rHash(i+vec3(1,1,1)),f.x),f.y),f.z);}\nfloat forkCrack(vec3 lp, vec3 s){vec3 n1=normalize(vec3(rHash(s)-0.5,rHash(s+2.1)-0.5,rHash(s+4.7)-0.5)+0.02);vec3 t1=normalize(cross(n1,vec3(0.17,0.93,0.31)));vec3 n2=normalize(n1*0.68+t1*0.73);vec3 cPt=vec3((rHash(s+6.1)-0.5)*0.32,0.16+rHash(s+7.2)*0.32,(rHash(s+8.3)-0.5)*0.32);vec3 rel=lp-cPt;float mainD=abs(dot(rel,n1));float sideMask=step(0.0,dot(rel,t1));float branchD=abs(dot(rel,n2))+(1.0-sideMask)*0.5;float d=min(mainD,branchD*1.12);float span=0.42+rHash(s+12.1)*0.42;float fade=smoothstep(span,span*0.45,length(rel));return mix(1.0,d,fade);}\nfloat getCrackD(vec3 lp, vec3 sd){vec3 s=floor(sd*0.5+0.5);if(rHash(s+31.7)<0.55)return 1.0;return forkCrack(lp,s);}").replace("#include <color_fragment>", "#include <color_fragment>\nfloat n1=rSmooth(vWPos*0.35),n2=rSmooth(vWPos*1.6),n3=rSmooth(vWPos*6.8),n4=rSmooth(vWPos*16.0);\nvec3 cSlate=vec3(0.26,0.28,0.31),cAsh=vec3(0.45,0.46,0.48),cRust=vec3(0.36,0.24,0.16),cCoal=vec3(0.14,0.14,0.16);\nvec3 rockCol=mix(cCoal,cSlate,smoothstep(0.15,0.85,n1));\nrockCol=mix(rockCol,cAsh,smoothstep(0.35,0.92,n2)*0.65);\nrockCol=mix(rockCol,cRust,smoothstep(0.30,0.88,rSmooth(vWPos*0.75+vec3(5.1)))*0.68);\nfloat d=getCrackD(vLPos,vSeed);\nfloat rimLight=smoothstep(0.012,0.0034,d)*(1.0-smoothstep(0.0034,0.0014,d));\nfloat pureBlack=1.0-smoothstep(0.0012,0.0032,d);\nvec3 baseTone=diffuseColor.rgb*rockCol;\nvec3 finalRock=baseTone*(1.0+0.36*rimLight);\nfinalRock=mix(finalRock,vec3(0.0,0.0,0.0),pureBlack);\nfloat groundShadow=smoothstep(-0.68,-0.22,vLPos.y); float ao=smoothstep(-0.75,0.45,vLPos.y); finalRock*=(0.24+0.76*groundShadow);\ndiffuseColor.rgb=finalRock*(0.70+0.38*ao)*(0.66+0.44*n3+(0.34*(1.0-smoothstep(18.0,70.0,length(vWPos - cameraPosition))))*n4);").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(0.74+rSmooth(vWPos*7.5)*0.24,0.70,0.98);");
    };
    const rockGeo2 = new THREE.IcosahedronGeometry(1.0, 2);
    const rPos = rockGeo2.attributes.position;
    const planes = [[0.72,0.58,0.28,0.70],[-0.62,0.48,-0.52,0.72],[0.28,-0.78,0.42,0.70],[-0.52,-0.38,0.68,0.74],[0.78,-0.22,-0.48,0.71],[0.05,0.88,-0.25,0.68],[-0.35,0.72,0.55,0.70],[0.45,-0.55,-0.62,0.72]];
    for (let k = 0; k < rPos.count; k++) {
      let vx = rPos.getX(k), vy = rPos.getY(k), vz = rPos.getZ(k);
      for (let j = 0; j < planes.length; j++) { const pl = planes[j], d = vx * pl[0] + vy * pl[1] + vz * pl[2]; if (d > pl[3]) { const over = d - pl[3]; const sm = over * over / (over + 0.042); vx -= pl[0] * sm * 0.88; vy -= pl[1] * sm * 0.88; vz -= pl[2] * sm * 0.88; } }
      const ledge1 = Math.max(0, Math.sin(vx * 3.1 + vz * 2.2)) * 0.22;
      const ledge2 = Math.max(0, Math.cos(vz * 3.6 - vy * 2.8)) * 0.19;
      const stepShelf = (vy > 0.02 && vy < 0.38 && vx > 0.05) ? 0.18 : 0.0;
      const w1 = 0.84 + ledge1 + ledge2 + stepShelf + 0.055 * Math.sin(vx * 5.6 + vy * 5.1);
      rPos.setXYZ(k, vx * w1, vy * (0.88 + ledge2 * 0.65), vz * w1);
    }
    const posAttr = rockGeo2.attributes.position, vMap = new Map(), newPos = [], idxArr = [];
    for (let k = 0; k < posAttr.count; k++) { const x = posAttr.getX(k), y = posAttr.getY(k), z = posAttr.getZ(k), key = Math.round(x*42)+"_"+Math.round(y*42)+"_"+Math.round(z*42); let id = vMap.get(key); if (id === undefined) { id = newPos.length / 3; vMap.set(key, id); newPos.push(x, y, z); } idxArr.push(id); }
    const smoothRockGeo = new THREE.BufferGeometry(); smoothRockGeo.setAttribute("position", new THREE.Float32BufferAttribute(newPos, 3)); smoothRockGeo.setIndex(idxArr); smoothRockGeo.computeVertexNormals();
    const uvArr = new Float32Array((newPos.length / 3) * 2); for (let k = 0; k < newPos.length / 3; k++) { uvArr[k * 2] = newPos[k * 3] * 0.65 + newPos[k * 3 + 1] * 0.45; uvArr[k * 2 + 1] = newPos[k * 3 + 2] * 0.65 - newPos[k * 3 + 1] * 0.35; } smoothRockGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
    const MAX_ROCKS = 5400, inst = new THREE.InstancedMesh(smoothRockGeo, rockMat, MAX_ROCKS);
    inst.castShadow = true; inst.receiveShadow = true;
    const dummy = new THREE.Object3D(), tint = new THREE.Color(); let count = 0;
    function setRockTint(idx, shadeMul) {
      const pal = idx % 4;
      if (pal === 0) tint.setRGB(0.32 * shadeMul, 0.34 * shadeMul, 0.37 * shadeMul);
      else if (pal === 1) tint.setRGB(0.56 * shadeMul, 0.58 * shadeMul, 0.61 * shadeMul);
      else if (pal === 2) tint.setRGB(0.52 * shadeMul, 0.39 * shadeMul, 0.29 * shadeMul);
      else tint.setRGB(0.21 * shadeMul, 0.21 * shadeMul, 0.23 * shadeMul);
    }
    function putRock(rx, ry, rz, sx, sy, sz, rotX, rotY, rotZ, idx, shadeMul, addCol) {
      if (count >= MAX_ROCKS) return;
      dummy.position.set(rx, ry, rz); dummy.rotation.set(rotX, rotY, rotZ); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      inst.setMatrixAt(count, dummy.matrix); setRockTint(idx, shadeMul); inst.setColorAt(count, tint); count++;
      const tiltPad = (Math.abs(Math.sin(rotX)) + Math.abs(Math.sin(rotZ))) * sy * 0.45; window.WORLD_COLLIDERS.push({ x: rx, z: rz, r: Math.max(sx, sz) * 0.96 + tiltPad, rx: sx * 0.98 + tiltPad, rz: sz * 0.98 + tiltPad, rotY: rotY, topY: ry + sy * 0.76, h: sy });
    }
    for (let h = 0; h < 105 && count < 3800; h++) {
      const ang = hash2D(h * 1.91, 4.13) * Math.PI * 2, dist = 165 + Math.pow(hash2D(h * 2.71, 6.31), 0.72) * (window.ISLAND_RADIUS - 300);
      if (Math.cos(ang + 0.65) > -0.25 && dist > 475) continue;
      const hx = Math.cos(ang) * dist, hz = Math.sin(ang) * dist, hy = window.getTerrainHeight(hx, hz);
      if (hy < 3.6 || hy > 38.0) continue;
      const heapR = 2.6 + hash2D(h, 3.1) * 3.1, cntInHeap = 22 + (h % 17);
      for (let m = 0; m < cntInHeap; m++) {
        const layer = m < cntInHeap * 0.45 ? 0 : (m < cntInHeap * 0.8 ? 1 : 2);
        const ma = hash2D(h * 31 + m, 2.7) * 6.28;
        const md = (layer === 0 ? (0.3 + hash2D(m, h + 1.1) * 0.7) : (layer === 1 ? hash2D(m, h + 2.2) * 0.55 : hash2D(m, h + 3.3) * 0.28)) * heapR;
        const rx = hx + Math.cos(ma) * md, rz = hz + Math.sin(ma) * md, gy = window.getTerrainHeight(rx, rz);
        const sc = (layer === 0 ? 1.15 : (layer === 1 ? 0.95 : 0.7)) + hash2D(h + m, 5.5) * 1.55;
        const sx = sc * (0.88 + hash2D(m, 7.1) * 0.55), sy = sc * (0.48 + hash2D(m, 8.2) * 0.52), sz = sc * (0.85 + hash2D(m, 9.3) * 0.55);
        const ry = gy + layer * 0.92 * (heapR * 0.24) + sy * 0.44;
        putRock(rx, ry, rz, sx, sy, sz, (hash2D(m, 4.1) - 0.5) * 0.24, hash2D(m, 4.2) * 6.28, (hash2D(m, 4.3) - 0.5) * 0.24, h + m, 0.78 + layer * 0.16, true);
      }
      for (let p = 0; p < 14; p++) {
        const pa = hash2D(h * 19 + p, 6.4) * 6.28, pd = heapR * (0.95 + hash2D(p, h + 4.7) * 1.5);
        const px = hx + Math.cos(pa) * pd, pz = hz + Math.sin(pa) * pd, py = window.getTerrainHeight(px, pz);
        const psc = 0.22 + hash2D(p, h + 8.1) * 0.48;
        putRock(px, py + psc * 0.22, pz, psc * 1.3, psc * 0.48, psc * 0.95, 0.3, pa * 2.3, -0.2, h + p, 0.85 + hash2D(p, 12.1) * 0.3, false);
      }
    }
    for (let i = 0; i < 180000 && count < MAX_ROCKS; i++) {
      const ang = hash2D(i * 1.37, 2.91) * Math.PI * 2, dist = 105 + Math.sqrt(hash2D(i * 2.13, 5.17)) * (window.ISLAND_RADIUS - 220);
      if (Math.cos(ang + 0.65) > -0.25 && dist > 475) continue;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist, y = window.getTerrainHeight(x, z);
      if (y < 3.2 || y > 38.0) continue;
      const rType = hash2D(i, 9.4); let sx, sy, sz, col = false;
      if (rType < 0.56) { const sc = 0.2 + hash2D(i, 3.3) * 0.42; sx = sc * 1.25; sy = sc * 0.46; sz = sc * 0.95; }
      else if (rType < 0.86) { const sc = 0.95 + hash2D(i, 3.3) * 1.25; sx = sc * (1.2 + hash2D(i, 6.1) * 0.5); sy = sc * (0.26 + hash2D(i, 7.2) * 0.18); sz = sc * (1.05 + hash2D(i, 8.3) * 0.45); col = true; }
      else { const sc = 1.85 + hash2D(i, 3.3) * 2.1; sx = sc * 1.12; sy = sc * (0.72 + hash2D(i, 7.2) * 0.38); sz = sc * 0.96; col = true; }
      putRock(x, y + sy * 0.44, z, sx, sy, sz, 0.04, hash2D(i, 5.4) * 6.28, -0.04, i, 0.82 + hash2D(i, 15.2) * 0.34, col);
    }
    inst.count = count; inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
    inst.matrixAutoUpdate = false; inst.updateMatrix(); scene.add(inst);

    const CELL = 22, grid = new Map();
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
    window.removeDynamicCollider = function(c) { window.__FLY_DBG_DIRTY = true; 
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

  function buildStaticGrassAndDetails(scene) { const wUni = window.__WORLD_UNIFORMS || (window.__WORLD_UNIFORMS = { uTime: { value: 0 }, uRadius: { value: window.ISLAND_RADIUS } }); const gPos = [], gCol = [], gNorm = []; const blades = [[-0.04, -0.02, -0.026, -0.02, -0.075, 0.34, -0.035], [0.03, -0.03, 0.044, -0.03, 0.072, 0.37, -0.055], [-0.01, 0.04, 0.004, 0.04, -0.022, 0.32, 0.082], [0.02, 0.03, 0.034, 0.03, 0.048, 0.35, 0.068], [-0.03, 0.01, -0.017, 0.01, -0.058, 0.28, 0.022], [0.00, -0.01, 0.013, -0.01, 0.008, 0.39, -0.018], [0.01, -0.04, 0.023, -0.04, 0.032, 0.30, -0.075]]; blades.forEach(([bx1, bz1, bx2, bz2, tx, ty, tz]) => { gPos.push(bx1, -0.03, bz1, bx2, -0.03, bz2, tx, ty, tz); gCol.push(0.055, 0.145, 0.042, 0.055, 0.145, 0.042, 0.26, 0.54, 0.19); const nx = (tx - bx1) * 1.4, nz = (tz - bz1) * 1.4; const nl = Math.hypot(nx, 1.0, nz) || 1; gNorm.push(nx/nl, 1/nl, nz/nl, nx/nl, 1/nl, nz/nl, nx/nl, 1/nl, nz/nl); }); const tuftGeo = new THREE.BufferGeometry(); tuftGeo.setAttribute("position", new THREE.Float32BufferAttribute(gPos, 3)); tuftGeo.setAttribute("color", new THREE.Float32BufferAttribute(gCol, 3)); tuftGeo.setAttribute("normal", new THREE.Float32BufferAttribute(gNorm, 3)); const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.46, metalness: 0.08 }); grassMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = wUni.uTime; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 wOrig = instanceMatrix[3].xyz;\nfloat tipW = clamp(position.y / 0.38, 0.0, 1.0);\ntransformed.x += sin(uTime * 1.9 + wOrig.x * 0.35 + wOrig.z * 0.28) * 0.055 * tipW * tipW;\ntransformed.z += cos(uTime * 1.6 + wOrig.z * 0.32) * 0.045 * tipW * tipW;\n#endif"); }; const MAX_TUFTS = 260000, inst = new THREE.InstancedMesh(tuftGeo, grassMat, MAX_TUFTS); inst.castShadow = false; inst.receiveShadow = true; const dummy = new THREE.Object3D(), tint = new THREE.Color(); let count = 0; const cLen = window.WORLD_COLLIDERS ? window.WORLD_COLLIDERS.length : 0; for (let k = 0; k < cLen && count < MAX_TUFTS - 44; k++) { const col = window.WORLD_COLLIDERS[k]; if (!col || col.r < 0.45) continue; const gyC = window.getTerrainHeight(col.x, col.z); if (gyC < 2.6 || gyC > 28.0) continue; const cnt = Math.min(42, Math.floor(14 + col.r * 11)); for (let t = 0; t < cnt && count < MAX_TUFTS; t++) { const ta = (t / cnt) * 6.283 + hash2D(k, t) * 0.35, ringK = (t % 2 === 0) ? (0.88 + hash2D(t, k) * 0.16) : (1.05 + hash2D(k, t * 2) * 0.26), tr = (col.rx || col.r) * ringK; const tx = col.x + Math.cos(ta) * tr, tz = col.z + Math.sin(ta) * tr, ty = window.getTerrainHeight(tx, tz); const sc = 0.72 + hash2D(k + t, 5.5) * 0.85; dummy.position.set(tx, ty - 0.02, tz); dummy.rotation.set(0, hash2D(t, k * 3) * 6.28, 0); dummy.scale.set(sc, sc * (0.82 + hash2D(k, t) * 0.48), sc); dummy.updateMatrix(); inst.setMatrixAt(count, dummy.matrix); tint.setHSL(0.275 + (hash2D(t, k) - 0.5) * 0.04, 0.64, 0.24 + hash2D(k + t, 9.2) * 0.16); inst.setColorAt(count, tint); count++; } } for (let c = 0; c < 340000 && count < MAX_TUFTS; c++) { const a = hash2D(c * 1.91, 4.13) * 6.283, d = 38.8 + Math.pow(hash2D(c * 3.17, 7.71), 0.62) * 835; if (Math.cos(a + 0.65) > -0.25 && d > 475) continue; const cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = window.getTerrainHeight(cx, cz); if (cy < 2.65 || cy > 22.0) continue; const sc = 0.68 + hash2D(c, 8.9) * 0.82; dummy.position.set(cx, cy - 0.02, cz); dummy.rotation.set(0, hash2D(c, 4.5) * 6.283, 0); dummy.scale.set(sc, sc * (0.78 + hash2D(c, 2.1) * 0.52), sc); dummy.updateMatrix(); inst.setMatrixAt(count, dummy.matrix); tint.setHSL(0.275 + (hash2D(c, 9.1) - 0.5) * 0.045, 0.64, 0.24 + hash2D(c, 9.2) * 0.16); inst.setColorAt(count, tint); count++; } inst.count = count; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; inst.matrixAutoUpdate = false; inst.updateMatrix(); scene.add(inst);
    const debGeo = new THREE.BoxGeometry(1, 1, 1), debMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04 });
    const MAX_DEB = 42000, dInst = new THREE.InstancedMesh(debGeo, debMat, MAX_DEB); let dCnt = 0; for (let i = 0; i < 75000 && dCnt < MAX_DEB; i++) {
      const a = hash2D(i * 2.3, 5.7) * 6.28, d = 40.5 + Math.pow(hash2D(i * 4.1, 8.3), 0.68) * 780;
      if (Math.cos(a + 0.65) > -0.25 && d > 475) continue;
      const dx = Math.cos(a) * d, dz = Math.sin(a) * d, dy = window.getTerrainHeight(dx, dz);
      if (dy < 2.75 || dy > 24.0) continue;
      const kind = i % 4;
      if (kind === 0 || kind === 3) { const wS = 0.022 + hash2D(i, 7.3) * 0.028, lS = 0.09 + hash2D(i, 1.2) * 0.19; dummy.scale.set(wS, 0.012, lS); const wTone = 0.75 + hash2D(i, 8.4) * 0.55; tint.setRGB(0.36 * wTone, 0.23 * wTone, 0.12 * wTone); }
      else if (kind === 1) { const s = 0.07 + hash2D(i, 2.3) * 0.14; dummy.scale.set(s * 1.3, s * 0.55, s); tint.setRGB(0.32, 0.33, 0.35); }
      else if (kind === 2) { const s = 0.09 + hash2D(i, 3.4) * 0.16; dummy.scale.set(s * 1.4, s * 0.35, s * 1.2); tint.setRGB(0.14, 0.10, 0.06); }
      else { dummy.scale.set(0.04, 0.16 + hash2D(i, 4.5) * 0.22, 0.04); tint.setHSL(0.24 + hash2D(i, 5.6) * 0.07, 0.55, 0.22); }
      dummy.position.set(dx, dy + dummy.scale.y * 0.35, dz);
      dummy.rotation.set((hash2D(i, 6.1) - 0.5) * 0.4, hash2D(i, 6.2) * 6.28, (hash2D(i, 6.3) - 0.5) * 0.4);
      dummy.updateMatrix(); dInst.setMatrixAt(dCnt, dummy.matrix); dInst.setColorAt(dCnt, tint); dCnt++;
    }
    dInst.count = dCnt; dInst.instanceMatrix.needsUpdate = true; if (dInst.instanceColor) dInst.instanceColor.needsUpdate = true;
    dInst.matrixAutoUpdate = false; dInst.updateMatrix(); scene.add(dInst);

    // 1. Богатая россыпь мелкой разноцветной гальки под ногами по всей суше (38 000 шт., 1 Draw Call)
    const pebGeo = new THREE.DodecahedronGeometry(0.088, 0);
    const pebMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.12 });
    const PEB_MAX = 18000;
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
    for (let i = 0; i < 160000 && pebCnt < PEB_MAX; i++) {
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
    const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, 9500); let twigCnt = 0; for (let i = 0; i < 42000 && twigCnt < 9500; i++) {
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
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, 24000); let leafCnt = 0; if (Array.isArray(window.__FRUIT_TREE_COORDS)) { for (let ti = 0; ti < window.__FRUIT_TREE_COORDS.length && leafCnt < 9000; ti++) { const tr = window.__FRUIT_TREE_COORDS[ti]; for (let k = 0; k < 95 && leafCnt < 9000; k++) { const la = hash2D(ti * 91 + k, 3.3) * 6.283, lr = 0.35 + Math.sqrt(hash2D(k, ti * 17)) * 3.6; const lx = tr.x + Math.cos(la) * lr, lz = tr.z + Math.sin(la) * lr, ly = window.getTerrainHeight(lx, lz); dummy.position.set(lx, ly + 0.015, lz); dummy.rotation.set((hash2D(k, 1.7) - 0.5) * 0.3, hash2D(k, 2.8) * 6.28, (hash2D(k, 3.9) - 0.5) * 0.3); dummy.scale.set(0.85 + hash2D(k, 5.1) * 0.85, 1, 0.55 + hash2D(k, 6.1) * 0.45); dummy.updateMatrix(); leafInst.setMatrixAt(leafCnt, dummy.matrix); const cR = hash2D(k + ti, 6.4); if (cR < 0.42) tint.setRGB(0.14, 0.36, 0.11); else if (cR < 0.76) tint.setRGB(0.48, 0.31, 0.10); else tint.setRGB(0.32, 0.17, 0.08); leafInst.setColorAt(leafCnt, tint); leafCnt++; } } } for (let i = 0; i < 65000 && leafCnt < 24000; i++) {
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

    const waterUniforms = window.__WORLD_UNIFORMS || (window.__WORLD_UNIFORMS = { uTime: { value: 0 }, uRadius: { value: window.ISLAND_RADIUS } });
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
      shader.vertexShader = `uniform float uTime;\nvarying vec3 vWaterPos;\n` + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfloat wDist = length(transformed.xz);\nif (wDist < 2400.0) { transformed.y += sin(wDist * 0.065 + uTime * 2.2) * 0.14 + cos(transformed.x * 0.028 - transformed.z * 0.032 + uTime * 1.5) * 0.08; }\nvWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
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

        float camWaterDist = length(vWaterPos - cameraPosition); float detailAa = 1.0 - smoothstep(38.0, 240.0, camWaterDist); float microAa = 1.0 - smoothstep(14.0, 85.0, camWaterDist); float waveH1 = wFbm(wp * 0.065 + warp * 0.85 + vec2(uTime * 0.28, uTime * 0.19)); float waveH2 = mix(0.5, wFbm(wp * 0.19 - warp * 0.55 - vec2(uTime * 0.40, -uTime * 0.31)), detailAa); float microRipple = mix(0.5, wNoise(wp * 0.72 + vec2(uTime * 0.75, uTime * 0.58)), microAa); float surfaceH = waveH1 * 0.58 + waveH2 * 0.30 + microRipple * 0.12; float eps = 0.65; float hX = wFbm((wp + vec2(eps, 0.0)) * 0.10 + warp * 0.8) - wFbm((wp - vec2(eps, 0.0)) * 0.10 + warp * 0.8); float hZ = wFbm((wp + vec2(0.0, eps)) * 0.10 + warp * 0.8) - wFbm((wp - vec2(0.0, eps)) * 0.10 + warp * 0.8); float normStrength = mix(0.32, 1.55, detailAa); vec3 wNorm = normalize(vec3(-hX * normStrength, 1.0, -hZ * normStrength)); vec3 sunDir = normalize(vec3(0.55, 0.72, 0.42)); float sunSpec = pow(max(0.0, dot(reflect(-sunDir, wNorm), normalize(cameraPosition - vWaterPos))), 36.0) * (0.35 + 0.65 * detailAa);
        float crestLight = smoothstep(0.45, 0.85, surfaceH);

        // Чистый голубой цвет у берега (без белёсости) и невидимый дальний переход глубины
        float depthT = smoothstep(8.0, 140.0, distFromShore + (waveH1 - 0.5) * 18.0); vec3 clearTurquoise = vec3(0.08, 0.68, 0.84), midAzure = vec3(0.03, 0.44, 0.72), deepSapphire = vec3(0.012, 0.21, 0.46); vec3 waterCol = mix(clearTurquoise, midAzure, smoothstep(0.0, 0.42, depthT)); waterCol = mix(waterCol, deepSapphire, smoothstep(0.32, 1.0, depthT)); vec3 viewDir = normalize(cameraPosition - vWaterPos); float fresnel = pow(1.0 - max(0.0, dot(viewDir, wNorm)), 3.4); waterCol = mix(waterCol, vec3(0.56, 0.80, 0.96), fresnel * 0.48); float caustic = pow(max(0.0, wNoise(wp * 0.95 + warp * 1.3) * 0.6 + wNoise(wp * 2.2 - warp) * 0.4), 3.2) * (1.0 - depthT); waterCol += vec3(0.16, 0.32, 0.36) * caustic + vec3(0.04, 0.13, 0.19) * (crestLight - 0.32) + vec3(0.98, 0.99, 1.0) * sunSpec * 0.68; float tideShift = sin(uTime * 0.35) * 4.5, shoreRel = distFromShore + tideShift; float swashPhase = sin(shoreRel * 0.28 + uTime * 2.4 + waveH1 * 3.4) * 0.5 + 0.5, foamLace = wFbm(wp * 0.62 + warp * 1.4); float shoreBand = smoothstep(-3.0, 4.0, shoreRel) * (1.0 - smoothstep(4.0, 26.0, shoreRel)); float foamMask = shoreBand * smoothstep(0.50, 0.86, swashPhase * 0.62 + foamLace * 0.56); float edgeKiss = exp(-abs(shoreRel - 1.5) * 0.42) * smoothstep(0.42, 0.78, foamLace); float totalFoam = clamp(foamMask * 0.72 + edgeKiss * 0.78, 0.0, 1.0); waterCol = mix(waterCol, vec3(0.95, 0.99, 1.0), totalFoam * 0.78); float horizonMist = smoothstep(260.0, 2400.0, camWaterDist); waterCol = mix(waterCol, vec3(0.46, 0.70, 0.90), horizonMist * 0.52); float horizonFade = 1.0 - smoothstep(2800.0, 6600.0, effR); float entryAlpha = smoothstep(0.0, 26.0, shoreRel + (waveH1 - 0.5) * 6.5); if (entryAlpha <= 0.002) discard; float smoothEntry = pow(entryAlpha, 1.85); float baseAlpha = mix(0.03, 0.985, smoothstep(0.0, 0.88, depthT)) + fresnel * 0.22 * smoothEntry; diffuseColor.rgb = waterCol; diffuseColor.a = clamp((smoothEntry * baseAlpha + totalFoam * 0.34 * smoothEntry) * horizonFade, 0.0, 0.99);
      `);
    };

    const ocean = new THREE.Mesh(geo, mat);
    ocean.position.y = window.WATER_LEVEL;
    scene.add(ocean);

    return {
      update(t) {
        waterUniforms.uTime.value = t;
        ocean.position.y = window.WATER_LEVEL + Math.sin(t * 0.35) * 0.16;
      }
    };
  }
  function buildMarineLife(scene) {
    const shellGeo = new THREE.ConeGeometry(0.052, 0.085, 7); shellGeo.rotateX(Math.PI / 2); shellGeo.scale(1.28, 0.46, 1.0); const shellInst = new THREE.InstancedMesh(shellGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.18 }), 12000); const dummy = new THREE.Object3D(), tint = new THREE.Color(); let sCnt = 0; for (let i = 0; i < 220000 && sCnt < 12000; i++) { const a = hash2D(i * 1.93, 5.41) * 6.283, d = 750 + hash2D(i * 2.77, 3.19) * 510, x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z); if (y < -3.25 || y > 0.95) continue; dummy.position.set(x, y + 0.015, z); dummy.rotation.set((hash2D(i, 1.2) - 0.5) * 0.25, hash2D(i, 2.3) * 6.28, (hash2D(i, 3.4) - 0.5) * 0.25); dummy.scale.setScalar(0.85 + hash2D(i, 4.5) * 1.05); dummy.updateMatrix(); shellInst.setMatrixAt(sCnt, dummy.matrix); const pal = hash2D(i, 6.7); if (pal < 0.36) tint.setRGB(0.97, 0.90, 0.78); else if (pal < 0.70) tint.setRGB(0.95, 0.66, 0.62); else tint.setRGB(0.80, 0.76, 0.88); shellInst.setColorAt(sCnt, tint); sCnt++; } shellInst.count = sCnt; shellInst.instanceMatrix.needsUpdate = true; if (shellInst.instanceColor) shellInst.instanceColor.needsUpdate = true; shellInst.matrixAutoUpdate = false; shellInst.updateMatrix(); scene.add(shellInst); const v1 = new THREE.SphereGeometry(0.056, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5); v1.scale(1.22, 0.36, 1.0); v1.rotateX(Math.PI); const v2 = v1.clone(); v2.rotateX(-1.15); v2.translate(0, 0.036, -0.04); const openGeo = new THREE.BufferGeometry(); const opPos = new Float32Array(v1.attributes.position.array.length * 2), opNorm = new Float32Array(v1.attributes.normal.array.length * 2), opIdx = []; opPos.set(v1.attributes.position.array, 0); opPos.set(v2.attributes.position.array, v1.attributes.position.array.length); opNorm.set(v1.attributes.normal.array, 0); opNorm.set(v2.attributes.normal.array, v1.attributes.normal.array.length); const vOff = v1.attributes.position.count; v1.index.array.forEach(ix => opIdx.push(ix)); v2.index.array.forEach(ix => opIdx.push(ix + vOff)); openGeo.setAttribute("position", new THREE.BufferAttribute(opPos, 3)); openGeo.setAttribute("normal", new THREE.BufferAttribute(opNorm, 3)); openGeo.setIndex(opIdx); const openInst = new THREE.InstancedMesh(openGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.28, side: THREE.DoubleSide }), 6000); let oCnt = 0; for (let i = 0; i < 160000 && oCnt < 6000; i++) { const a = hash2D(i * 3.17, 2.11) * 6.283, d = 750 + hash2D(i * 1.71, 8.13) * 510, x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z); if (y < -3.15 || y > 0.85) continue; dummy.position.set(x, y + 0.018, z); dummy.rotation.set(0, hash2D(i, 5.1) * 6.283, 0); dummy.scale.setScalar(0.95 + hash2D(i, 6.2) * 1.05); dummy.updateMatrix(); openInst.setMatrixAt(oCnt, dummy.matrix); tint.setRGB(0.98, 0.84, 0.90); openInst.setColorAt(oCnt, tint); oCnt++; } openInst.count = oCnt; openInst.instanceMatrix.needsUpdate = true; if (openInst.instanceColor) openInst.instanceColor.needsUpdate = true; openInst.matrixAutoUpdate = false; openInst.updateMatrix(); scene.add(openInst); const shPebInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.082, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.14 }), 9000); let spCnt = 0; for (let i = 0; i < 160000 && spCnt < 9000; i++) { const a = hash2D(i * 2.41, 7.19) * 6.283, d = 750 + hash2D(i * 3.13, 4.27) * 510, x = Math.cos(a) * d, z = Math.sin(a) * d, y = window.getTerrainHeight(x, z); if (y < -3.15 || y > 1.15) continue; dummy.position.set(x, y + 0.012, z); dummy.rotation.set(hash2D(i, 1.1) * 3, hash2D(i, 2.2) * 6, hash2D(i, 3.3) * 3); const ps = 0.55 + hash2D(i, 4.4) * 1.45; dummy.scale.set(ps * 1.25, ps * 0.48, ps); dummy.updateMatrix(); shPebInst.setMatrixAt(spCnt, dummy.matrix); const gT = 0.34 + hash2D(i, 5.5) * 0.46; tint.setRGB(gT, gT * 0.98, gT * 0.94); shPebInst.setColorAt(spCnt, tint); spCnt++; } shPebInst.count = spCnt; shPebInst.instanceMatrix.needsUpdate = true; if (shPebInst.instanceColor) shPebInst.instanceColor.needsUpdate = true; shPebInst.matrixAutoUpdate = false; shPebInst.updateMatrix(); scene.add(shPebInst); const coralGeo = new THREE.DodecahedronGeometry(0.22, 1); coralGeo.scale(1.38, 0.78, 1.18); const coralInst = new THREE.InstancedMesh(coralGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.10 }), 4500); let cCnt = 0; const CORAL_COLS = [0xf43f5e, 0xfb7185, 0xf97316, 0xa855f7, 0xfacc15, 0xec4899]; for (let cl = 0; cl < 900 && cCnt < 4500; cl++) { const ca = hash2D(cl * 4.7, 1.9) * 6.283, cd = 760 + hash2D(cl * 2.3, 6.7) * 500, cx0 = Math.cos(ca) * cd, cz0 = Math.sin(ca) * cd, cy0 = window.getTerrainHeight(cx0, cz0); if (cy0 < -3.25 || cy0 > -0.14) continue; const colHex = CORAL_COLS[cl % CORAL_COLS.length]; for (let m = 0; m < 18 && cCnt < 4500; m++) { const ma = hash2D(cl * 19 + m, 3.1) * 6.283, mr = hash2D(m, cl * 7) * 3.2, x = cx0 + Math.cos(ma) * mr, z = cz0 + Math.sin(ma) * mr, y = window.getTerrainHeight(x, z); if (y < -3.30 || y > -0.12) continue; dummy.position.set(x, y + 0.08, z); dummy.rotation.set(hash2D(m, 1.4), hash2D(m, 2.5) * 6.28, hash2D(m, 3.6)); const cs = 0.72 + hash2D(m, cl + 4.2) * 1.35; dummy.scale.set(cs, cs * (0.75 + hash2D(m, 8.1) * 0.95), cs); dummy.updateMatrix(); coralInst.setMatrixAt(cCnt, dummy.matrix); tint.setHex(colHex).offsetHSL((hash2D(m, cl) - 0.5) * 0.05, 0, (hash2D(cl, m) - 0.5) * 0.12); coralInst.setColorAt(cCnt, tint); cCnt++; } } coralInst.count = cCnt; coralInst.instanceMatrix.needsUpdate = true; if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true; coralInst.matrixAutoUpdate = false; coralInst.updateMatrix(); scene.add(coralInst); const kelpGeo = new THREE.CylinderGeometry(0.004, 0.024, 0.82, 6, 4); kelpGeo.translate(0, 0.40, 0); const kelpMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.08 }); const wUniK = window.__WORLD_UNIFORMS || (window.__WORLD_UNIFORMS = { uTime: { value: 0 }, uRadius: { value: window.ISLAND_RADIUS } }); kelpMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = wUniK.uTime; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 kOrig = instanceMatrix[3].xyz;\nfloat kH = clamp(position.y / 0.82, 0.0, 1.0);\ntransformed.x += sin(uTime * 2.4 + kOrig.x * 0.6 + kOrig.z * 0.5 + kH * 2.5) * 0.14 * kH;\ntransformed.z += cos(uTime * 2.0 + kOrig.z * 0.6 + kH * 2.2) * 0.11 * kH;\n#endif"); }; const kelpInst = new THREE.InstancedMesh(kelpGeo, kelpMat, 6500); let kCnt = 0; for (let kl = 0; kl < 850 && kCnt < 6500; kl++) { const ka = hash2D(kl * 5.3, 2.7) * 6.283, kd = 760 + hash2D(kl * 3.9, 8.1) * 500, kx0 = Math.cos(ka) * kd, kz0 = Math.sin(ka) * kd, ky0 = window.getTerrainHeight(kx0, kz0); if (ky0 < -3.25 || ky0 > -0.22) continue; for (let m = 0; m < 32 && kCnt < 6500; m++) { const ma = hash2D(kl * 23 + m, 4.1) * 6.283, mr = hash2D(m, kl * 11) * 3.8, x = kx0 + Math.cos(ma) * mr, z = kz0 + Math.sin(ma) * mr, y = window.getTerrainHeight(x, z); if (y < -3.30 || y > -0.20) continue; dummy.position.set(x, y - 0.02, z); dummy.rotation.set(0, hash2D(m, 7.2) * 6.283, 0); const ks = 0.8 + hash2D(m, kl + 5.1) * 1.1; dummy.scale.set(ks, ks * (0.75 + hash2D(m, 9.3) * 0.85), ks); dummy.updateMatrix(); kelpInst.setMatrixAt(kCnt, dummy.matrix); tint.setHSL(0.28 + (hash2D(m, kl) - 0.5) * 0.06, 0.68, 0.24 + hash2D(kl, m) * 0.15); kelpInst.setColorAt(kCnt, tint); kCnt++; } } kelpInst.count = kCnt; kelpInst.instanceMatrix.needsUpdate = true; if (kelpInst.instanceColor) kelpInst.instanceColor.needsUpdate = true; kelpInst.matrixAutoUpdate = false; kelpInst.updateMatrix(); scene.add(kelpInst);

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













































































