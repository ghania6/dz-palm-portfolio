uniform float uTime;
uniform vec2  uMouse;        // NDC [-1,1]
uniform float uMouseRadius;  // world units
uniform float uMouseForce;
uniform float uEvaporation;  // global scatter amount
uniform float uResolution;   // unused, kept for parity

// Simplex noise (compact 3D) -----------------------------------------------
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0,i1.z,i2.z,1.0)) +
    i.y + vec4(0.0,i1.y,i2.y,1.0)) +
    i.x + vec4(0.0,i1.x,i2.x,1.0));
  float n_ = 0.142857142857;
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
// ---------------------------------------------------------------------------

attribute vec3 aOriginalPosition;
attribute float aRandom;
attribute float aMass;

varying float vHeight;
varying float vDistToMouse;
varying float vRandom;
varying float vEvap;

void main() {
  // Base drifting Perlin noise
  float noiseFreq = 0.35;
  float noiseAmp  = 0.18;
  float slowTime  = uTime * 0.28;

  vec3 noiseCoord = aOriginalPosition * noiseFreq + vec3(slowTime * 0.4, slowTime * 0.3, slowTime * 0.2);
  float nx = snoise(noiseCoord);
  float ny = snoise(noiseCoord + vec3(31.4, 17.2, 5.9));
  float nz = snoise(noiseCoord + vec3(7.1, 43.7, 19.3));

  // Secondary pulsing layer — faster, smaller amplitude
  float pulse = snoise(aOriginalPosition * 0.7 + vec3(uTime * 0.6)) * 0.06;

  vec3 displaced = aOriginalPosition + vec3(nx, ny, nz) * noiseAmp + vec3(0.0, pulse, 0.0);

  // Mouse repulsion / evaporation
  // Project mouse NDC to approximate world XZ (camera is ~8 units back)
  vec2 mouseWorld = uMouse * 6.5;
  float dx = displaced.x - mouseWorld.x;
  float dz = displaced.z - mouseWorld.y;
  float dist2D = sqrt(dx * dx + dz * dz);

  float influence = 1.0 - smoothstep(0.0, uMouseRadius, dist2D);
  influence = influence * influence;

  // Evaporation: kick up and outward
  float evapUp    = influence * uMouseForce * (1.5 + aRandom * 0.8) * aMass;
  float evapDrift = influence * uMouseForce * 0.4;

  // Jitter when evaporating
  float jitterX = snoise(aOriginalPosition * 4.0 + vec3(uTime * 3.0, 0.0, 0.0)) * influence * 0.3;
  float jitterZ = snoise(aOriginalPosition * 4.0 + vec3(0.0, uTime * 3.0, 0.0)) * influence * 0.3;

  vec3 finalPos = displaced;
  finalPos.y  += evapUp;
  finalPos.x  += jitterX + dx * evapDrift * 0.1;
  finalPos.z  += jitterZ + dz * evapDrift * 0.1;

  // Varyings
  vHeight      = (aOriginalPosition.y + 0.5) / 3.5; // normalise 0→1
  vDistToMouse = dist2D;
  vRandom      = aRandom;
  vEvap        = influence;

  vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
  gl_Position  = projectionMatrix * mvPosition;

  // Point size — closer particles & higher peaks appear bigger
  float basePt = mix(1.2, 2.8, vHeight);
  float evapPt = 1.0 + influence * 1.6;
  gl_PointSize = basePt * evapPt * (250.0 / -mvPosition.z);
  gl_PointSize = clamp(gl_PointSize, 0.5, 6.0);
}
