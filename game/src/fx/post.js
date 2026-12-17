// fx/post.js: the screen-warp pass and window scaling. The scene is drawn on
// a fixed 1280×720 2D canvas; a WebGL2 canvas on top uploads it each frame
// and applies ripple, swirl, fisheye, chroma split, invert, hue roll,
// kaleidoscope, vignette and a per-half warp for a maddened player (clamped
// to 4 px). When every uniform is zero the pass is skipped and the 2D canvas
// shows directly. Without WebGL2: tint and vignette only, drawn in 2D.
// Both canvases are scaled to the window with letterbox, devicePixelRatio aware.

const VS = `#version 300 es
in vec2 p; out vec2 v_uv;
void main() { v_uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform float u_time, u_ripple, u_swirl, u_fish, u_chroma, u_invert, u_hue, u_kaleido, u_vig;
uniform vec2 u_half;
uniform vec4 u_tint;
in vec2 v_uv; out vec4 o;
const vec2 RES = vec2(1280.0, 720.0);
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec2 warp(vec2 uv) {
  float asp = RES.x / RES.y;
  vec2 c = uv - 0.5; c.x *= asp;
  float r = length(c);
  c *= 1.0 + u_fish * r * r;
  c = rot(c, u_swirl * max(0.0, 0.7 - r) * 2.0);
  c += (c / max(r, 1e-4)) * sin(r * 40.0 - u_time * 12.0) * 0.006 * u_ripple;
  if (u_kaleido > 0.0) {
    float seg = 3.14159265 / 3.0;
    float ang = mod(atan(c.y, c.x), seg * 2.0);
    ang = abs(ang - seg);
    c = mix(c, vec2(cos(ang), sin(ang)) * length(c), u_kaleido);
  }
  c.x /= asp;
  uv = c + 0.5;
  float amp = uv.x < 0.5 ? u_half.x : u_half.y;
  uv += vec2(sin(uv.y * 31.0 + u_time * 3.0), cos(uv.x * 23.0 + u_time * 2.0)) * amp / RES;
  return uv;
}
vec3 hueRoll(vec3 col, float t) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * col;
  yiq.yz = rot(yiq.yz, t * 6.2831853);
  return toRGB * yiq;
}
void main() {
  vec2 uv = warp(v_uv);
  vec2 d = vec2(u_chroma, 0.0) / RES;
  vec3 col = vec3(texture(u_tex, uv + d).r, texture(u_tex, uv).g, texture(u_tex, uv - d).b);
  if (u_hue != 0.0) col = hueRoll(col, u_hue);
  col = mix(col, 1.0 - col, u_invert);
  col = mix(col, u_tint.rgb, u_tint.a);
  vec2 q = v_uv - 0.5;
  col *= 1.0 - u_vig * smoothstep(0.25, 0.75, length(q * vec2(1.2, 1.0)));
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const KEYS = ['ripple', 'swirl', 'fisheye', 'chroma', 'invert', 'hue', 'kaleido', 'vignette'];

export function createPost(scene, warpCanvas) {
  let gl = null, prog = null, tex = null, loc = {};
  try { gl = warpCanvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, alpha: false }); } catch { gl = null; }
  if (gl) {
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      for (const n of ['u_tex', 'u_time', 'u_ripple', 'u_swirl', 'u_fish', 'u_chroma', 'u_invert', 'u_hue', 'u_kaleido', 'u_vig', 'u_half', 'u_tint']) loc[n] = gl.getUniformLocation(prog, n);
    } catch (e) {
      console.warn('warp pass disabled:', e.message);
      gl = null;
    }
  }

  let active = false;
  let rect = { x: 0, y: 0, w: 1280, h: 720 };
  function fit() {
    const W = innerWidth, H = innerHeight;
    const k = Math.min(W / 1280, H / 720);
    const w = Math.round(1280 * k), h = Math.round(720 * k);
    rect = { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h };
    for (const c of [scene, warpCanvas]) Object.assign(c.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${w}px`, height: `${h}px` });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    warpCanvas.width = Math.min(2560, Math.round(w * dpr));
    warpCanvas.height = Math.min(1440, Math.round(h * dpr));
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', fit);
  fit();

  return {
    webgl2: !!gl,
    rect: () => rect,
    active: () => active,
    // u: { ripple, swirl, fisheye, chroma, invert, hue, kaleido, vignette, half: [a, b], tint: [r, g, b, a] }
    // bake: draw the warped picture back into the 2D canvas (and keep the GL
    // canvas hidden), so what is drawn after it (the HUD) stays unbent.
    apply(u, frame, ctx2d, { bake = false } = {}) {
      const half = (u.half || [0, 0]).map((v) => Math.min(4, Math.max(0, v)));
      const tint = u.tint || [0, 0, 0, 0];
      const any = KEYS.some((k) => u[k]) || half[0] || half[1] || tint[3];
      if (!gl) {
        // Fallback: tint and vignette only, drawn over the 2D scene.
        warpCanvas.style.display = 'none';
        if (any && ctx2d) {
          if (tint[3]) { ctx2d.fillStyle = `rgba(${tint[0] * 255},${tint[1] * 255},${tint[2] * 255},${tint[3]})`; ctx2d.fillRect(0, 0, 1280, 720); }
          if (u.vignette) {
            const g = ctx2d.createRadialGradient(640, 360, 200, 640, 360, 760);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${Math.min(0.9, u.vignette)})`);
            ctx2d.fillStyle = g; ctx2d.fillRect(0, 0, 1280, 720);
          }
        }
        active = false;
        return;
      }
      if (!any) {
        if (active) { warpCanvas.style.display = 'none'; active = false; }
        return;
      }
      if (bake) { if (warpCanvas.style.display !== 'none') warpCanvas.style.display = 'none'; active = true; }
      else if (!active || warpCanvas.style.display === 'none') { warpCanvas.style.display = 'block'; active = true; }
      gl.viewport(0, 0, warpCanvas.width, warpCanvas.height);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.uniform1i(loc.u_tex, 0);
      gl.uniform1f(loc.u_time, Math.floor(frame / 5) / 12); // stepped to 1/12 s: warps move on twos
      gl.uniform1f(loc.u_ripple, u.ripple || 0);
      gl.uniform1f(loc.u_swirl, u.swirl || 0);
      gl.uniform1f(loc.u_fish, u.fisheye || 0);
      gl.uniform1f(loc.u_chroma, u.chroma || 0);
      gl.uniform1f(loc.u_invert, u.invert || 0);
      gl.uniform1f(loc.u_hue, u.hue || 0);
      gl.uniform1f(loc.u_kaleido, u.kaleido || 0);
      gl.uniform1f(loc.u_vig, u.vignette || 0);
      gl.uniform2f(loc.u_half, half[0], half[1]);
      gl.uniform4f(loc.u_tint, tint[0], tint[1], tint[2], tint[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (bake && ctx2d) ctx2d.drawImage(warpCanvas, 0, 0, 1280, 720);
    },
  };
}
