export interface BrainPointCloudData {
  count: number;
  startPositions: Float32Array;
  targetPositions: Float32Array;
  swirlAxes: Float32Array;
  foldElevation: Float32Array;
  colorMix: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  detachers: Float32Array;
  linePositions: Float32Array;
  lineSeeds: Float32Array;
}

function createRng(seed = 202612) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Multi-octave domain-warped ridge function producing realistic cortical gyri crests
 * and sulci fissures across the brain surface.
 */
function corticalFoldField(x: number, y: number, z: number): number {
  const wx = x + 0.24 * Math.sin(y * 3.8 + z * 3.1);
  const wy = y + 0.24 * Math.cos(z * 4.1 - x * 3.3);
  const wz = z + 0.24 * Math.sin(x * 3.7 + y * 3.5);

  const f1 = 1.0 - Math.abs(Math.sin(wx * 5.8 + Math.cos(wy * 4.9 + wz * 4.3) * 1.15));
  const f2 = 1.0 - Math.abs(Math.sin(wz * 6.4 + Math.sin(wx * 5.2 - wy * 4.7) * 1.1));
  const f3 = 1.0 - Math.abs(Math.cos((wx + wy) * 8.1 - wz * 5.5));

  return 0.48 * f1 + 0.34 * f2 + 0.18 * f3; // [0..1], higher = bright gyrus ridge
}

