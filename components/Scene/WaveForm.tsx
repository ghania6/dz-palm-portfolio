"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/* ─── Shader source (loaded as strings) ─── */
const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec2  uMouse;
uniform float uMouseRadius;
uniform float uMouseForce;

attribute vec3  aOriginalPosition;
attribute float aRandom;
attribute float aMass;

varying float vHeight;
varying float vDistToMouse;
varying float vRandom;
varying float vEvap;

// ---- compact 3-D simplex noise ----
vec3 mod289v3(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289v4(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute4(vec4 x){return mod289v4(((x*34.)+1.)*x);}
vec4 taylorInvSqrt4(vec4 r){return 1.79284291400159-0.85373472095314*r;}

float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);
  const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289v3(i);
  vec4 p=permute4(permute4(permute4(
    i.z+vec4(0.,i1.z,i2.z,1.))+
    i.y+vec4(0.,i1.y,i2.y,1.))+
    i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;
  vec4 s1=floor(b1)*2.+1.;
  vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt4(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);
  m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
// -----------------------------------

void main(){
  float slowTime = uTime * 0.28;
  vec3 nc = aOriginalPosition * 0.35 + vec3(slowTime*0.4,slowTime*0.3,slowTime*0.2);
  float nx = snoise(nc);
  float ny = snoise(nc+vec3(31.4,17.2,5.9));
  float nz = snoise(nc+vec3(7.1,43.7,19.3));
  float pulse = snoise(aOriginalPosition*0.7+vec3(uTime*0.6))*0.06;

  vec3 displaced = aOriginalPosition + vec3(nx,ny,nz)*0.18 + vec3(0.,pulse,0.);

  vec2 mouseWorld = uMouse * 6.5;
  float dx = displaced.x - mouseWorld.x;
  float dz = displaced.z - mouseWorld.y;
  float dist2D = sqrt(dx*dx+dz*dz);

  float influence = 1.-smoothstep(0.,uMouseRadius,dist2D);
  influence = influence*influence;

  float evapUp   = influence * uMouseForce * (1.5+aRandom*0.8) * aMass;
  float jitterX  = snoise(aOriginalPosition*4.+vec3(uTime*3.,0.,0.))*influence*0.3;
  float jitterZ  = snoise(aOriginalPosition*4.+vec3(0.,uTime*3.,0.))*influence*0.3;

  vec3 finalPos = displaced;
  finalPos.y  += evapUp;
  finalPos.x  += jitterX + dx*influence*uMouseForce*0.1;
  finalPos.z  += jitterZ + dz*influence*uMouseForce*0.1;

  vHeight      = (aOriginalPosition.y + 0.5) / 3.5;
  vDistToMouse = dist2D;
  vRandom      = aRandom;
  vEvap        = influence;

  vec4 mvPos = modelViewMatrix * vec4(finalPos,1.);
  gl_Position = projectionMatrix * mvPos;

  float basePt = mix(1.2,2.8,clamp(vHeight,0.,1.));
  float evapPt = 1.+influence*1.6;
  gl_PointSize = clamp(basePt*evapPt*(280./-mvPos.z),0.5,7.);
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
varying float vHeight;
varying float vRandom;
varying float vEvap;

vec3 thermalColor(float t){
  vec3 base = vec3(0.,0.749,1.);       // #00BFFF
  vec3 mid  = vec3(0.224,1.,0.078);    // #39FF14
  vec3 peak = vec3(1.,0.271,0.);       // #FF4500
  if(t<0.5) return mix(base,mid,t*2.);
  return mix(mid,peak,(t-0.5)*2.);
}

void main(){
  vec2 uv  = gl_PointCoord - 0.5;
  float d  = length(uv);
  if(d>0.5) discard;
  float alpha = 1.-smoothstep(0.3,0.5,d);
  float pulse = sin(uTime*1.2+vRandom*6.28318)*0.04;
  float h     = clamp(vHeight+pulse,0.,1.);
  vec3  col   = thermalColor(h);
  col = mix(col, vec3(1.,0.95,0.8), vEvap*0.85);
  float glow  = (1.-d*2.)*vHeight*0.5;
  col += vec3(glow*0.4,glow*0.1,0.);
  alpha = mix(alpha, alpha*0.5, vEvap*0.4);
  gl_FragColor = vec4(col, alpha*0.88);
}
`;

/* ─── Gaussian random (Box-Muller) ─── */
function gaussRand(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

const COUNT = 150_000;

export default function WaveForm({ mouseNDC, scrollProgress }: { mouseNDC: React.MutableRefObject<[number, number]>, scrollProgress: React.MutableRefObject<number> }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const matRef    = useRef<THREE.ShaderMaterial>(null!);

  /* ─── Build geometry once ─── */
  const { positions, originals, randoms, masses } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const originals = new Float32Array(COUNT * 3);
    const randoms   = new Float32Array(COUNT);
    const masses    = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      // Mountain silhouette: Gaussian spread on XZ, exponential Y
      const x = gaussRand() * 3.5;
      const z = gaussRand() * 2.2;

      // Y: higher probability near base, exponential drop-off creating peaks
      const baseHeight = Math.exp(-0.12 * (x * x + z * z));
      const layerNoise = (Math.random() - 0.5) * 0.4;
      const y = baseHeight * 2.8 * Math.random() + layerNoise * baseHeight;

      originals[i * 3]     = x;
      originals[i * 3 + 1] = y;
      originals[i * 3 + 2] = z;

      positions[i * 3]     = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      randoms[i] = Math.random();
      masses[i]  = 0.8 + Math.random() * 0.4;
    }

    return { positions, originals, randoms, masses };
  }, []);

  /* ─── Uniforms (stable ref) ─── */
  const uniforms = useMemo(() => ({
    uTime:        { value: 0 },
    uMouse:       { value: new THREE.Vector2(0, 0) },
    uMouseRadius: { value: 2.0 },
    uMouseForce:  { value: 1.8 },
  }), []);

  /* ─── Per-frame updates ─── */
  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value  = clock.getElapsedTime();
    matRef.current.uniforms.uMouse.value.set(mouseNDC.current[0], mouseNDC.current[1]);
    
    if (pointsRef.current) {
      // Rotate the mountain based on scroll progress
      pointsRef.current.rotation.y = scrollProgress.current * Math.PI * 2;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aOriginalPosition"
          args={[originals, 3]}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          args={[randoms, 1]}
        />
        <bufferAttribute
          attach="attributes-aMass"
          args={[masses, 1]}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
