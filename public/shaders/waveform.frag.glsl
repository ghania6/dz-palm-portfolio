uniform float uTime;

varying float vHeight;
varying float vDistToMouse;
varying float vRandom;
varying float vEvap;

// Smooth HSL-like palette blending
vec3 thermalColor(float t) {
  // t: 0.0 = base (blue), 0.5 = mid (lime), 1.0 = peak (red/orange)
  vec3 base  = vec3(0.0, 0.749, 1.0);       // #00BFFF electric blue
  vec3 mid   = vec3(0.224, 1.0, 0.078);     // #39FF14 lime green
  vec3 peak  = vec3(1.0, 0.271, 0.0);       // #FF4500 red-orange

  vec3 col;
  if (t < 0.5) {
    col = mix(base, mid, t * 2.0);
  } else {
    col = mix(mid, peak, (t - 0.5) * 2.0);
  }
  return col;
}

void main() {
  // Circular point sprite mask
  vec2 uv = gl_PointCoord - 0.5;
  float dist = length(uv);
  if (dist > 0.5) discard;

  // Soft edge falloff
  float alpha = 1.0 - smoothstep(0.3, 0.5, dist);

  // Pulsing heat: shift colour band over time with noise-like variation
  float pulse = sin(uTime * 1.2 + vRandom * 6.28318) * 0.04;
  float height = clamp(vHeight + pulse, 0.0, 1.0);

  vec3 color = thermalColor(height);

  // Evaporation brightens and desaturates towards white-hot
  float evapGlow = vEvap * 0.85;
  color = mix(color, vec3(1.0, 0.95, 0.8), evapGlow);
  alpha = mix(alpha, alpha * 0.5, vEvap * 0.5); // slightly transparent when scattered

  // Add subtle inner glow for peak particles
  float glow = (1.0 - dist * 2.0) * vHeight * 0.6;
  color += vec3(glow * 0.4, glow * 0.1, 0.0);

  gl_FragColor = vec4(color, alpha * 0.88);
}
