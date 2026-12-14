/**
 * Particules : poussière dorée en suspension et braises qui montent.
 *
 * Écrit à la main plutôt qu'avec <Sparkles> : son shader divise par la
 * distance au centre du point, ce qui produit une valeur infinie quand un
 * pixel tombe pile au centre — le bloom propage alors ce « NaN » à tout
 * l'écran (image noire). Ici, la forme est un simple dégradé borné.
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial } from 'three'
import { rng } from './noise'

interface ParticlesProps {
  count: number
  /** Taille de la boîte de diffusion. */
  scale: [number, number, number]
  position: [number, number, number]
  color: string
  /** Taille en pixels (à densité 1). */
  size: number
  opacity: number
  /** Vitesse de montée (m/s) : 0 pour une poussière qui flotte. */
  rise?: number
  /** Amplitude de l'errance horizontale (m). */
  drift?: number
  seed?: number
}

export function Particles({ count, scale, position, color, size, opacity, rise = 0, drift = 0.25, seed = 1 }: ParticlesProps) {
  const geometry = useMemo(() => {
    const r = rng(seed)
    const pos = new Float32Array(count * 3)
    const rand = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * scale[0]
      pos[i * 3 + 1] = r() * scale[1]
      pos[i * 3 + 2] = (r() - 0.5) * scale[2]
      rand[i * 2] = r()
      rand[i * 2 + 1] = r()
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aRand', new BufferAttribute(rand, 2))
    return g
  }, [count, scale, seed])

  const material = useMemo(() => new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new Color(color) },
      uSize: { value: size },
      uOpacity: { value: opacity },
      uRise: { value: rise },
      uDrift: { value: drift },
      uHeight: { value: scale[1] },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aRand;
      uniform float uTime, uSize, uRise, uDrift, uHeight, uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * (0.6 + aRand.x * 0.8);
        // Montée bouclée sur la hauteur de la boîte, errance douce.
        p.y = mod(p.y + uTime * uRise * (0.6 + aRand.y), uHeight);
        p.x += sin(t * 0.7 + aRand.y * 6.28) * uDrift;
        p.z += cos(t * 0.5 + aRand.x * 6.28) * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPixelRatio * (0.5 + aRand.x) * (8.0 / max(-mv.z, 0.5));
        // Scintillement + fondu en haut et en bas de la boîte.
        float h = p.y / uHeight;
        vAlpha = (0.55 + 0.45 * sin(uTime * (1.0 + aRand.y * 2.0) + aRand.x * 20.0)) * smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.75, 1.0, h));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.0, 0.5, d));
        a = a * a * vAlpha * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }), [color, size, opacity, rise, drift, scale])

  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])
  useFrame(({ clock }) => { material.uniforms.uTime.value = clock.elapsedTime })
  return <points geometry={geometry} material={material} position={position} frustumCulled={false} />
}
