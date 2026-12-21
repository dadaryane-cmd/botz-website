/**
 * WebGL shaders for the home hero's red silk.
 *
 * A sheet of silk drapes in from the lower right. Its surface is a height field of long, broad
 * folds (sine bands along a diagonal, bent by slow domain-warped noise); the shading comes from
 * that surface's slope: a soft light from the upper left, deep red in the valleys of the folds and
 * a pale sheen along their ridges. The sheet's edge is a hem that sways slowly.
 * Output is premultiplied alpha, so the silk lies over the page without darkening it.
 */

export const VERTEX_SHADER = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`

export const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uPull;   // -1…1 sideways pull toward the cursor, already scaled
uniform float uHeight; // how high the silk reaches on the right, as a share of the hero
uniform float uFolds;  // how strongly the folds bend
uniform float uLight;  // 1.0 on the light theme

// 2D simplex noise (Ashima Arts / Stefan Gustavson, MIT).
vec3 permute(vec3 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
// Two octaves are enough: silk has broad folds, not fine detail.
float fbm(vec2 p){
  return 0.65 * snoise(p) + 0.35 * snoise(p * 2.07 + vec2(1.7, 9.2));
}

// The bend of the folds: a slowly drifting warp, shared by the surface and the hem.
vec2 warp(vec2 p, float t){
  return vec2(fbm(p * 0.55 + vec2(0.0, t * 0.045)), fbm(p * 0.55 + vec2(5.2, 1.3 - t * 0.038)));
}

// Height of the cloth: long folds running across the diagonal, bent by the warp.
float surface(vec2 p, vec2 bend, float t){
  vec2 r = p + uFolds * 0.75 * bend;
  float across = dot(r, vec2(0.83, 0.56)) + uPull;
  return sin(across * 4.2 + t * 0.32) + 0.45 * sin(across * 9.1 - t * 0.21 + 2.0 * bend.x);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;          // (0,0) bottom-left
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime;
  vec2 bend = warp(p, t);

  // The hem: low under the copy on the left, rising to uHeight on the right, swaying with the warp.
  float hem = uHeight * (0.2 + 0.8 * smoothstep(0.44, 1.0, uv.x) + 0.06 * bend.y + 0.04 * uPull);
  float inside = hem - uv.y;
  float pixel = 1.5 / uRes.y;
  float cloth = smoothstep(-pixel, pixel * 2.0, inside);

  // Surface slope from neighbouring heights (the warp is smooth enough to reuse).
  float e = 0.012;
  float height = surface(p, bend, t);
  float slopeX = surface(p + vec2(e, 0.0), bend, t) - height;
  float slopeY = surface(p + vec2(0.0, e), bend, t) - height;
  vec3 normal = normalize(vec3(-slopeX / e * 0.12, -slopeY / e * 0.12, 1.0));
  // Toward the bottom edge the cloth lies flat: the folds settle gradually over its lower half,
  // so they never stop along a line.
  float settle = 1.0 - smoothstep(0.0, uHeight * 0.6, uv.y);
  normal = normalize(mix(normal, vec3(0.0, 0.0, 1.0), settle));
  // The hem curls under a little: its last strip faces downward.
  float curl = 1.0 - smoothstep(0.0, 0.03, inside);
  normal = normalize(normal + vec3(0.0, -0.9, 0.0) * curl);

  vec3 toLight = normalize(vec3(-0.45, 0.6, 0.75));
  float diffuse = clamp(dot(normal, toLight), 0.0, 1.0);
  // Silk's sheen is broad and soft, not a sharp plastic spot.
  vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
  float sheen = pow(clamp(dot(normal, halfway), 0.0, 1.0), 30.0);

  // Brand reds: #3D0D0A in the deepest folds → #931C16 → #C42D22 in the light, pale sheen on top.
  vec3 deep = vec3(0.239, 0.051, 0.039);
  vec3 brand = vec3(0.576, 0.110, 0.086);
  vec3 lit = vec3(0.769, 0.176, 0.133);
  vec3 colour = mix(deep, brand, smoothstep(0.05, 0.55, diffuse));
  colour = mix(colour, lit, smoothstep(0.55, 0.95, diffuse));
  colour += vec3(1.0, 0.78, 0.74) * sheen * mix(0.4, 0.5, uLight);
  // And its colour settles on flat brand red, the colour of the section that follows, so the
  // silk flows on into it.
  colour = mix(colour, brand, 1.0 - smoothstep(0.0, uHeight * 0.45, uv.y));

  float alpha = cloth;
  vec3 premultiplied = colour * alpha;

  // A soft shadow under the hem on the light theme, so the cloth lies on the page.
  float shadow = (1.0 - cloth) * exp(-max(-inside, 0.0) / 0.022) * 0.16 * uLight;
  premultiplied = premultiplied + vec3(0.239, 0.051, 0.039) * shadow * (1.0 - alpha);
  alpha = alpha + shadow * (1.0 - alpha);

  gl_FragColor = vec4(premultiplied, alpha);
}
`
