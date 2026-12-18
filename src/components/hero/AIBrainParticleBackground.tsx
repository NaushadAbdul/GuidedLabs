'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { generateAIBrainPointCloud } from '@/lib/webgl/brainGeometry';

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aStartPos;
  attribute vec3 aTargetPos;
  attribute vec3 aSwirlAxis;
  attribute float aFoldElevation;
  attribute float aColorMix;
  attribute float aSize;
  attribute float aPhase;
  attribute float aDetacher;

  uniform float uTime;
  uniform float uCycle;
  uniform float uPixelRatio;
  uniform float uScrollFactor;
  uniform vec3 uMouseLocal;
  uniform float uHoverActive;
  uniform float uBaseScale;

  varying float vColorMix;
  varying float vAlpha;
  varying float vPulse;
  varying float vFold;

  float smoothRange(float edge0, float edge1, float x) {
    float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    float cycleT = mod(uTime, uCycle);

    // Phase 1 (0..2.2s): Floating dispersion
    // Phase 2 (2.2..6.0s): Organic curved swirl assembly into Brain
    // Phase 3 & 4 (6.0..22.5s): Complete Living Brain with waves & detaching orbital trails
    // Phase 4b (22.5..25.0s -> 28.0s): Graceful partial dispersion & reformation loop
    float formIn = smoothRange(2.0, 6.2, cycleT);
    float partialDisperse = smoothRange(22.2, 24.8, cycleT) * (1.0 - smoothRange(25.2, 27.8, cycleT));
    float morph = clamp(formIn - partialDisperse * 0.62, 0.0, 1.0);

    // Gentle floating motion in dispersed space
    vec3 floatOffset = vec3(
      sin(uTime * 0.35 + aPhase) * 0.32,
      cos(uTime * 0.28 + aPhase * 1.3) * 0.28,
      sin(uTime * 0.22 + aPhase * 0.7) * 0.30
    );
    vec3 startP = aStartPos + floatOffset;

    // Micro neural breathing on formed brain surface
    float brainLivingWeight = smoothRange(5.2, 8.0, cycleT) * (1.0 - partialDisperse);
    vec3 surfaceDrift = vec3(
      sin(uTime * 1.15 + aPhase + aTargetPos.y * 2.5),
      cos(uTime * 0.95 + aPhase + aTargetPos.z * 2.5),
      sin(uTime * 1.05 + aPhase + aTargetPos.x * 2.5)
    ) * (0.016 + 0.012 * aFoldElevation) * brainLivingWeight;

    // Phase 4 outer particles occasionally detach, orbit, and return cleanly
    float detachPulse = max(0.0, sin(uTime * 0.72 + aPhase * 2.1)) * step(0.1, aDetacher);
    float detachWave = detachPulse * smoothRange(10.0, 14.0, cycleT) * (1.0 - partialDisperse);
    vec3 radialDir = normalize(aTargetPos + vec3(0.001));
    vec3 targetP = aTargetPos + surfaceDrift + radialDir * (detachWave * aDetacher * 0.72);

    // Curved helical swirl path during Phase 2 transition (never straight lines)
    float arcStrength = sin(morph * 3.14159265);
    vec3 delta = targetP - startP;
    vec3 swirlOffset = cross(delta, aSwirlAxis) * (0.58 * arcStrength) + aSwirlAxis * (0.35 * arcStrength);

    vec3 pos = mix(startP, targetP, morph) + swirlOffset;

    // Subtle pointer hover proximity brightening & gentle surface excitation
    float hoverDist = distance(pos, uMouseLocal);
    float hoverBoost = uHoverActive * smoothRange(1.25, 0.0, hoverDist);
    pos += normalize(pos + vec3(0.001)) * (hoverBoost * 0.055);

    // Traveling AI surface energy waves across formed brain
    float wavePhase = pos.z * 2.3 - pos.y * 1.7 + pos.x * 1.1 - uTime * (2.2 + uScrollFactor * 1.2);
    float energyWave = pow(max(0.0, sin(wavePhase)), 6.0) * brainLivingWeight;
    float pulse = clamp(energyWave * 0.95 + hoverBoost * 0.9, 0.0, 1.35);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthScale = clamp(4.8 / max(1.2, -mvPosition.z), 0.45, 2.2);
    float basePointSize = aSize * mix(0.85, 1.12, morph) * uBaseScale;
    gl_PointSize = clamp(basePointSize * (1.0 + pulse * 0.55) * depthScale * uPixelRatio, 1.2, 16.0);

    // Deep sulci are slightly softer; gyri crests & pulses shine brightest
    float depthAlpha = clamp(1.18 - (-mvPosition.z - 2.5) * 0.11, 0.22, 1.0);
    float foldAlpha = mix(0.42, 1.0, aFoldElevation);
    float phaseAlpha = mix(0.55, 0.96, morph);

    vAlpha = depthAlpha * mix(0.75, foldAlpha, morph) * phaseAlpha * (1.0 + pulse * 0.45);
    vColorMix = aColorMix;
    vPulse = pulse;
    vFold = aFoldElevation;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vColorMix;
  varying float vAlpha;
  varying float vPulse;
  varying float vFold;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Soft glowing circular halo with bright pinpoint core
    float core = exp(-dist * dist * 18.0);
    float halo = smoothstep(0.5, 0.05, dist) * 0.55;
    float intensity = clamp(core + halo, 0.0, 1.0);

    vec3 emeraldGlow = vec3(0.063, 0.725, 0.506);   // #10B981
    vec3 primaryGreen = vec3(0.133, 0.773, 0.369);  // #22C55E
    vec3 brightGreen = vec3(0.290, 0.871, 0.502);   // #4ADE80
    vec3 aiCyan = vec3(0.133, 0.827, 0.933);        // #22D3EE
    vec3 purpleSynapse = vec3(0.655, 0.545, 0.980); // #A78BFA

    vec3 col = mix(emeraldGlow, primaryGreen, smoothstep(0.0, 0.35, vColorMix));
    col = mix(col, brightGreen, smoothstep(0.45, 0.85, vFold) * 0.75);

    if (vColorMix > 0.62 && vColorMix < 0.86) {
      col = mix(col, aiCyan, 0.78);
    } else if (vColorMix >= 0.86) {
      col = mix(col, purpleSynapse, 0.72);
    }

    // Energy wave & hover excitation shift toward luminous bright green / cyan highlight
    vec3 pulseColor = mix(brightGreen, aiCyan, 0.35);
    col = mix(col, pulseColor, clamp(vPulse * 0.65, 0.0, 0.85));

    gl_FragColor = vec4(col * (0.95 + core * 0.45), intensity * clamp(vAlpha, 0.0, 0.95));
  }
