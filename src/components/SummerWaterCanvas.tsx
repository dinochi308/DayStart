import React, { useEffect, useRef, useState } from 'react';

interface SummerWaterCanvasProps {
  imageUrl: string;
  scrimColor: string;
}

/** Max simultaneous ripple disturbances injected into the shader. */
const MAX_DROPS = 8;
/** Seconds a ripple lives before it has fully decayed. */
const MAX_AGE = 2.6;
/** Internal canvas resolution factor (kept <= 1x DPR to stay extremely cheap). */
const RENDER_SCALE = 0.65;
/** Pointer-move throttle: min interval + min travel distance between drops. */
const MOVE_THROTTLE_MS = 90;
const MOVE_MIN_DIST = 26;

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Single-pass refraction shader: sums damped radial waves emitted by active
 * drops and uses their gradient as a UV displacement on the background texture.
 * Softness comes purely from analytic gaussian envelopes (no blur filters).
 */
const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uCover;
uniform float uAspect;
uniform float uTime;
uniform vec4 uDrops[${MAX_DROPS}];

void main() {
  vec2 disp = vec2(0.0);
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    float age = uTime - uDrops[i].z;
    if (age > 0.0 && age < ${MAX_AGE.toFixed(2)}) {
      vec2 dv = vUv - uDrops[i].xy;
      dv.x *= uAspect;
      float d = length(dv);
      float radius = age * 0.36;
      float band = 0.08 + age * 0.06;
      float x = (d - radius) / band;
      float ring = exp(-x * x);
      float decay = exp(-age * 1.15) * exp(-d * 2.2);
      float wave = sin((d - radius) * 52.0) * ring * decay;
      vec2 dir = d > 0.0001 ? dv / d : vec2(0.0);
      disp += dir * wave * uDrops[i].w;
    }
  }
  vec2 duv = disp;
  duv.x /= uAspect;
  vec2 sampleUv = 0.5 + (vUv - 0.5) * uCover + duv * 0.022;
  sampleUv = clamp(sampleUv, 0.002, 0.998);
  vec3 col = texture2D(uTex, sampleUv).rgb;
  // Soft cool glint on wave crests so refraction reads as shimmering water light.
  float crest = clamp(length(disp) * 2.4, 0.0, 1.0);
  col += vec3(0.72, 0.90, 0.96) * crest * 0.12;
  gl_FragColor = vec4(col, 1.0);
}
`;

interface Drop {
  x: number;
  y: number;
  t: number;
  amp: number;
}

/**
 * Interactive summer water refraction backdrop.
 * Renders the season artwork into ONE full-screen WebGL canvas placed between
 * .season-bg-layer and the UI, displacing UVs around pointer disturbances.
 * - Pointer listeners are passive (never blocks native scrolling).
 * - rAF stops completely once all ripples have decayed (zero idle GPU cost).
 * - Mobile viewports / prefers-reduced-motion render nothing (static CSS bg).
 */
export const SummerWaterCanvas: React.FC<SummerWaterCanvasProps> = ({ imageUrl, scrimColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);

  // Eligibility: desktop-sized viewport without reduced-motion preference.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqSmall = window.matchMedia('(max-width: 767px)');
    const sync = () => setEnabled(!mqReduce.matches && !mqSmall.matches);
    sync();
    mqReduce.addEventListener?.('change', sync);
    mqSmall.addEventListener?.('change', sync);
    return () => {
      mqReduce.removeEventListener?.('change', sync);
      mqSmall.removeEventListener?.('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled || failed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    }) as WebGLRenderingContext | null;
    if (!gl) {
      setFailed(true);
      return;
    }

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFailed(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    // Single oversized triangle covering the whole clip space.
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTex = gl.getUniformLocation(program, 'uTex');
    const uCover = gl.getUniformLocation(program, 'uCover');
    const uAspect = gl.getUniformLocation(program, 'uAspect');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uDrops = gl.getUniformLocation(program, 'uDrops');
    gl.uniform1i(uTex, 0);

    const drops: Drop[] = [];
    const dropData = new Float32Array(MAX_DROPS * 4);
    const startTime = performance.now();
    let texture: WebGLTexture | null = null;
    let imgW = 1;
    let imgH = 1;
    let ready = false;
    let lost = false;
    let disposed = false;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1);
      const w = Math.max(2, Math.round(window.innerWidth * dpr * RENDER_SCALE));
      const h = Math.max(2, Math.round(window.innerHeight * dpr * RENDER_SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const render = (t: number) => {
      if (!ready || lost || disposed) return;
      for (let i = 0; i < MAX_DROPS; i++) {
        const d = drops[i];
        const o = i * 4;
        if (d) {
          dropData[o] = d.x;
          dropData[o + 1] = d.y;
          dropData[o + 2] = d.t;
          dropData[o + 3] = d.amp;
        } else {
          dropData[o] = 0;
          dropData[o + 1] = 0;
          dropData[o + 2] = -1000;
          dropData[o + 3] = 0;
        }
      }
      const ca = canvas.width / canvas.height;
      const ia = imgW / imgH;
      // Match CSS background-size: cover / background-position: center.
      if (ca > ia) {
        gl.uniform2f(uCover, 1, ia / ca);
      } else {
        gl.uniform2f(uCover, ca / ia, 1);
      }
      gl.uniform1f(uAspect, ca);
      gl.uniform1f(uTime, t);
      gl.uniform4fv(uDrops, dropData);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const prune = (t: number) => {
      while (drops.length > 0 && t - drops[0].t > MAX_AGE) drops.shift();
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || lost) return;
      const t = (now - startTime) / 1000;
      prune(t);
      render(t);
      if (drops.length > 0 && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (rafId || disposed || lost || !ready || document.hidden) return;
      rafId = requestAnimationFrame(tick);
    };

    const pushDrop = (clientX: number, clientY: number, amp: number) => {
      if (!ready || lost || disposed) return;
      const t = (performance.now() - startTime) / 1000;
      if (drops.length >= MAX_DROPS) drops.shift();
      drops.push({
        x: clientX / window.innerWidth,
        y: 1 - clientY / window.innerHeight,
        t,
        amp,
      });
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pushDrop(e.clientX, e.clientY, 1);
    };

    let lastMoveAt = 0;
    let lastMoveX = 0;
    let lastMoveY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveAt < MOVE_THROTTLE_MS) return;
      const dx = e.clientX - lastMoveX;
      const dy = e.clientY - lastMoveY;
      if (dx * dx + dy * dy < MOVE_MIN_DIST * MOVE_MIN_DIST) return;
      lastMoveAt = now;
      lastMoveX = e.clientX;
      lastMoveY = e.clientY;
      pushDrop(e.clientX, e.clientY, 0.55);
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed || lost) return;
        resize();
        if (!rafId && ready) render((performance.now() - startTime) / 1000);
      }, 120);
    };

    const onVisibility = () => {
      if (disposed || lost || !ready) return;
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        return;
      }
      const t = (performance.now() - startTime) / 1000;
      prune(t);
      if (drops.length > 0) startLoop();
      else render(t);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.classList.remove('is-ready');
    };

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      imgW = img.naturalWidth || 1;
      imgH = img.naturalHeight || 1;
      texture = gl.createTexture();
      if (!texture) {
        setFailed(true);
        return;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      resize();
      ready = true;
      render((performance.now() - startTime) / 1000);
      canvas.classList.add('is-ready');
    };
    img.onerror = () => {
      // Keep the static CSS background as fallback.
    };
    img.src = new URL(imageUrl, document.baseURI).href;

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      img.onload = null;
      img.onerror = null;
      canvas.classList.remove('is-ready');
      if (texture) gl.deleteTexture(texture);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    };
  }, [enabled, failed, imageUrl]);

  if (!enabled || failed) return null;

  return (
    <div className="summer-water-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="summer-water-canvas" />
      <div className="summer-water-scrim" style={{ background: scrimColor }} />
    </div>
  );
};