export function generateAIBrainPointCloud(count: number): BrainPointCloudData {
  const rand = createRng(4096);

  const startPositions = new Float32Array(count * 3);
  const targetPositions = new Float32Array(count * 3);
  const swirlAxes = new Float32Array(count * 3);
  const foldElevation = new Float32Array(count);
  const colorMix = new Float32Array(count);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const detachers = new Float32Array(count);

  const cortexHubs: { x: number; y: number; z: number; hemisphere: number }[] = [];

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const regionPick = rand();

    // Dispersed atmospheric Phase 1 floating space (wide emerald universe around focal point)
    const spreadTheta = rand() * Math.PI * 2;
    const spreadPhi = Math.acos(2 * rand() - 1);
    const spreadRadius = 3.2 + Math.pow(rand(), 0.6) * 6.5;
    startPositions[i3] = Math.sin(spreadPhi) * Math.cos(spreadTheta) * spreadRadius * 1.35;
    startPositions[i3 + 1] = Math.cos(spreadPhi) * spreadRadius * 0.85;
    startPositions[i3 + 2] = Math.sin(spreadPhi) * Math.sin(spreadTheta) * spreadRadius * 0.9 - 0.5;

    // Swirl axis for organic curved trajectories in Phase 2
    const ax = (rand() - 0.5) * 2.0;
    const ay = 0.6 + rand() * 1.4;
    const az = (rand() - 0.5) * 2.0;
    const aLen = Math.hypot(ax, ay, az) || 1;
    swirlAxes[i3] = ax / aLen;
    swirlAxes[i3 + 1] = ay / aLen;
    swirlAxes[i3 + 2] = az / aLen;

    let tx = 0;
    let ty = 0;
    let tz = 0;
    let fold = 0.55;

    if (regionPick < 0.74) {
      // CEREBRAL CORTEX (Left & Right Hemispheres + Temporal Lobes + Sylvian Fissure)
      const hemi = rand() < 0.5 ? -1 : 1;
      // Bias slightly more points onto the folded outer cortical shell
      const isSurface = rand() < 0.78;
      const shellR = isSurface ? 0.88 + rand() * 0.14 : 0.42 + rand() * 0.46;

      // Sample half-sphere (ux >= 0 represents distance outward from midline fissure)
      const u = rand();
      const v = rand();
      const phi = u * Math.PI * 0.5; // [0..pi/2] so cos(phi) >= 0 -> outward from fissure
      const theta = v * Math.PI * 2;
      const ux = Math.cos(phi);
      const uy = Math.sin(phi) * Math.sin(theta);
      const uz = Math.sin(phi) * Math.cos(theta);

      // Longitudinal interhemispheric fissure (widens softly at crown & anterior pole)
      const fissureGap = 0.065 + 0.055 * Math.max(0, uy) + 0.03 * Math.max(0, uz);

      // Frontal pole tapers smoothly narrower than broad parietal-occipital dome
      const frontalTaper = uz > 0 ? 1.0 - 0.24 * Math.pow(uz, 1.4) : 1.0 - 0.1 * Math.pow(-uz, 1.6);

      // Base cerebral proportions (X width, Y height, Z front-to-back length)
      let x = hemi * (fissureGap + ux * 1.16 * frontalTaper * shellR);
      let y = uy * 1.04 * shellR + 0.18;
      const z = uz * 1.52 * shellR;

      // Flatten orbital frontal underside slightly & tuck occipital overhang
      if (y < 0.08 && z > -0.25) {
        y = 0.08 - (0.08 - y) * 0.48;
      }
      if (z < -0.55 && y < 0.0) {
        y += 0.26 * Math.pow((-z - 0.55) / 1.0, 1.2);
      }

      // Carve distinct Temporal Lobe bulge on lower lateral sides (z in [-0.25, 0.72])
      const temporalBand = Math.exp(-Math.pow((z - 0.22) / 0.52, 2)) * Math.exp(-Math.pow((uy + 0.28) / 0.36, 2));
      if (temporalBand > 0.12 && Math.abs(ux) > 0.35) {
        x += hemi * 0.18 * temporalBand * shellR;
        y -= 0.26 * temporalBand * shellR;
      }

      // Carve lateral Sylvian Fissure crease separating frontal/parietal operculum from temporal lobe
      const sylvianDist = Math.abs(y - (0.06 - 0.18 * z)) + (ux < 0.45 ? 0.5 : 0);
      if (z > -0.2 && z < 0.75 && sylvianDist < 0.13) {
        x -= hemi * 0.09 * (1.0 - sylvianDist / 0.13);
      }

      // Gyri & Sulci folds
      fold = corticalFoldField(x, y, z);
      const ridgePush = (fold - 0.46) * (isSurface ? 0.14 : 0.05);
      const nLen = Math.hypot(x, y - 0.1, z) || 1;
      tx = x + (x / nLen) * ridgePush;
      ty = y + ((y - 0.1) / nLen) * ridgePush;
      tz = z + (z / nLen) * ridgePush;

      if (isSurface && cortexHubs.length < 180 && rand() < 0.08) {
        cortexHubs.push({ x: tx, y: ty, z: tz, hemisphere: hemi });
      }
    } else if (regionPick < 0.89) {
      // CEREBELLUM (Tucked cleanly beneath occipital lobe with dense horizontal folia ridges)
      const hemi = rand() < 0.5 ? -1 : 1;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 0.72 + rand() * 0.28;

      const cx = Math.abs(Math.sin(phi) * Math.cos(theta)) * 0.56 * r + 0.06;
      const cy = Math.cos(phi) * 0.34 * r;
      const cz = Math.sin(phi) * Math.sin(theta) * 0.44 * r;

      const folia = 0.5 + 0.5 * Math.sin(cy * 36.0 + cz * 8.0);
      fold = 0.38 + 0.56 * folia;

      tx = hemi * (cx + folia * 0.025);
      ty = cy - 0.52;
      tz = cz - 0.82;
    } else if (regionPick < 0.945) {
      // BRAINSTEM (Pons bulge + tapering medulla stalk descending cleanly)
      const t = rand(); // 0 = bottom medulla, 1 = upper pons junction
      const angle = rand() * Math.PI * 2;
      const ponsBulge = Math.exp(-Math.pow((t - 0.65) / 0.22, 2)) * 0.085;
      const radius = (0.14 + 0.07 * t + ponsBulge) * (0.65 + rand() * 0.35);

      tx = Math.cos(angle) * radius;
      ty = -1.14 + t * 0.68;
      tz = -0.52 + t * 0.24 + Math.sin(angle) * radius * 0.85;
      fold = 0.55 + 0.25 * Math.sin(t * 20.0);
    } else {
      // CORPUS CALLOSUM & INTERNAL NEURAL PATHWAYS (Left <-> Right arch bridge)
      const archT = (rand() - 0.5) * 2.0; // -1..1 front-back along C-arch
      const hemiSpan = (rand() - 0.5) * 0.72;
      const jitter = (rand() - 0.5) * 0.09;
      tx = hemiSpan;
      ty = 0.16 - archT * archT * 0.28 + jitter;
      tz = archT * 0.62 + jitter;
      fold = 0.82; // Bright internal core pathways
    }

    targetPositions[i3] = tx;
    targetPositions[i3 + 1] = ty;
    targetPositions[i3 + 2] = tz;

    foldElevation[i] = fold;

    // Color role: mostly primary emerald (#22C55E / #10B981), bright ridges (#4ADE80),
    // occasional cyan AI synapses (#22D3EE) and subtle purple highlights (#A78BFA)
    const cRoll = rand();
    if (cRoll < 0.78) {
      colorMix[i] = 0.0 + rand() * 0.45; // Emerald -> Bright green
    } else if (cRoll < 0.92) {
      colorMix[i] = 0.68 + rand() * 0.14; // AI Cyan (#22D3EE) highlight
    } else {
      colorMix[i] = 0.9 + rand() * 0.1; // Subtle Purple (#A78BFA) synapse accent
    }

    sizes[i] = (regionPick >= 0.945 ? 1.5 : 0.85) + rand() * 1.65;
    phases[i] = rand() * Math.PI * 2;
    // Mark ~14% outer particles as gentle Phase 4 living detachers
    detachers[i] = rand() < 0.14 ? 0.5 + rand() * 0.8 : 0.0;
  }

  // Build delicate neural filament links between nearby cortical hubs + cross-hemisphere callosum links
  const edges: number[] = [];
  const seeds: number[] = [];
  const maxEdges = 260;

  for (let a = 0; a < cortexHubs.length && edges.length / 6 < maxEdges; a++) {
    const ha = cortexHubs[a];
    for (let b = a + 1; b < cortexHubs.length && edges.length / 6 < maxEdges; b++) {
      const hb = cortexHubs[b];
      const dx = ha.x - hb.x;
      const dy = ha.y - hb.y;
      const dz = ha.z - hb.z;
      const d = Math.hypot(dx, dy, dz);
      const sameHemiLink = ha.hemisphere === hb.hemisphere && d > 0.18 && d < 0.54;
      const bridgeLink = ha.hemisphere !== hb.hemisphere && d < 0.62 && ha.y > -0.1;

      if ((sameHemiLink || bridgeLink) && rand() < 0.45) {
        edges.push(ha.x, ha.y, ha.z, hb.x, hb.y, hb.z);
        seeds.push(rand() * Math.PI * 2, rand() * Math.PI * 2);
      }
    }
  }

  return {
    count,
    startPositions,
    targetPositions,
    swirlAxes,
    foldElevation,
    colorMix,
    sizes,
    phases,
    detachers,
    linePositions: new Float32Array(edges),
    lineSeeds: new Float32Array(seeds),
  };
}
