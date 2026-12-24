'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { getDeviceDpiProfile } from '@/lib/ui/dpi';
import './SpecularButton.css';

const PAD = 24;
const TAU = Math.PI * 2;

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uRadius;
uniform float uPx;
uniform float uSpot;
uniform vec2 uEntry;
uniform vec3 uLineColor;
uniform vec3 uBaseColor;
uniform float uIntensity;
uniform vec2 uWindow;
uniform float uThickness;
uniform float uGlow;
out vec4 outColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float loopPosition(vec2 p, vec2 b, float r) {
  vec2 inner = b - r;
  float arc = 1.5707963 * r;
  float quarter = inner.x + inner.y + arc;
  vec2 a = abs(p);
  vec2 q = a - inner;
  float s = q.x > 0.0 && q.y > 0.0
    ? inner.y + atan(q.y, q.x) * r
    : (q.x > q.y ? min(a.y, inner.y) : inner.y + arc + inner.x - min(a.x, inner.x));
  if (p.x < 0.0) s = p.y >= 0.0 ? 2.0 * quarter - s : 2.0 * quarter + s;
  else if (p.y < 0.0) s = 4.0 * quarter - s;
  return s / max(4.0 * quarter, 0.0001);
}

float lobe(float position, float center) {
  float gap = abs(fract(position - center + 0.5) - 0.5);
  return 1.0 - smoothstep(uWindow.x, uWindow.x + uWindow.y, gap);
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float d = roundedBox(p, uHalf, uRadius);
  float position = loopPosition(p, uHalf, uRadius);
  float key = lobe(position, uSpot);
  float back = lobe(position, uSpot + 0.5);
  float streak = key + back * 0.45;
  float width = max(uThickness * uPx * mix(1.0, max(key, back), 0.6), 0.35);
  float band = smoothstep(-width - 0.6, -width + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float hair = smoothstep(-uPx - 0.6, -uPx + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float inside = 1.0 - smoothstep(-0.6, 0.6, d);
  vec2 pool = (p - uEntry) / (uHalf.y * vec2(1.6, 1.1));
  float glow = streak * 0.2 * exp(-abs(d + width * 0.5) / (5.0 * uPx)) + inside * 0.08 * exp(-dot(pool, pool));
  float light = clamp((band * streak + glow * uGlow) * uIntensity, 0.0, 1.0);
  vec4 base = vec4(uBaseColor, 1.0) * hair * 0.6;
  outColor = vec4(uLineColor, 1.0) * light + base * (1.0 - light);
}`;

const UNIFORMS = [
  'uCenter',
  'uHalf',
  'uRadius',
  'uPx',
  'uSpot',
  'uEntry',
  'uLineColor',
  'uBaseColor',
  'uIntensity',
  'uWindow',
  'uThickness',
  'uGlow',
] as const;

type UniformName = (typeof UNIFORMS)[number];

interface SharedSpecularRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  uniforms: Record<UniformName, WebGLUniformLocation | null>;
}

let sharedRenderer: SharedSpecularRenderer | null | undefined;
let sharedProbe: CanvasRenderingContext2D | null = null;
const colorCache = new Map<string, [number, number, number]>();

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const wrap = (value: number) => value - Math.floor(value);

const loopPosition = (x: number, y: number, halfX: number, halfY: number, r: number) => {
  const innerX = halfX - r;
  const innerY = halfY - r;
  const arc = (Math.PI / 2) * r;
  const quarter = innerX + innerY + arc;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const qx = ax - innerX;
  const qy = ay - innerY;
  let s: number;
  if (qx > 0 && qy > 0) s = innerY + Math.atan2(qy, qx) * r;
  else if (qx > qy) s = Math.min(ay, innerY);
  else s = innerY + arc + innerX - Math.min(ax, innerX);
  if (x < 0) s = y >= 0 ? 2 * quarter - s : 2 * quarter + s;
  else if (y < 0) s = 4 * quarter - s;
  return wrap(s / Math.max(4 * quarter, 0.0001));
};

const rimPoint = (position: number, halfX: number, halfY: number, r: number) => {
  const innerX = halfX - r;
  const innerY = halfY - r;
  const arc = (Math.PI / 2) * r;
  const quarter = innerX + innerY + arc;
  let s = wrap(position) * 4 * quarter;
  let signX = 1;
  let signY = 1;
  if (s > 3 * quarter) {
    s = 4 * quarter - s;
    signY = -1;
  } else if (s > 2 * quarter) {
    s -= 2 * quarter;
    signX = -1;
    signY = -1;
  } else if (s > quarter) {
    s = 2 * quarter - s;
    signX = -1;
  }
  let x = innerX - (s - innerY - arc);
  let y = halfY;
  if (s <= innerY) {
    x = halfX;
    y = s;
  } else if (s <= innerY + arc) {
    const angle = (s - innerY) / Math.max(r, 0.0001);
    x = innerX + Math.cos(angle) * r;
    y = innerY + Math.sin(angle) * r;
  }
  return [x * signX, y * signY] as const;
};

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const link = (gl: WebGL2RenderingContext) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
};

/**
 * Single shared offscreen WebGL2 renderer so pages with many buttons never exceed
 * browser WebGL context limits or recompile shaders per button.
 */
function getSharedRenderer(): SharedSpecularRenderer | null {
  if (typeof document === 'undefined') return null;
  if (sharedRenderer && !sharedRenderer.gl.isContextLost()) {
    return sharedRenderer;
  }
  if (sharedRenderer === null) return null;

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    sharedRenderer = null;
    return null;
  }

  const program = link(gl);
  if (!program) {
    sharedRenderer = null;
    return null;
  }

  const uniforms = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);

  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  if (!buffer || !vao) {
    gl.deleteProgram(program);
    sharedRenderer = null;
    return null;
  }

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  sharedRenderer = { canvas, gl, program, vao, uniforms };
  return sharedRenderer;
}

const toRgb = (value: string): [number, number, number] => {
  const cached = colorCache.get(value);
  if (cached) return cached;
  let rgb: [number, number, number] = [1, 1, 1];
  if (typeof document !== 'undefined') {
    if (!sharedProbe) {
      sharedProbe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    }
    if (sharedProbe) {
      sharedProbe.clearRect(0, 0, 1, 1);
      sharedProbe.fillStyle = '#000000';
      sharedProbe.fillStyle = value;
      sharedProbe.fillRect(0, 0, 1, 1);
      const [r, g, b] = sharedProbe.getImageData(0, 0, 1, 1).data;
      rgb = [r / 255, g / 255, b / 255];
    }
  }
  colorCache.set(value, rgb);
  return rgb;
};

export type SpecularButtonSize = 'sm' | 'md' | 'lg' | 'custom';
export type SpecularButtonVariant = 'glass' | 'blue';

export interface SpecularButtonProps {
  children?: React.ReactNode;
  variant?: SpecularButtonVariant;
  size?: SpecularButtonSize;
  radius?: number;
  tint?: string;
  tintOpacity?: number;
  blur?: number;
  textColor?: string;
  lineColor?: string;
  baseColor?: string;
  intensity?: number;
  idleIntensity?: number;
  shineSize?: number;
  shineFade?: number;
  thickness?: number;
  glow?: number;
  speed?: number;
  followMouse?: boolean;
  proximity?: number;
  autoAnimate?: boolean;
  disabled?: boolean;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  style?: React.CSSProperties;
  title?: string;
  'aria-label'?: string;
}

export function SpecularButton({
  children = 'Get Started',
  variant = 'glass',
  size = 'lg',
  radius,
  tint,
  tintOpacity,
  blur = 0,
  textColor,
  lineColor,
  baseColor,
  intensity,
  idleIntensity,
  shineSize,
  shineFade,
  thickness,
  glow,
  speed = 0.35,
  followMouse = true,
  proximity = 250,
  autoAnimate = false,
  disabled = false,
  href,
  onClick,
  className = '',
  type = 'button',
  style,
  ...rest
}: SpecularButtonProps) {
  const isBlue = variant === 'blue';
  const resolvedRadius = radius ?? (isBlue ? 9999 : 18);
  const resolvedTint = tint ?? (isBlue ? '#163a84' : '#ffffff');
  const resolvedTintOpacity = tintOpacity ?? (isBlue ? 0.95 : 0.04);
  const resolvedTextColor = textColor ?? (isBlue ? '#ffffff' : '#f5f5f5');
  const resolvedLineColor = lineColor ?? '#ffffff';
  const resolvedBaseColor = baseColor ?? (isBlue ? '#60a5fa' : '#525252');
  const resolvedIntensity = intensity ?? (isBlue ? 1.15 : 1);
  const resolvedIdleIntensity = idleIntensity ?? (isBlue ? 0.45 : 0.35);
  const resolvedShineSize = shineSize ?? (isBlue ? 12 : 10);
  const resolvedShineFade = shineFade ?? (isBlue ? 36 : 34);
  const resolvedThickness = thickness ?? (isBlue ? 1.4 : 1.2);
  const resolvedGlow = glow ?? (isBlue ? 1.1 : 1);

  const elementRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const settings = {
    radius: Math.max(0, resolvedRadius),
    lineColor: String(resolvedLineColor),
    baseColor: String(resolvedBaseColor),
    intensity: Math.max(0, resolvedIntensity),
    idleIntensity: clamp(resolvedIdleIntensity, 0, 1),
    shineSize: Math.max(0, resolvedShineSize),
    shineFade: Math.max(0, resolvedShineFade),
    thickness: Math.max(0, resolvedThickness),
    glow: Math.max(0, resolvedGlow),
    speed,
    followMouse,
    proximity: Math.max(1, proximity),
    autoAnimate,
    disabled,
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const button = elementRef.current;
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext('2d');
    const shared = getSharedRenderer();
    if (!button || !canvas || !ctx2d || !shared) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const view = { width: 1, height: 1, ratio: 1 };
    const pointer = { x: 0, y: 0, known: false, wasNear: false };
    const state = { spot: 0, level: 0, press: 0, ready: false };
    let cachedRect: DOMRect | null = null;
    let raf = 0;
    let last = 0;
    let visible = true;

    const cornerRadius = (s: typeof settings) => Math.min(s.radius, view.width / 2, view.height / 2);

    const restSpot = (s: typeof settings) => {
      const r = cornerRadius(s);
      const inset = r * (1 - Math.SQRT1_2);
      return loopPosition(
        inset - view.width / 2,
        view.height / 2 - inset,
        view.width / 2,
        view.height / 2,
        r
      );
    };

    const isWithinProximity = (px: number, py: number, pad: number) => {
      if (!cachedRect) cachedRect = button.getBoundingClientRect();
      return (
        px >= cachedRect.left - pad &&
        px <= cachedRect.right + pad &&
        py >= cachedRect.top - pad &&
        py <= cachedRect.bottom + pad
      );
    };

    const aim = (s: typeof settings) => {
      if (!s.followMouse || s.disabled || !pointer.known) return null;
      const rect = (cachedRect = button.getBoundingClientRect());
      const scale = rect.width / view.width || 1;
      const halfX = view.width / 2;
      const halfY = view.height / 2;
      const x = (pointer.x - rect.left - rect.width / 2) / scale;
      const y = (rect.top + rect.height / 2 - pointer.y) / scale;
      const distance = Math.hypot(
        Math.max(Math.abs(x) - halfX, 0),
        Math.max(Math.abs(y) - halfY, 0)
      );
      const t = clamp(1 - distance / s.proximity, 0, 1);
      const near = t * t * (3 - 2 * t);
      const nearest = loopPosition(x, y, halfX, halfY, cornerRadius(s));
      if (distance > 0) return { spot: nearest, near };
      const depth = clamp(
        Math.min(halfX - Math.abs(x), halfY - Math.abs(y)) / (halfY * 0.8),
        0,
        1
      );
      const sway = restSpot(s) - (x / halfX) * 0.06 - (y / halfY) * 0.02;
      const offset = sway - nearest - Math.round(sway - nearest);
      return { spot: wrap(nearest + offset * depth * depth * (3 - 2 * depth)), near };
    };

    const draw = (s: typeof settings) => {
      const { width, height } = view;
      const targetW = canvas.width;
      const targetH = canvas.height;
      if (targetW < 1 || targetH < 1) return;

      const { canvas: glCanvas, gl, program, vao, uniforms } = shared;
      if (glCanvas.width < targetW || glCanvas.height < targetH) {
        glCanvas.width = Math.max(glCanvas.width, targetW);
        glCanvas.height = Math.max(glCanvas.height, targetH);
      }

      const scaleX = targetW / (width + PAD * 2);
      const scaleY = targetH / (height + PAD * 2);
      gl.viewport(0, 0, targetW, targetH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uniforms.uCenter, (PAD + width / 2) * scaleX, (PAD + height / 2) * scaleY);
      gl.uniform2f(uniforms.uHalf, (width / 2) * scaleX, (height / 2) * scaleY);
      gl.uniform1f(uniforms.uRadius, Math.min(s.radius, width / 2, height / 2) * scaleX);
      gl.uniform1f(uniforms.uPx, view.ratio);
      const r = Math.min(s.radius, width / 2, height / 2);
      const [rimX, rimY] = rimPoint(state.spot, width / 2, height / 2, r);
      const pull =
        1 -
        Math.min(0.35 * (height / 2), Math.hypot(rimX, rimY)) /
          Math.max(Math.hypot(rimX, rimY), 0.0001);
      gl.uniform1f(uniforms.uSpot, state.spot);
      gl.uniform2f(uniforms.uEntry, rimX * pull * scaleX, rimY * pull * scaleY);
      gl.uniform3fv(uniforms.uLineColor, toRgb(s.lineColor));
      gl.uniform3fv(uniforms.uBaseColor, toRgb(s.baseColor));
      gl.uniform1f(uniforms.uIntensity, s.intensity * (state.level + state.press * 0.8));
      gl.uniform2f(
        uniforms.uWindow,
        s.shineSize / 360 + state.press * 0.06,
        s.shineFade / 360 + 0.0001
      );
      gl.uniform1f(uniforms.uThickness, s.thickness);
      gl.uniform1f(uniforms.uGlow, s.glow);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);

      // Copy rendered region from the shared offscreen WebGL canvas
      // (glCanvas coordinates start at bottom-left, 2D canvas drawImage copies top-left)
      const srcY = glCanvas.height - targetH;
      ctx2d.clearRect(0, 0, targetW, targetH);
      ctx2d.drawImage(glCanvas, 0, srcY, targetW, targetH, 0, 0, targetW, targetH);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const s = settingsRef.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = aim(s);
      const spinning = s.autoAnimate && !reduce;
      const steering = !!target && target.near > 0;
      if (!state.ready) {
        state.spot = restSpot(s);
        state.level = s.autoAnimate ? 1 : s.idleIntensity;
        state.ready = true;
      }
      let diff = 0;
      if (spinning && !steering) state.spot = wrap(state.spot + (s.speed / TAU) * dt);
      else {
        diff = (steering ? target.spot : restSpot(s)) - state.spot;
        diff -= Math.round(diff);
        state.spot = wrap(state.spot + diff * (1 - Math.exp(-dt * 8)));
      }
      const level = s.autoAnimate
        ? 1
        : s.idleIntensity + (1 - s.idleIntensity) * (target ? target.near : 0);
      state.level += (level - state.level) * (1 - Math.exp(-dt * 7));
      state.press *= Math.exp(-dt * 5);
      draw(s);
      const settling =
        Math.abs(diff) > 0.0002 ||
        Math.abs(level - state.level) > 0.001 ||
        state.press > 0.002;
      if (settling || (spinning && !steering)) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const invalidateRect = () => {
      cachedRect = null;
    };

    const measure = (entry?: ResizeObserverEntry) => {
      const box = entry?.borderBoxSize?.[0];
      view.width = Math.max(1, box ? box.inlineSize : button.offsetWidth);
      view.height = Math.max(1, box ? box.blockSize : button.offsetHeight);
      view.ratio = getDeviceDpiProfile().canvasDpr;
      canvas.width = Math.max(1, Math.round((view.width + PAD * 2) * view.ratio));
      canvas.height = Math.max(1, Math.round((view.height + PAD * 2) * view.ratio));
      cachedRect = button.getBoundingClientRect();
      if (state.ready) draw(settingsRef.current);
      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
      const s = settingsRef.current;
      const near = visible && s.followMouse && !s.disabled && isWithinProximity(pointer.x, pointer.y, s.proximity + 32);
      if (near || pointer.wasNear) {
        pointer.wasNear = near;
        wake();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
      pointer.wasNear = true;
      if (!settingsRef.current.disabled) state.press = 1;
      wake();
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      pointer.known = false;
      if (pointer.wasNear) {
        pointer.wasNear = false;
        wake();
      }
    };

    const onPointerLeave = () => {
      pointer.known = false;
      if (pointer.wasNear) {
        pointer.wasNear = false;
        wake();
      }
    };

    const resizeObserver = new ResizeObserver((entries) =>
      measure(entries[entries.length - 1])
    );
    resizeObserver.observe(button);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        cachedRect = button.getBoundingClientRect();
        last = 0;
        wake();
      }
    });
    intersection.observe(button);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true, capture: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    button.addEventListener('pointerdown', onPointerDown);
    measure();
    wakeRef.current = wake;

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('scroll', invalidateRect, true);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      button.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  });

  const sizeClass = size === 'custom' ? '' : ` specular-button--${size}`;
  const variantClass = isBlue ? ' specular-button--blue' : '';
  const combinedClassName = `specular-button${sizeClass}${variantClass}${
    className ? ` ${className}` : ''
  }`;

  const inlineStyle = {
    '--sb-radius': `${resolvedRadius}px`,
    '--sb-tint': resolvedTint,
    '--sb-tint-opacity': resolvedTintOpacity,
    '--sb-blur': `${blur}px`,
    '--sb-text-color': resolvedTextColor,
    ...style,
  } as React.CSSProperties;

  const content = (
    <>
      <canvas ref={canvasRef} className="specular-button__light" aria-hidden="true" />
      <span className="specular-button__label">{children}</span>
    </>
  );

  if (href && !disabled) {
    if (href.startsWith('/api/')) {
      return (
        <a
          ref={elementRef as React.Ref<HTMLAnchorElement>}
          href={href}
          onClick={onClick}
          className={combinedClassName}
          style={inlineStyle}
          {...rest}
        >
          {content}
        </a>
      );
    }

    return (
      <Link
        ref={elementRef as React.Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick}
        className={combinedClassName}
        style={inlineStyle}
        {...rest}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={elementRef as React.Ref<HTMLButtonElement>}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={combinedClassName}
      style={inlineStyle}
      {...rest}
    >
      {content}
    </button>
  );
}

export default SpecularButton;
