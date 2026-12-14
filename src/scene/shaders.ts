/**
 * Shaders maison : flammes des braseros, rayons de lumière, ciel du couchant.
 * Tous sont additifs et « non tonemappés » quand il faut qu'ils brillent :
 * les valeurs > 1 nourrissent le bloom.
 */
import { AdditiveBlending, BackSide, Color, DoubleSide, ShaderMaterial } from 'three'

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`

/** Flamme : une langue de feu qui ondule, plus chaude au cœur. */
export function flameMaterial(seed: number) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uIntensity: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      uniform float uIntensity;
      ${NOISE}
      void main() {
        vec2 uv = vUv;
        float t = uTime + uSeed * 10.0;
        float n = fbm(vec2(uv.x * 3.5 + uSeed, uv.y * 2.6 - t * 1.9));
        float n2 = fbm(vec2(uv.x * 7.0 - uSeed, uv.y * 5.0 - t * 3.1));
        float x = (uv.x - 0.5) * 2.0;
        x += (n - 0.5) * 0.7 * uv.y + sin(t * 2.3 + uv.y * 5.0) * 0.05 * uv.y;
        float width = mix(0.62, 0.03, pow(uv.y, 0.85));
        float body = 1.0 - smoothstep(width * 0.45, width, abs(x));
        float top = 1.0 - smoothstep(0.45, 1.0, uv.y + (n2 - 0.5) * 0.45);
        float bottom = smoothstep(0.0, 0.12, uv.y);
        float a = clamp(body * top * bottom, 0.0, 1.0);
        float heat = a * (1.25 - uv.y * 0.9);
        vec3 col = mix(vec3(0.75, 0.14, 0.02), vec3(1.0, 0.46, 0.08), smoothstep(0.15, 0.55, heat));
        // Cœur jaune d'or (pas blanc) et intensité modérée : les deux couches de
        // flamme s'additionnent, il faut éviter qu'elles saturent en blanc.
        col = mix(col, vec3(1.0, 0.7, 0.3), smoothstep(0.62, 1.0, heat));
        gl_FragColor = vec4(col * (0.55 + heat * 0.5) * uIntensity, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    toneMapped: false,
  })
}

/**
 * Rayon de lumière (« god ray ») : bande lumineuse plus forte près de la
 * fenêtre, douce sur les bords, traversée de poussière en mouvement. Le
 * facteur `facing` atténue le rayon quand on le voit par la tranche, pour
 * qu'on ne devine jamais la « carte » plate.
 */
export function rayMaterial(color = '#ffcf8f') {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new Color(color) }, uOpacity: { value: 0.5 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vFacing;
      void main() {
        vUv = uv;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelMatrix) * normal);
        vec3 v = normalize(cameraPosition - world.xyz);
        vFacing = abs(dot(n, v));
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying float vFacing;
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      ${NOISE}
      void main() {
        float along = vUv.y;                     // 1 = fenêtre, 0 = sol
        float edge = smoothstep(0.0, 0.35, vUv.x) * (1.0 - smoothstep(0.65, 1.0, vUv.x));
        float fade = pow(along, 1.4) * smoothstep(0.0, 0.25, 1.0 - along + 0.05);
        float dust = 0.75 + 0.5 * fbm(vec2(vUv.x * 6.0 + uTime * 0.05, vUv.y * 10.0 - uTime * 0.12));
        float a = edge * (0.25 + 0.75 * fade) * dust * smoothstep(0.05, 0.5, vFacing) * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    toneMapped: false,
  })
}

/** Ciel de fin d'après-midi : dégradé chaud à l'horizon, halo du soleil. */
export function skyMaterial() {
  return new ShaderMaterial({
    uniforms: {
      uSunDir: { value: [-0.45, 0.12, -0.88] },
      uTop: { value: new Color('#262a48') },
      uMid: { value: new Color('#94573f') },
      uHorizon: { value: new Color('#f0a35e') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww; // toujours au fond
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uSunDir;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      void main() {
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.02, 0.3, h));
        col = mix(col, uTop, smoothstep(0.3, 0.85, h));
        col = mix(col, uHorizon * 0.35, 1.0 - smoothstep(-0.2, 0.0, h));
        float sun = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.72, 0.42) * (pow(sun, 8.0) * 0.55 + pow(sun, 120.0) * 2.5);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: BackSide,
    depthWrite: false,
    toneMapped: false,
  })
}