`;

const LINE_VERTEX_SHADER = /* glsl */ `
  attribute float aLineSeed;
  uniform float uTime;
  uniform float uCycle;
  varying float vLineGlow;

  float smoothRange(float edge0, float edge1, float x) {
    float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    float cycleT = mod(uTime, uCycle);
    float formVis = smoothRange(5.0, 8.2, cycleT) * (1.0 - smoothRange(22.0, 24.4, cycleT));
    float reformVis = smoothRange(25.8, 27.9, cycleT);
    float visibility = max(formVis, reformVis);

    float pulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 2.4 + aLineSeed * 6.283 + position.z * 2.2), 3.0);
    vLineGlow = visibility * pulse;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LINE_FRAGMENT_SHADER = /* glsl */ `
  varying float vLineGlow;

  void main() {
    if (vLineGlow < 0.01) discard;
    vec3 col = mix(vec3(0.063, 0.725, 0.506), vec3(0.133, 0.827, 0.933), vLineGlow * 0.45);
    gl_FragColor = vec4(col, vLineGlow * 0.24);
  }
`;

export function AIBrainParticleBackground({
  fixed = false,
  subtle = false,
}: {
  fixed?: boolean;
  subtle?: boolean;
} = {}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobileInit = window.innerWidth < 768;
    const particleCount = isMobileInit ? 1900 : 5200;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 60);
    camera.position.set(0, 0.1, 6.2);

    const brainData = generateAIBrainPointCloud(particleCount);

    // Particle BufferGeometry
    const pointsGeometry = new THREE.BufferGeometry();
    const dummyPos = new Float32Array(particleCount * 3); // position attribute required by Three.js bounds
    dummyPos.set(brainData.targetPositions);

    pointsGeometry.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    pointsGeometry.setAttribute('aStartPos', new THREE.BufferAttribute(brainData.startPositions, 3));
    pointsGeometry.setAttribute('aTargetPos', new THREE.BufferAttribute(brainData.targetPositions, 3));
    pointsGeometry.setAttribute('aSwirlAxis', new THREE.BufferAttribute(brainData.swirlAxes, 3));
    pointsGeometry.setAttribute('aFoldElevation', new THREE.BufferAttribute(brainData.foldElevation, 1));
    pointsGeometry.setAttribute('aColorMix', new THREE.BufferAttribute(brainData.colorMix, 1));
    pointsGeometry.setAttribute('aSize', new THREE.BufferAttribute(brainData.sizes, 1));
    pointsGeometry.setAttribute('aPhase', new THREE.BufferAttribute(brainData.phases, 1));
    pointsGeometry.setAttribute('aDetacher', new THREE.BufferAttribute(brainData.detachers, 1));

    const CYCLE_SECONDS = 28.0;
    const pointsMaterial = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: reducedMotion ? 9.5 : 0.0 },
        uCycle: { value: CYCLE_SECONDS },
        uPixelRatio: { value: dpr },
        uScrollFactor: { value: 0.0 },
        uMouseLocal: { value: new THREE.Vector3(0, 0, 0) },
        uHoverActive: { value: 0.0 },
        uBaseScale: { value: isMobileInit ? 0.85 : 1.0 },
      },
    });

    const brainPoints = new THREE.Points(pointsGeometry, pointsMaterial);
    brainPoints.frustumCulled = false;

    // Neural Connection Filaments
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(brainData.linePositions, 3));
    lineGeometry.setAttribute('aLineSeed', new THREE.BufferAttribute(brainData.lineSeeds, 1));

    const lineMaterial = new THREE.ShaderMaterial({
      vertexShader: LINE_VERTEX_SHADER,
      fragmentShader: LINE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: reducedMotion ? 9.5 : 0.0 },
        uCycle: { value: CYCLE_SECONDS },
      },
    });

    const neuralLines = new THREE.LineSegments(lineGeometry, lineMaterial);
    neuralLines.frustumCulled = false;

    const brainGroup = new THREE.Group();
    brainGroup.add(brainPoints);
    brainGroup.add(neuralLines);
    scene.add(brainGroup);

    // Responsive positioning: right side on desktop (clear negative space for left headline), scaled neatly on mobile
    const updateLayout = () => {
      if (!renderer || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      pointsMaterial.uniforms.uPixelRatio.value = nextDpr;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      if (w >= 1024) {
        // Right side hero stage leaving crisp space for left headline & buttons
        brainGroup.position.set(1.52, 0.08, 0.0);
        brainGroup.scale.setScalar(1.06);
        pointsMaterial.uniforms.uBaseScale.value = 1.02;
      } else if (w >= 640) {
        brainGroup.position.set(0.65, -0.32, -0.5);
        brainGroup.scale.setScalar(0.84);
        pointsMaterial.uniforms.uBaseScale.value = 0.92;
      } else {
        brainGroup.position.set(0.0, -0.45, -1.0);
        brainGroup.scale.setScalar(0.72);
        pointsMaterial.uniforms.uBaseScale.value = 0.84;
      }
    };
    updateLayout();

    // Mouse interaction & ray hover tracking (never intercepts clicks!)
    const pointerTarget = { x: 0, y: 0, ndcX: 0, ndcY: 0, inside: false };
    const pointerCurrent = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const brainPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const intersectWorld = new THREE.Vector3();
    const localMouseVec = new THREE.Vector3();

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      pointerTarget.x = nx;
      pointerTarget.y = ny;
      pointerTarget.ndcX = nx;
      pointerTarget.ndcY = ny;
      pointerTarget.inside = Math.abs(nx) <= 1.0 && Math.abs(ny) <= 1.0;
    };

    const onPointerLeave = () => {
      pointerTarget.inside = false;
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      pointsMaterial.uniforms.uScrollFactor.value = Math.min(1.0, window.scrollY / maxScroll);
    };

    window.addEventListener('resize', updateLayout, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    let lastTick = performance.now();
    let elapsed = reducedMotion ? 9.5 : 0.0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      if (!reducedMotion) {
        elapsed += dt;
      }

      // Smooth pointer tilt
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.04;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.04;

      // Slow, elegant 3D rotation displaying both hemispheres & temporal folds
      brainGroup.rotation.y = (reducedMotion ? 0.45 : elapsed * 0.16) + pointerCurrent.x * 0.24;
      brainGroup.rotation.x = 0.12 + Math.sin(elapsed * 0.22) * 0.05 - pointerCurrent.y * 0.14;

      // Map cursor onto brain plane to gently excite nearby synapses on hover
      if (pointerTarget.inside) {
        pointerNdc.set(pointerTarget.ndcX, pointerTarget.ndcY);
        raycaster.setFromCamera(pointerNdc, camera);
        brainPlane.constant = -brainGroup.position.z;
        if (raycaster.ray.intersectPlane(brainPlane, intersectWorld)) {
          localMouseVec.copy(intersectWorld);
          brainGroup.worldToLocal(localMouseVec);
          pointsMaterial.uniforms.uMouseLocal.value.copy(localMouseVec);
          pointsMaterial.uniforms.uHoverActive.value += (1.0 - pointsMaterial.uniforms.uHoverActive.value) * 0.08;
        }
      } else {
        pointsMaterial.uniforms.uHoverActive.value += (0.0 - pointsMaterial.uniforms.uHoverActive.value) * 0.06;
      }

      pointsMaterial.uniforms.uTime.value = elapsed;
      lineMaterial.uniforms.uTime.value = elapsed;

      renderer!.render(scene, camera);

      if (!reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        lastTick = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (reducedMotion) {
      renderFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      pointsGeometry.dispose();
      pointsMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 z-0 overflow-hidden`}
      style={subtle ? { opacity: 0.58 } : undefined}
    />
  );
}
