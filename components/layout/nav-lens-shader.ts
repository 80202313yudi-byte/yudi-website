// The horizontal pill path of Liquid Glass UI's engine.ts and glass-lens.tsx.
// MIT, Bilal Abdullah Gürşen. See public/licenses/liquid-glass.txt.
export const vertex = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0., 1.); }
`;

// Distances use the kit's 80 units per tab height. The track is opaque,
// so only the alpha of the three labels needs to be sampled through it.
export const fragment = `#version 300 es
precision highp float;
uniform sampler2D labels;
uniform vec2 size;
uniform vec2 center;
uniform vec2 halfSize;
uniform vec3 track;
uniform vec3 pill;
uniform vec3 ink;
uniform vec2 light;
uniform vec2 touchPoint;
uniform float unit;
uniform float open;
uniform float landing;
uniform float contact;
out vec4 pixel;

float shape(vec2 p) {
  float r = min(halfSize.x, halfSize.y) - 1.;
  vec2 q = abs(p) - halfSize + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

float heightAt(float distance, float bevel) {
  float t = pow(clamp(-distance / bevel, 0., 1.), 1. / 1.4);
  return sqrt(1. - (1. - t) * (1. - t));
}

float glyph(vec2 p, float level) {
  return textureLod(labels, (center + p) * unit / size, level).a;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = px / unit - center;
  float d = shape(p);
  float aa = max(fwidth(d), 0.0001);
  float mask = 1. - smoothstep(-aa, aa, d);
  vec2 rel = p / halfSize;

  float offset = 19.8 * mix(.5, 1., open);
  float softness = 30.6 * mix(.6, 1., open);
  float shadow = 1. - smoothstep(-6., softness, shape(p - vec2(0., offset)));
  shadow += 1. - smoothstep(-10., softness * 1.5, shape(p - vec2(0., offset * 1.6)));
  shadow *= (.08 + .92 * smoothstep(-.1, .9, rel.y)) * smoothstep(-4., 14., d);
  float border = min(min(px.x, size.x - px.x), min(px.y, size.y - px.y));
  shadow *= .12 * open * mix(.55, 1., open) * smoothstep(0., 14., border);
  pixel = vec4(0., 0., 0., 1. - pow(1. - shadow, 1. / 2.2));
  if (mask <= 0.) return;

  float bevel = mix(33.6, 55.8, open);
  float h = heightAt(d, bevel);
  float dx = shape(p + vec2(1.25, 0.));
  float dy = shape(p + vec2(0., 1.25));
  vec2 dir = normalize(vec2(dx, dy) - d + .000001);
  vec2 slope = (vec2(heightAt(dx, bevel), heightAt(dy, bevel)) - h) / 1.25;
  vec3 normal = normalize(vec3(-42. * slope, 1.));

  // Grow the bend, magnification and edge blur continuously with the lens.
  float edge = 1. - smoothstep(0., bevel * .35, -d);
  float amount = mix(6., 37., open) * .9 * mix(.06, 1., open);
  vec2 bend = -dir * amount * pow(edge, 1.6);
  vec2 at = p / (1. + .12 * open * h) + bend;
  float lod = max(0., mix(4., mix(.35, 2.2, pow(edge, 1.3)), open) + log2(unit / 2.27));
  vec2 spread = bend * (.042 * open);
  vec3 alpha = vec3(glyph(at + spread, lod), glyph(at, lod), glyph(at - spread, lod));
  vec3 glass = mix(track, ink, alpha);
  float top = ((1. - smoothstep(-.05, .75, rel.y)) * (1. - rel.x * .12) * .18 + .02) * open;
  glass *= pow(1. - vec3(1., 1., .72) * top, vec3(1. / 2.2));
  glass = mix(pill, glass, open);

  // The light is directional. The opposite rim catches a softer reflection.
  vec2 positive = max(dir, 0.);
  vec2 negative = max(-dir, 0.);
  float right = positive.x, down = positive.y, left = negative.x, up = negative.y;
  float inner = .1 * open;
  float band = smoothstep(-.19 * bevel, -.024 * bevel, d);
  float deep = smoothstep(-.73 * bevel, -.13 * bevel, d);
  float ring = (d + .45 * bevel) / (.26 * bevel);
  float shade = 1. - band * (up + .6 * left + .3 * right + .15 * down) * 2.2 * inner;
  shade *= 1. - deep * left * 2. * inner;
  shade *= 1. - exp(-ring * ring) * (.9 * right + .5 * up + .4 * left + .3 * down) * 1.5 * inner;
  glass *= pow(max(shade, 0.), 1. / 2.2);

  float width = max(1.1 / unit, 1.);
  float line = 1. - smoothstep(0., 1.6 * width, abs(d + 1.8 * width));
  float studio = .9 * right * right * exp(-p.y * p.y / 900.) + .2 * down * down + .55 * left * left;
  float aim = dot(dir, light);
  float rim = mix(studio, aim * aim * (aim > 0. ? .9 : .55), .4);
  float fresnel = pow(clamp(1. - normal.z, 0., 1.), 6.);
  glass += (line * rim * .55 + fresnel * .02 * mix(right, max(aim, 0.), .4)) * open;
  glass += vec3(1., .92, .86) * smoothstep(.72, .98, 1. - h) * down * .08 * open;
  float reach = max(72., 1.8 * halfSize.x);
  glass = mix(glass, vec3(1.), contact * max(0., 1. - length(p - touchPoint) / reach));
  float brightness = max(dot(glass, vec3(.2126, .7152, .0722)), .0001);
  glass *= pow(brightness, 1. / (1. + landing)) / brightness;
  float front = glyph(p, 0.) * (1. - open);
  pixel = mix(pixel, vec4(mix(clamp(glass, 0., 1.), ink, front), 1.), mask);
}
`;
