import { rockHullPositions, rockHullUvs } from "./splash-rock-hull";

type Three = typeof import("three");

// Seconds, from the v8.4 prototype's chosen "부드러운 가속" motion: photo-like front, slow spin-up, then grow to fill the screen.
const hold = 0.8, fade = 1.5, grow = 1.7, growDelay = 2.1, startScale = 0.56;

const fract = (value: number) => value - Math.floor(value);
const hash3 = (x: number, y: number, z: number, seed: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453);
const smooth = (t: number) => t * t * (3 - 2 * t);
const smoothstep = (a: number, b: number, x: number) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));
const easeInOut = (k: number) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const ramp = (t: number, speed: number, rise: number) => t <= 0 ? 0 : speed * (t - rise * (1 - Math.exp(-t / rise)));

function worley(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let f1 = 9, f2 = 9;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz;
    const d = Math.hypot(cx + hash3(cx, cy, cz, 1) - x, cy + hash3(cx, cy, cz, 2) - y, cz + hash3(cx, cy, cz, 3) - z);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return [f1, f2];
}

function valueNoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (a: number, b: number, c: number) => hash3(a, b, c, 7);
  return lerp(
    lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
    w,
  ) * 2 - 1;
}

// Chipped-stone surface: large, medium and fine conchoidal chips, cracks along chip edges, and grain.
function rough(x: number, y: number, z: number) {
  const [a1, b1] = worley(x * 6.5 + 1.3, y * 6.5, z * 6.5 - 2.1), [a2, b2] = worley(x * 15 + 5, y * 15 - 3, z * 15 + 1), [a3] = worley(x * 34 - 2, y * 34 + 7, z * 34);
  return -0.03 * (1 - Math.min(a1, 1) ** 2) - 0.015 * (1 - Math.min(a2, 1) ** 2) - 0.004 * (1 - Math.min(a3, 1) ** 2)
    - 0.007 * (1 - smoothstep(0, 0.07, b1 - a1)) - 0.004 * (1 - smoothstep(0, 0.05, b2 - a2))
    + 0.0035 * valueNoise(x * 60, y * 60, z * 60) + 0.002 * valueNoise(x * 120 + 3, y * 120, z * 120);
}

const floats = (base64: string) => new Float32Array(Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer);

// Subdivides each hull face, then pushes every vertex along its averaged normal so shared edges stay closed.
function buildGeometry(T: Three) {
  const P = floats(rockHullPositions), U = floats(rockHullUvs), target = 0.011;
  const key = (x: number, y: number, z: number) => `${Math.round(x * 2e4)}_${Math.round(y * 2e4)}_${Math.round(z * 2e4)}`;
  const shared = new Map<string, { n: number[]; f: number; p: number[]; q?: number[] }>();
  const faces: { n: number; pts: [number, number, string][] }[] = [];
  for (let f = 0; f < P.length / 9; f++) {
    const o = f * 9, a = [P[o], P[o + 1], P[o + 2]], b = [P[o + 3], P[o + 4], P[o + 5]], c = [P[o + 6], P[o + 7], P[o + 8]];
    const ua = [U[f * 6], U[f * 6 + 1]], ub = [U[f * 6 + 2], U[f * 6 + 3]], uc = [U[f * 6 + 4], U[f * 6 + 5]];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(...e1), Math.hypot(...e2), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])) / target));
    const pts: [number, number, string][] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n - j; i++) {
      const s1 = i / n, s2 = j / n, x = a[0] + e1[0] * s1 + e2[0] * s2, y = a[1] + e1[1] * s1 + e2[1] * s2, z = a[2] + e1[2] * s1 + e2[2] * s2;
      const k = key(x, y, z), seen = shared.get(k);
      if (!seen) shared.set(k, { n: [nx, ny, nz], f, p: [x, y, z] });
      else if (seen.f !== f) { seen.n[0] += nx; seen.n[1] += ny; seen.n[2] += nz; seen.f = f; }
      pts.push([ua[0] + (ub[0] - ua[0]) * s1 + (uc[0] - ua[0]) * s2, ua[1] + (ub[1] - ua[1]) * s1 + (uc[1] - ua[1]) * s2, k]);
    }
    faces.push({ n, pts });
  }
  for (const v of shared.values()) {
    const [x, y, z] = v.p, l = Math.hypot(...v.n) || 1, d = rough(x, y, z);
    v.q = [x + v.n[0] / l * d, y + v.n[1] / l * d, z + v.n[2] / l * d];
  }
  const position: number[] = [], uv: number[] = [];
  const put = (p: [number, number, string]) => { position.push(...shared.get(p[2])!.q!); uv.push(p[0], p[1]); };
  for (const { n, pts } of faces) {
    const id = (i: number, j: number) => { let o = 0; for (let jj = 0; jj < j; jj++) o += n - jj + 1; return o + i; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) {
      put(pts[id(i, j)]); put(pts[id(i + 1, j)]); put(pts[id(i, j + 1)]);
      if (i + j < n - 1) { put(pts[id(i + 1, j)]); put(pts[id(i + 1, j + 1)]); put(pts[id(i, j + 1)]); }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// Renders the spinning rock into container and calls onStart on the first frame; throws when three cannot load or WebGL is unavailable. Returns cleanup.
export async function mountSplashRock(container: HTMLElement, onStart: () => void) {
  const T = await import("three");
  const size = container.clientWidth;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
  const texture = new T.TextureLoader().load("/images/splash/rock-texture.jpg");
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const geometry = buildGeometry(T);
  const material = new T.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0, bumpMap: texture, bumpScale: 3 });
  // At rest the front shows the photo's own pixels; light fades in once the rock starts to turn.
  const photo = { value: 1 };
  material.onBeforeCompile = shader => {
    shader.uniforms.uPhoto = photo;
    shader.fragmentShader = "uniform float uPhoto;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, diffuseColor.rgb, uPhoto);\n#include <opaque_fragment>");
  };
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 50);
  camera.position.set(0, 0, 3.4);
  const pivot = new T.Group();
  pivot.add(new T.Mesh(geometry, material));
  scene.add(pivot, new T.HemisphereLight(0xffffff, 0x1a1a1a, 0.5));
  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(-2.2, 2.6, 3.2);
  const fill = new T.DirectionalLight(0xffffff, 0.45); fill.position.set(2.5, -1, 2);
  scene.add(key, fill);
  container.appendChild(renderer.domElement);

  let raf = 0, start = 0;
  const frame = (now: number) => {
    start ||= now;
    const t = (now - start) / 1000;
    pivot.rotation.y = ramp(t - hold, 1.3, 1.1);
    pivot.scale.setScalar(startScale + (1 - startScale) * easeInOut(Math.min(Math.max(0, (t - hold - growDelay) / grow), 1)));
    photo.value = 1 - smooth(Math.min(Math.max(0, (t - hold) / fade), 1));
    container.style.opacity = String(Math.min(t / 0.7, 1));
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  container.style.opacity = "0";
  onStart();
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    geometry.dispose(); material.dispose(); texture.dispose(); renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
