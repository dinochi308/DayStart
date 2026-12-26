/**
 * Shared Pure-Transparent Sunlight Caustics Engine (Single Offscreen WebGL Context + 2D Fallback)
 *
 * Design highlights:
 * - Uses ONE shared offscreen WebGL context across all visible Summer cards so mobile browsers
 *   never hit WebGL context limits while keeping per-card unique UV phase & local ripples.
 * - Background pixels output pure rgba(0, 0, 0, 0) — ZERO aqua/blue tint fill.
 * - Double-layer domain-warped Voronoi cellular ridge field produces crisp luminous white web
 *   filaments, glowing intersections, and restrained warm-orange/cyan prismatic edge dispersion.
 * - Local pointermove / touchmove / click ripples physically refract the caustic web AND radiate
 *   soft sunlit concentric wave rings; window scroll accelerates fluid drift and smoothly settles.
 * - Respects IntersectionObserver (pauses off-screen cards), document.visibilitychange, and
 *   prefers-reduced-motion: reduce.
 */

export interface CausticRipple {
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
  age: number; // seconds
  strength: number; // 0..1
}

export interface CausticTarget {
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D;
  seedX: number;
  seedY: number;
  isDark: boolean;
  isVisible: boolean;
  energy: number;
  scrollShift: number;
  ripples: CausticRipple[];
  needsStaticPaint: boolean;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// High-craft pure-transparent Voronoi caustics shader with chromatic edge dispersion & physical ripple refraction
const FRAG_SRC = `
precision mediump float;

varying vec2 vUv;

uniform float uTime;
uniform vec2 uAspect;
uniform vec2 uSeed;
uniform float uEnergy;
uniform float uScrollShift;
uniform float uIsDark;
uniform vec4 uRipples[6]; // x, y (uv), age (sec), strength

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// Smooth cellular Voronoi ridge distance: returns sharp luminous filaments where cells meet
float causticLayer(vec2 p, float t) {
  vec2 n = floor(p);
  vec2 f = fract(p);

  float d1 = 8.0;
  float d2 = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash2(n + g);
      // Organic slow-flowing water cell motion
      o = 0.5 + 0.42 * sin(t + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }

  float edge = sqrt(d2) - sqrt(d1);
  // Crisp narrow luminous ridge + subtle bright node glow at 3-way junctions
  float ridge = pow(clamp(1.0 - smoothstep(0.0, 0.27, edge), 0.0, 1.0), 2.75);
  float core = pow(clamp(1.0 - smoothstep(0.0, 0.11, edge), 0.0, 1.0), 2.0);
  return ridge * 0.85 + core * 0.65;
}

float evalCaustic(vec2 p, float t) {
  // Subtle organic water surface domain warp
  vec2 warp = vec2(
    sin(p.y * 1.45 + t * 0.72) + cos(p.x * 1.15 - t * 0.55),
    cos(p.x * 1.35 + t * 0.64) - sin(p.y * 1.25 + t * 0.48)
  ) * 0.17;

  float c1 = causticLayer(p + warp, t);
  float c2 = causticLayer(p * 1.62 - warp * 0.85 + vec2(3.7, 1.9), -t * 0.82 + 1.4);

  // Intersecting dual caustic webs produce authentic sparkling pool-sunlight junctions
  float web = c1 * 0.68 + c2 * 0.48 + (c1 * c2) * 0.75;
  return clamp(web, 0.0, 1.35);
}

void main() {
  // Maintain square aspect for natural round water cells & circular ripples
  vec2 uv = vUv;
  vec2 aspectUv = vec2(uv.x * uAspect.x, uv.y * uAspect.y);

  // Compute physical UV refraction displacement + crisp concentric ring glints from interactive ripples
  vec2 rippleDisp = vec2(0.0);
  float rippleGlow = 0.0;

  for (int i = 0; i < 6; i++) {
    vec4 rp = uRipples[i];
    if (rp.w > 0.005) {
      vec2 center = vec2(rp.x * uAspect.x, rp.y * uAspect.y);
      vec2 delta = aspectUv - center;
      float dist = length(delta) + 0.0001;
      float radius = rp.z * 0.58;
      float band = dist - radius;
      float env = exp(-band * band * 26.0) * rp.w * exp(-rp.z * 1.15);

      // Multi-ring subtle refraction wave
      float wave = sin(band * 26.0 - rp.z * 6.0);
      rippleDisp += (delta / dist) * wave * env * 0.055;

      // Soft bright outer + inner ripple crest
      float crest = pow(max(0.0, cos(band * 15.0)), 4.0) * env;
      rippleGlow += crest * 0.52;
    }
  }

  vec2 p = (aspectUv + rippleDisp) * 3.15 + uSeed + vec2(0.0, uScrollShift);
  float t = uTime;

  // Ultra-subtle prismatic chromatic dispersion along caustic ridges (warm orange <-> crisp cyan)
  vec2 dispOff = vec2(0.017, 0.011) * (1.0 + uEnergy * 0.35);
  float cR = evalCaustic(p + dispOff, t);
  float cG = evalCaustic(p, t);
  float cB = evalCaustic(p - dispOff, t);

  float baseWhite = min(cR, min(cG, cB));
  float peak = max(cR, max(cG, cB));

  // Crisp luminous white core + whisper-thin warm-amber & cyan edge refraction
  vec3 prism = vec3(cR, cG, cB);
  vec3 tintMix = mix(vec3(baseWhite), prism, 0.42);
  vec3 warmGlow = vec3(1.0, 0.96, 0.90) * max(0.0, cR - cB) * 0.28;
  vec3 cyanGlow = vec3(0.84, 0.97, 1.0) * max(0.0, cB - cR) * 0.28;
  vec3 col = clamp(tintMix + warmGlow + cyanGlow + vec3(rippleGlow), 0.0, 1.0);

  // Pure transparency where no caustic filament exists (ZERO background blue wash!)
  float mask = smoothstep(0.16, 0.92, peak + rippleGlow * 0.85);
  float alpha = clamp(mask * (uIsDark > 0.5 ? 0.88 : 0.92), 0.0, 1.0);

  // Premultiplied alpha output for spotless WebGL transparent compositing
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

const OFFSCREEN_W = 360;
const OFFSCREEN_H = 220;

class SharedCausticsEngine {
  private targets = new Set<CausticTarget>();
  private offscreen: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private uniforms: {
    uTime: WebGLUniformLocation | null;
    uAspect: WebGLUniformLocation | null;
    uSeed: WebGLUniformLocation | null;
    uEnergy: WebGLUniformLocation | null;
    uScrollShift: WebGLUniformLocation | null;
    uIsDark: WebGLUniformLocation | null;
    uRipples: WebGLUniformLocation | null;
  } | null = null;
  private webglBroken = false;
  private rafId = 0;
  private prevNow = 0;
  private globalTime = 0;
  private lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
  private motionMq: MediaQueryList | null = null;
  private listenersBound = false;

  private ensureWebGL(): boolean {
    if (this.webglBroken) return false;
    if (this.gl && this.program) return true;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = OFFSCREEN_W;
      canvas.height = OFFSCREEN_H;
      const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
      });
      if (!gl) {
        this.webglBroken = true;
        return false;
      }

      const compile = (type: number, src: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          gl.deleteShader(s);
          return null;
        }
        return s;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) {
        this.webglBroken = true;
        return false;
      }

      const prog = gl.createProgram();
      if (!prog) {
        this.webglBroken = true;
        return false;
      }
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        this.webglBroken = true;
        return false;
      }

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.useProgram(prog);
      gl.viewport(0, 0, OFFSCREEN_W, OFFSCREEN_H);
      gl.clearColor(0, 0, 0, 0);

      this.offscreen = canvas;
      this.gl = gl;
      this.program = prog;
      this.uniforms = {
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uAspect: gl.getUniformLocation(prog, 'uAspect'),
        uSeed: gl.getUniformLocation(prog, 'uSeed'),
        uEnergy: gl.getUniformLocation(prog, 'uEnergy'),
        uScrollShift: gl.getUniformLocation(prog, 'uScrollShift'),
        uIsDark: gl.getUniformLocation(prog, 'uIsDark'),
        uRipples: gl.getUniformLocation(prog, 'uRipples[0]'),
      };
      return true;
    } catch {
      this.webglBroken = true;
      return false;
    }
  }

  private bindGlobalListeners() {
    if (this.listenersBound || typeof window === 'undefined') return;
    this.listenersBound = true;
    this.motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;

    window.addEventListener('scroll', this.handleScroll, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.motionMq?.addEventListener?.('change', this.handleMotionChange);
  }

  private unbindGlobalListeners() {
    if (!this.listenersBound || typeof window === 'undefined') return;
    this.listenersBound = false;
    window.removeEventListener('scroll', this.handleScroll);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.motionMq?.removeEventListener?.('change', this.handleMotionChange);
  }

  private handleScroll = () => {
    const dy = window.scrollY - this.lastScrollY;
    this.lastScrollY = window.scrollY;
    const boost = Math.min(1.6, Math.abs(dy) * 0.022);
    if (boost < 0.02) return;
    for (const t of this.targets) {
      if (!t.isVisible) continue;
      t.energy = Math.min(2.4, t.energy + boost);
      t.scrollShift += dy * 0.0022;
    }
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.stop();
    } else if (this.targets.size > 0) {
      this.start();
    }
  };

  private handleMotionChange = () => {
    if (this.motionMq?.matches) {
      for (const t of this.targets) t.needsStaticPaint = true;
      this.renderOnce(0);
      this.stop();
    } else if (this.targets.size > 0) {
      this.start();
    }
  };

  register(target: CausticTarget) {
    this.targets.add(target);
    this.bindGlobalListeners();
    if (this.motionMq?.matches) {
      target.needsStaticPaint = true;
      this.renderOnce(0);
    } else {
      this.start();
    }
  }

  unregister(target: CausticTarget) {
    this.targets.delete(target);
    if (this.targets.size === 0) {
      this.stop();
      this.unbindGlobalListeners();
    }
  }

  private start() {
    if (this.rafId || document.hidden || this.motionMq?.matches) return;
    this.prevNow = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private tick = (now: number) => {
    this.rafId = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prevNow) / 1000));
    this.prevNow = now;
    this.renderOnce(dt);
    if (this.targets.size > 0 && !document.hidden && !this.motionMq?.matches) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private renderOnce(dt: number) {
    // Slow serene steady ambient caustic drift
    this.globalTime += dt * 0.46;
    const useGl = this.ensureWebGL();

    for (const target of this.targets) {
      if (!target.isVisible && !target.needsStaticPaint) continue;
      target.needsStaticPaint = false;

      // Update local ripples & smoothly decay energy back to steady idle state
      if (dt > 0) {
        target.energy *= Math.pow(0.24, dt);
        if (target.energy < 0.008) target.energy = 0;
        for (let i = target.ripples.length - 1; i >= 0; i--) {
          const rp = target.ripples[i];
          rp.age += dt;
          if (rp.age > 2.2) target.ripples.splice(i, 1);
        }
      }

      const w = target.canvas.width;
      const h = target.canvas.height;
      if (w <= 0 || h <= 0) continue;

      if (useGl && this.gl && this.offscreen && this.uniforms) {
        this.renderTargetWebGL(target, w, h);
      } else {
        this.renderTargetFallback2D(target, w, h);
      }
    }
  }

  private renderTargetWebGL(target: CausticTarget, w: number, h: number) {
    const gl = this.gl!;
    const u = this.uniforms!;

    const aspectX = w >= h ? w / Math.max(1, h) : 1.0;
    const aspectY = h > w ? h / Math.max(1, w) : 1.0;

    // Pack up to 6 concentric ripples into Float32Array(24)
    const rpData = new Float32Array(24);
    const count = Math.min(6, target.ripples.length);
    for (let i = 0; i < count; i++) {
      const rp = target.ripples[i];
      rpData[i * 4] = rp.x;
      rpData[i * 4 + 1] = 1.0 - rp.y; // flip Y for WebGL UV space
      rpData[i * 4 + 2] = rp.age;
      rpData[i * 4 + 3] = rp.strength;
    }

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uTime, this.globalTime + target.energy * 0.28);
    gl.uniform2f(u.uAspect, Math.min(2.6, aspectX), Math.min(2.6, aspectY));
    gl.uniform2f(u.uSeed, target.seedX, target.seedY);
    gl.uniform1f(u.uEnergy, target.energy);
    gl.uniform1f(u.uScrollShift, target.scrollShift);
    gl.uniform1f(u.uIsDark, target.isDark ? 1.0 : 0.0);
    gl.uniform4fv(u.uRipples, rpData);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Copy pure-transparent GPU caustic frame cleanly onto target card canvas
    target.ctx2d.clearRect(0, 0, w, h);
    target.ctx2d.drawImage(this.offscreen!, 0, 0, w, h);
  }

  // Graceful pure-transparent 2D fallback (zero blue wash!) if WebGL is unavailable
  private renderTargetFallback2D(target: CausticTarget, w: number, h: number) {
    const ctx = target.ctx2d;
    ctx.clearRect(0, 0, w, h);
    const t = this.globalTime * 1.4;

    ctx.lineCap = 'round';
    for (let row = 0; row < 5; row++) {
      const baseY = ((row + 0.5) / 5) * h;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const y =
          baseY +
          Math.sin(x * 0.025 + t + row * 1.4 + target.seedX) * (9 + target.energy * 4) +
          Math.cos(x * 0.041 - t * 0.7 + row) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    for (const rp of target.ripples) {
      const r = rp.age * Math.min(w, h) * 0.42;
      const a = Math.max(0, rp.strength * Math.exp(-rp.age * 1.3));
      ctx.beginPath();
      ctx.arc(rp.x * w, rp.y * h, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.7})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
}

export const causticsEngine = new SharedCausticsEngine();
