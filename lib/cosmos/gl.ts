// The point engine, on three.js. 51,870 points, each on its own spring, all worked out
// on the graphics card sixty times a second.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  FloatType,
  HalfFloatType,
  LineSegments,
  Mesh,
  Matrix4,
  NearestFilter,
  NoBlending,
  NormalBlending,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { BRAIN_UNIT, loadBrain } from "@/lib/brain";
import { BODIES, bodies, createSatellites } from "@/lib/bodies";
import { BRAIN, HOLD, LAST, REACH, WORLD, formations, rng, sequence, solid, type Formation } from "@/lib/formations";
import { ORB, loadHands } from "@/lib/hands";
import { createMind, mindGLSL } from "@/lib/minds";
import { createCycle, world } from "@/lib/world";
import { bus } from "./bus";
import { createRoute } from "./route";
import type { Engine } from "./engine";

const shared = /* glsl */ `
  uniform vec2 uView, uCenter;
  uniform float uScale, uTime, uTwist, uWobble, uPulse;
  uniform mat4 uTurn;
  uniform float uBurst;
  uniform vec3 uHit;
  uniform float uSpread;
  // A crack starts at uHit and runs around the shell. 0 is whole, 1 has flown.
  float flown(vec3 d) { return smoothstep(0.0, 1.0, uBurst * 1.55 - (1.0 - dot(d, uHit)) * 0.275); }
  // Twist, wobble, turn, then place in pixels. Returns depth in z.
  vec3 place(vec3 p) {
    float a = uTwist * p.y;
    float c = cos(a), s = sin(a);
    p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
    p += uWobble * vec3(sin(p.y * 5.0 + uTime * 9.0), sin(p.x * 4.0 + uTime * 7.0), cos(p.y * 4.0 + uTime * 8.0));
    p *= 1.0 + uPulse * 0.5 * sin(length(p) * 7.0 - uPulse * 9.0);
    p = (uTurn * vec4(p, 1.0)).xyz;
    float d = 1.0 / (1.0 + p.z * 0.3);
    return vec3(uCenter + p.xy * uScale * d, d);
  }
  ${mindGLSL}
  vec4 toClip(vec2 px) {
    return vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
  }
`;

// Every shape lives in two textures, one texel per point. Both the physics pass
// and the drawing pass read them, so they always agree on where home is.
const reading = /* glsl */ `
  uniform highp sampler2D uFrom, uFromFlow, uTo, uToFlow, uRand;
  uniform float uMix, uIntro, uBowA, uBowB;
  // Center and size of the glass world in each shape. Size 0 means there is none.
  uniform vec4 uOrbA, uOrbB;
  vec3 along(vec4 spot, vec4 flow, float bow) {
    float t = fract(flow.w + uTime * 0.14);
    vec3 p = spot.xyz + flow.xyz * t;
    return p - (spot.xyz + flow.xyz * 0.5) * bow * 4.0 * t * (1.0 - t) * step(0.0001, dot(flow.xyz, flow.xyz));
  }
  // Dots on the shell leave with the glass they sit on.
  vec3 leave(vec3 p, vec4 rnd, vec4 orb, float moving) {
    if (orb.w == 0.0) return p;
    vec3 q = (p - orb.xyz) / orb.w;
    float l = length(q);
    // Only the held one changes shape. What drifts in from the palms eases into it.
    if (orb.w < 0.9 && l > 0.001) {
      float in1 = moving > 0.0 ? smoothstep(1.7, 1.05, l) : step(l, 1.1);
      p = mix(p, orb.xyz + minded(q / l) * l * orb.w, in1);
    }
    if (l < 0.93 || l > 1.09) return p;
    float b = flown(q / l);
    vec3 out1 = orb.w < 0.9 ? minded(q / l) : q / l;
    return p + (out1 * (0.16 + rnd.y * 0.62) + (rnd.yzw - 0.5) * 0.4) * b * orb.w * uSpread;
  }
  float eased(vec4 rnd) { return smoothstep(0.0, 1.0, clamp((uMix - rnd.x * 0.4) / 0.6, 0.0, 1.0)); }
  vec3 homeOf(ivec2 id, vec4 rnd, float e) {
    vec3 a = along(texelFetch(uFrom, id, 0), texelFetch(uFromFlow, id, 0), uBowA);
    vec3 b = along(texelFetch(uTo, id, 0), texelFetch(uToFlow, id, 0), uBowB);
    a = leave(a, rnd, uOrbA, dot(texelFetch(uFromFlow, id, 0).xyz, vec3(1.0)) == 0.0 ? 0.0 : 1.0);
    b = leave(b, rnd, uOrbB, dot(texelFetch(uToFlow, id, 0).xyz, vec3(1.0)) == 0.0 ? 0.0 : 1.0);
    vec3 p = mix(a, b, e) + (rnd.yzw - 0.5) * sin(e * 3.14159) * 1.1;
    vec3 far = normalize(rnd.yzw - 0.5) * (2.6 + rnd.x * 2.0);
    return mix(far, p, 1.0 - pow(1.0 - uIntro, 4.0));
  }
`;

// The physics. Each point is on its own soft spring, tied to where it belongs.
// xy is how far it has strayed in pixels, zw is how fast it is going.
const simVertex = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const simFragment = /* glsl */ `
  uniform highp sampler2D uState;
  uniform vec2 uPointer, uPush;
  uniform float uDt, uReach, uMess, uCalm, uWarp;
  ${shared}
  ${reading}
  void main() {
    ivec2 id = ivec2(gl_FragCoord.xy);
    vec4 rnd = texelFetch(uRand, id, 0);
    vec4 s = texelFetch(uState, id, 0);
    vec2 at = place(homeOf(id, rnd, eased(rnd))).xy + s.xy;
    vec2 away = at - uPointer;
    float m = max(length(away), 1.0);
    float g = exp(-m * m / (uReach * uReach));
    // A moving pointer drags points along with it and leaves a swirl behind.
    float speed = min(length(uPush), 2600.0);
    s.zw += (uPush * (0.35 + rnd.y * 0.75) - s.zw * step(1.0, speed)) * g * min(1.0, uDt * 9.0);
    vec2 side = vec2(-away.y, away.x) / m;
    s.zw += (away / m * (420.0 + speed * 0.9) + side * speed * (rnd.z - 0.5) * 1.6) * g * uDt * 3.2;
    // The mess: thrown outward, with enough noise to look unplanned.
    if (uMess > 0.0) {
      vec2 out2 = at - uCenter;
      float l = max(length(out2), 1.0);
      vec2 dir = normalize(out2 / l + (rnd.yz - 0.5) * 2.4);
      s.zw += dir * uMess * (500.0 + 2100.0 * rnd.w * rnd.w);
    }
    // While calm is low the springs are slack, so nothing hurries home.
    float k = mix(1.2, 26.0 + rnd.x * 34.0, uCalm);
    float drag = mix(1.5, 2.0 * 0.62 * sqrt(k), uCalm);
    s.zw += (-k * s.xy - drag * s.zw) * uDt;
    s.xy += s.zw * uDt;
    gl_FragColor = clamp(s, -4000.0, 4000.0);
  }
`;

const pointVertex = /* glsl */ `
  uniform highp sampler2D uState;
  uniform ivec2 uSide;
  uniform float uSize, uDpr, uPresence, uWarp;
  uniform vec3 uInk, uBrand, uFaint;
  varying vec3 vColor;
  varying float vAlpha;
  ${shared}
  ${reading}
  vec3 tint(float t) { return t < 0.5 ? uInk : t < 1.5 ? uBrand : t < 2.5 ? uFaint : uInk; }
  void main() {
    ivec2 id = ivec2(gl_VertexID % uSide.x, gl_VertexID / uSide.x);
    vec4 rnd = texelFetch(uRand, id, 0);
    vec4 s = texelFetch(uState, id, 0);
    float e = eased(rnd);
    float ta = texelFetch(uFrom, id, 0).w;
    float tb = texelFetch(uTo, id, 0).w;
    vec3 q = place(homeOf(id, rnd, e));
    // Scrolling fast shakes points loose along the direction of travel.
    q.y += uWarp * (rnd.x - 0.3) * 90.0;
    q.xy += s.xy;
    float hot = smoothstep(120.0, 900.0, length(s.zw));
    vColor = mix(mix(tint(ta), tint(tb), e), uBrand, hot * 0.75);
    float ghost = mix(step(2.5, ta), step(2.5, tb), smoothstep(0.55, 1.0, e));
    vAlpha = clamp(q.z * q.z, 0.25, 1.0) * uPresence * mix(1.0, 0.1, ghost * (1.0 - hot));
    gl_Position = toClip(q.xy);
    gl_PointSize = max(1.0, uSize * (0.65 + rnd.y * 0.75) * q.z * uDpr * mix(1.0, 0.7, ghost));
  }
`;

// The glass brain. Edges that turn away from you catch the light, so you see
// the folds on both sides and straight through the middle.
const glassVertex = /* glsl */ `
  attribute vec3 normal2;
  attribute float groove;
  varying vec3 vNormal2, vSpot;
  varying float vDepth, vGroove;
  ${shared}
  void main() {
    vec3 q = place(position);
    vNormal2 = (uTurn * vec4(normal2, 0.0)).xyz;
    vSpot = position;
    vDepth = q.z;
    vGroove = groove;
    gl_Position = toClip(q.xy);
  }
`;
const glassFragment = /* glsl */ `
  uniform vec3 uInk, uBrand;
  uniform float uAlpha, uTime, uGlow, uReveal;
  varying vec3 vNormal2, vSpot;
  varying float vDepth, vGroove;
  float busy(vec3 c, float r, float beat) {
    return exp(-dot(vSpot - c, vSpot - c) / r) * (0.5 + 0.5 * sin(uTime * beat + c.x * 9.0));
  }
  void main() {
    float facing = abs(normalize(vNormal2).z);
    float rim = pow(1.0 - facing, 2.4);
    float near = smoothstep(0.86, 1.16, vDepth);
    float leaf = vGroove < 90.0 ? smoothstep(0.05, 0.5, vGroove) : 0.0;
    float a = 0.018 + rim * 0.62 + leaf * 0.13;
    a *= mix(0.2, 1.0, near);
    // A scan sweeps through once when the brain arrives.
    float edge = uReveal * 2.7 - 1.3;
    float seen = smoothstep(edge, edge - 0.18, vSpot.x);
    float line = exp(-pow((vSpot.x - edge + 0.09) * 13.0, 2.0)) * step(uReveal, 0.999);
    float hot = busy(vec3(-0.62, -0.28, -0.62), 0.05, 1.7) + busy(vec3(0.42, -0.5, -0.5), 0.06, 1.1) + busy(vec3(0.1, 0.12, 0.7), 0.05, 1.4) + busy(vec3(-0.35, -0.55, 0.45), 0.05, 2.1);
    vec3 c = mix(uInk, uBrand, clamp(hot * 1.3 + line, 0.0, 1.0));
    float alpha = (a * (1.0 + hot * 1.6) + line * 0.35) * max(seen, line) * uAlpha * mix(0.8, 0.62, uGlow);
    gl_FragColor = vec4(c, clamp(alpha, 0.0, 1.0));
  }
`;

// The glass world, one triangle at a time. Each knows where it belongs, how to
// tumble when the crack reaches it, and to lift a little under the pointer.
const shardVertex = /* glsl */ `
  attribute vec3 aCenter, aCorner;
  attribute vec4 aSeed;
  uniform vec2 uFinger;
  uniform vec4 uOrb;
  uniform float uStrain, uPresent;
  varying vec3 vN, vCorner;
  varying float vDepth, vHot, vSeed, vGone;
  ${shared}
  vec3 spin(vec3 v, vec3 k, float a) {
    float c = cos(a), s = sin(a);
    return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
  }
  void main() {
    vec3 d = normalize(aCenter);
    float b = flown(d);
    vec3 mid = aCenter;
    vec3 corner = position;
    vec3 face = d;
    if (uOrb.w < 0.9) {
      mid = minded(d) * length(aCenter);
      corner = minded(normalize(position)) * length(position);
      // Two small steps along the surface give the direction it faces.
      vec3 u = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
      vec3 v = cross(d, u);
      face = normalize(cross(minded(normalize(d + u * 0.04)) - mid, minded(normalize(d + v * 0.04)) - mid));
    }
    vec2 away = place(uOrb.xyz + mid * uOrb.w).xy - uFinger;
    float front = smoothstep(0.1, -0.35, (uTurn * vec4(d, 0.0)).z);
    float lift = exp(-dot(away, away) / (uScale * uScale * 0.1 * uOrb.w * uOrb.w)) * front;
    vec3 k = normalize(aSeed.xyz - 0.5);
    float a = b * (1.5 + aSeed.w * 4.5) + lift * 0.5;
    float late = 1.0 - uPresent;
    vec3 p = mid + spin(corner - mid, k, a + late * 3.0) * 0.955;
    p += d * (b * uSpread * (0.16 + aSeed.w * 0.66) + lift * 0.17 + late * (0.5 + aSeed.x * 1.4));
    // Trembles just before it goes.
    p += d * uStrain * 0.02 * sin(uTime * 46.0 + aSeed.x * 40.0) * (1.0 - b);
    vec3 q = place(uOrb.xyz + p * uOrb.w);
    vN = (uTurn * vec4(spin(face, k, a), 0.0)).xyz;
    vCorner = aCorner;
    vDepth = q.z;
    vSeed = aSeed.y;
    vGone = b;
    float near = exp(-(1.0 - dot(d, uHit)) * 9.0);
    float beat = pow(0.5 + 0.5 * sin(uTime * (0.5 + aSeed.z) + aSeed.x * 60.0), 12.0);
    vHot = max(near * uStrain * 1.3, max(beat * 0.75 * step(0.8, aSeed.y), lift * 0.9));
    gl_Position = toClip(q.xy);
  }
`;
const shardFragment = /* glsl */ `
  uniform vec3 uInk, uBrand;
  uniform float uAlpha, uGlow, uTime;
  varying vec3 vN, vCorner;
  varying float vDepth, vHot, vSeed, vGone;
  void main() {
    vec3 n = normalize(vN);
    float facing = abs(n.z);
    float rim = pow(1.0 - facing, 2.0);
    vec3 w = fwidth(vCorner);
    vec3 e = smoothstep(vec3(0.0), w * 1.35, vCorner);
    float line = 1.0 - min(min(e.x, e.y), e.z);
    float shine = pow(max(0.0, dot(n, normalize(vec3(-0.45, -0.62, -0.64)))), 14.0);
    // Thin glass splits light. Just a hint of it.
    vec3 film = 0.55 + 0.45 * cos(6.283 * (facing * 0.9 + vSeed * 0.35 + vec3(0.02, 0.3, 0.62)));
    float near = smoothstep(0.84, 1.14, vDepth);
    float hot = clamp(vHot, 0.0, 1.0);
    vec3 glass = mix(mix(uInk, film * vec3(0.75, 0.5, 0.62), 0.5), film, uGlow * 0.72);
    vec3 c = mix(glass, uBrand, hot);
    c = mix(c, mix(uInk, uBrand, hot), line * mix(0.9, 0.5, uGlow));
    c = mix(c, vec3(1.0), shine * 0.85);
    float a = 0.035 + rim * 0.2 + hot * 0.3 + line * 0.34 + shine * mix(0.6, 0.4, uGlow) + vGone * 0.05;
    gl_FragColor = vec4(c, clamp(a * mix(0.28, 1.0, near), 0.0, 1.0) * uAlpha);
  }
`;

// Two hands made of the same glass as the brain, fading out at the wrist.
const palmVertex = /* glsl */ `
  attribute vec3 aFar, aNormal;
  attribute float aCuff;
  uniform float uClose;
  varying vec3 vN;
  varying float vDepth, vCuff;
  ${shared}
  void main() {
    vec3 q = place(mix(aFar, position, uClose));
    vN = (uTurn * vec4(aNormal, 0.0)).xyz;
    vDepth = q.z;
    vCuff = aCuff;
    gl_Position = toClip(q.xy);
  }
`;
const palmFragment = /* glsl */ `
  uniform vec3 uInk, uBrand;
  uniform float uAlpha, uGlow;
  varying vec3 vN;
  varying float vDepth, vCuff;
  void main() {
    vec3 n = normalize(vN);
    float rim = pow(1.0 - abs(n.z), 2.1);
    // Lit from above by the world they are holding.
    float warm = max(0.0, dot(n, normalize(vec3(0.0, -0.8, -0.6))));
    float back = mix(0.35, 1.0, step(n.z, 0.0));
    float a = (0.03 + rim * 0.62 + warm * warm * 0.16) * back * vCuff;
    gl_FragColor = vec4(mix(uInk, uBrand, warm * 0.55), clamp(a, 0.0, 1.0) * uAlpha * mix(0.85, 0.7, uGlow));
  }
`;

// The small bodies. Nearly solid, so each one reads at a glance, and drawn in
// two passes: the ones behind the world first, the ones in front of it last.
const moonVertex = /* glsl */ `
  attribute vec3 aCenter, aCorner, aFlat;
  attribute vec4 aSeed;
  attribute vec2 aWhich;
  uniform vec4 uSpot[${BODIES}];
  uniform mat3 uFace[${BODIES}];
  uniform float uGone[${BODIES}], uHot[${BODIES}];
  uniform float uFront, uPresent;
  varying vec3 vN, vCorner;
  varying float vTone, vGone, vHeat, vNear;
  ${shared}
  vec3 spin(vec3 v, vec3 k, float a) {
    float c = cos(a), s = sin(a);
    return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
  }
  void main() {
    int i = int(aWhich.x + 0.5);
    vec4 spot = uSpot[i];
    float late = 1.0 - uPresent;
    float b = max(uGone[i], late);
    vec3 k = normalize(aSeed.xyz - 0.5);
    float a = b * (1.5 + aSeed.w * 6.0);
    vec3 p = aCenter + spin(position - aCenter, k, a) * mix(1.0, 0.8, b);
    p += (normalize(aCenter + 0.001) * (0.2 + aSeed.w * 0.9) + (aSeed.xyz - 0.5) * 1.1) * b * (1.0 + late * 2.0);
    vec3 v = spot.xyz * (1.0 + late * 0.8) + uFace[i] * p * spot.w;
    float d = 1.0 / (1.0 + v.z * 0.3);
    vN = uFace[i] * spin(aFlat, k, a);
    vCorner = aCorner;
    vTone = aWhich.y;
    vGone = b;
    vHeat = uHot[i];
    vNear = smoothstep(1.4, -1.0, spot.z);
    gl_Position = toClip(uCenter + v.xy * uScale * d);
    gl_Position.z = clamp(v.z * 0.35, -0.98, 0.98);
    if ((spot.z < 0.0) != (uFront > 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const moonFragment = /* glsl */ `
  uniform vec3 uInk, uBrand, uGround;
  uniform float uAlpha, uGlow;
  varying vec3 vN, vCorner;
  varying float vTone, vGone, vHeat, vNear;
  void main() {
    vec3 n = normalize(vN);
    if (n.z > 0.0) n = -n;
    vec3 w = fwidth(vCorner);
    vec3 e = smoothstep(vec3(0.0), w * 1.25, vCorner);
    float line = 1.0 - min(min(e.x, e.y), e.z);
    float light = max(0.0, dot(n, normalize(vec3(-0.5, -0.7, -0.6))));
    float shine = pow(light, 18.0);
    vec3 film = 0.55 + 0.45 * cos(6.283 * (n.x * 0.35 + n.y * 0.5 + vec3(0.02, 0.3, 0.62)));
    float hot = clamp(vTone + vHeat * 0.35, 0.0, 1.0);
    vec3 glass = mix(uGround, mix(uInk, film, 0.6), 0.1 + light * mix(0.14, 0.26, uGlow));
    vec3 c = mix(glass, mix(uGround, uBrand, 0.42 + light * 0.58), hot);
    c = mix(c, mix(uInk, uBrand, hot * 0.6), line * mix(0.55, 0.85, hot * 0.4 + uGlow * 0.4));
    c = mix(c, vec3(1.0), shine * 0.6);
    float a = mix(0.9, 0.5, vGone) * mix(0.55, 1.0, vNear);
    gl_FragColor = vec4(c, a * uAlpha);
  }
`;

const pointFragment = /* glsl */ `
  uniform float uGlow;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = mix(smoothstep(1.0, 0.7, d), smoothstep(0.55, 0.25, d) + 0.35 * exp(-d * d * 4.0), uGlow);
    if (d > 1.0 || a < 0.01) discard;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const starVertex = /* glsl */ `
  attribute vec4 aRand;
  uniform vec2 uView;
  uniform float uScroll, uTime, uDpr, uWarp, uStars;
  varying float vAlpha;
  void main() {
    float depth = 0.15 + aRand.z * 0.85;
    float y = fract(aRand.y - uScroll * depth * 0.00035);
    float x = fract(aRand.x + uTime * 0.0012 * depth);
    vAlpha = uStars * depth * (0.55 + 0.45 * sin(uTime * (0.6 + aRand.w * 1.6) + aRand.w * 40.0));
    gl_Position = vec4(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
    gl_PointSize = (1.0 + aRand.w * 1.8 * depth) * uDpr * (1.0 + abs(uWarp) * 1.5);
  }
`;
const starFragment = /* glsl */ `
  uniform vec3 uStar;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(uStar, smoothstep(1.0, 0.2, d) * vAlpha);
  }
`;
const lineVertex = /* glsl */ `
  ${shared}
  uniform vec4 uOrb;
  void main() {
    vec3 p = position;
    if (uOrb.w > 0.0 && uOrb.w < 0.9) {
      vec3 q = (p - uOrb.xyz) / uOrb.w;
      p = uOrb.xyz + minded(normalize(q)) * length(q) * uOrb.w;
    }
    gl_Position = toClip(place(p).xy);
  }
`;
const lineFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uAlpha;
  void main() { gl_FragColor = vec4(uInk, uAlpha); }
`;

// Point counts are all multiples of 1,729. The sides are the texture they fill.
const TIERS = [
  { points: 51870, side: [273, 190], dpr: 1.75 },
  { points: 17290, side: [133, 130], dpr: 1.25 },
  { points: 5187, side: [91, 57], dpr: 1 },
];

const smooth = (t: number) => t * t * (3 - 2 * t);

interface Packed {
  spot: DataTexture;
  flow: DataTexture;
  form: Formation;
}

export function createGL(canvas: HTMLCanvasElement): Engine | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Asked for by address while testing, so never step down.
  const pinned = new URLSearchParams(location.search).get("engine") === "gl";
  let tier = innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 0;
  const MAX = TIERS[tier].points;
  const [SX, SY] = TIERS[tier].side;
  bus.points = MAX;

  const scene = new Scene();
  const camera = new OrthographicCamera();
  const base = {
    uView: { value: new Vector2(1, 1) },
    uCenter: { value: new Vector2() },
    uScale: { value: 1 },
    uTime: { value: 0 },
    uTwist: { value: 0 },
    uWobble: { value: 0 },
    uPulse: { value: 0 },
    uTurn: { value: new Matrix4() },
    uInk: { value: new Color() },
    uBrand: { value: new Color() },
    uFaint: { value: new Color() },
    uDpr: { value: 1 },
    uWarp: { value: 0 },
    uBurst: { value: 0 },
    uHit: { value: new Vector3(0, 0, -1) },
    uSpread: { value: 1 },
    uMindA: { value: 0 },
    uMindB: { value: 1 },
    uMindMix: { value: 0 },
    uMindTurn: { value: 0 },
  };
  const r = rng(99);
  const texture = (data: Float32Array<ArrayBuffer>) => {
    const t = new DataTexture(data, SX, SY, RGBAFormat, FloatType);
    t.needsUpdate = true;
    return t;
  };
  const kind = renderer.getContext().getExtension("EXT_color_buffer_float") ? FloatType : HalfFloatType;
  const target = () => new WebGLRenderTarget(SX, SY, { type: kind, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  let now = target();
  let next = target();
  const reads = {
    uFrom: { value: null as DataTexture | null },
    uFromFlow: { value: null as DataTexture | null },
    uTo: { value: null as DataTexture | null },
    uToFlow: { value: null as DataTexture | null },
    uRand: { value: texture(Float32Array.from({ length: MAX * 4 }, r)) },
    uState: { value: now.texture },
    uMix: { value: 0 },
    uIntro: { value: still ? 1 : 0 },
    uBowA: { value: 0 },
    uBowB: { value: 0 },
    uOrbA: { value: new Vector4() },
    uOrbB: { value: new Vector4() },
  };
  const uniforms = {
    ...base,
    ...reads,
    uSide: { value: new Vector2(SX, SY) },
    uSize: { value: 2 },
    uPresence: { value: 1 },
    uGlow: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: pointVertex,
    fragmentShader: pointFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const geometry = new BufferGeometry();
  // Points find themselves by number. This only tells three.js how many there are.
  geometry.setAttribute("position", new BufferAttribute(new Int8Array(MAX * 3), 3));
  geometry.setDrawRange(0, MAX);
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  const simUniforms = {
    ...base,
    ...reads,
    uPointer: { value: new Vector2(-9999, -9999) },
    uPush: { value: new Vector2() },
    uDt: { value: 0 },
    uReach: { value: 120 },
    uMess: { value: 0 },
    uCalm: { value: 1 },
  };
  const simMesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ uniforms: simUniforms, vertexShader: simVertex, fragmentShader: simFragment, depthTest: false, depthWrite: false, blending: NoBlending }),
  );
  simMesh.frustumCulled = false;
  const simScene = new Scene().add(simMesh);

  const cache = new Map<string, Packed>();
  const get = (i: number): Packed => {
    const id = sequence[i];
    const hit = cache.get(id);
    if (hit) return hit;
    const form = formations[id](MAX);
    const spot = new Float32Array(MAX * 4);
    const flow = new Float32Array(MAX * 4);
    for (let k = 0; k < MAX; k++) {
      for (let c = 0; c < 3; c++) {
        spot[k * 4 + c] = form.base[k * 3 + c];
        flow[k * 4 + c] = form.flow[k * 3 + c];
      }
      spot[k * 4 + 3] = form.tone[k];
      flow[k * 4 + 3] = form.phase[k];
    }
    const packed = { spot: texture(spot), flow: texture(flow), form };
    cache.set(id, packed);
    return packed;
  };
  const drop = (i: number) => {
    const id = sequence[i];
    const old = cache.get(id);
    old?.spot.dispose();
    old?.flow.dispose();
    cache.delete(id);
    pairA = pairB = -1;
  };

  // The brain itself arrives a little later than the dots do.
  const glassUniforms = { ...base, uAlpha: { value: 0 }, uGlow: uniforms.uGlow, uReveal: { value: 0 } };
  const glass = new Mesh(
    new BufferGeometry(),
    new ShaderMaterial({
      uniforms: glassUniforms,
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  glass.frustumCulled = false;
  glass.visible = false;
  let glassy = false;
  let gone = false;
  const fetchBrain = () =>
    void loadBrain().then((m) => {
      if (!m || gone) return;
      const g = glass.geometry;
      g.setAttribute("position", new BufferAttribute(Float32Array.from(m.position, (v) => v / BRAIN_UNIT), 3));
      g.setAttribute("normal2", new BufferAttribute(m.normal, 3, true));
      g.setAttribute("groove", new BufferAttribute(m.groove, 1, true));
      g.setIndex(new BufferAttribute(m.index, 1));
      glassy = true;
      drop(BRAIN);
    });

  const shardUniforms = {
    ...base,
    uOrb: { value: new Vector4(0, 0, 0, 1) },
    uAlpha: { value: 0 },
    uGlow: uniforms.uGlow,
    uStrain: { value: 0 },
    uPresent: { value: 0 },
    uFinger: { value: new Vector2(-9999, -9999) },
  };
  const shardGeometry = new BufferGeometry();
  {
    const { faces } = world();
    const count = faces.length / 9;
    const center = new Float32Array(faces.length);
    const seed = new Float32Array(count * 12);
    const corner = new Float32Array(faces.length);
    for (let i = 0; i < count; i++) {
      const s4 = [r(), r(), r(), r()];
      for (let v = 0; v < 3; v++) {
        for (let c = 0; c < 3; c++)
          center[i * 9 + v * 3 + c] = (faces[i * 9 + c] + faces[i * 9 + 3 + c] + faces[i * 9 + 6 + c]) / 3;
        corner[i * 9 + v * 3 + v] = 1;
        seed.set(s4, (i * 3 + v) * 4);
      }
    }
    shardGeometry.setAttribute("position", new BufferAttribute(faces, 3));
    shardGeometry.setAttribute("aCenter", new BufferAttribute(center, 3));
    shardGeometry.setAttribute("aCorner", new BufferAttribute(corner, 3));
    shardGeometry.setAttribute("aSeed", new BufferAttribute(seed, 4));
  }
  const shards = new Mesh(
    shardGeometry,
    new ShaderMaterial({
      uniforms: shardUniforms,
      vertexShader: shardVertex,
      fragmentShader: shardFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  shards.frustumCulled = false;
  const cycle = createCycle();
  const mind = createMind();
  const back = new Quaternion();
  const unit = new Vector3();

  const palmUniforms = { ...base, uAlpha: { value: 0 }, uGlow: uniforms.uGlow, uClose: { value: 0 } };
  const palms = new Mesh(
    new BufferGeometry(),
    new ShaderMaterial({
      uniforms: palmUniforms,
      vertexShader: palmVertex,
      fragmentShader: palmFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  palms.frustumCulled = false;
  palms.visible = false;
  let handy = false;
  const fetchHands = () =>
    void loadHands().then((m) => {
      if (!m || gone) return;
      const g = palms.geometry;
      g.setAttribute("position", new BufferAttribute(m.near, 3));
      g.setAttribute("aFar", new BufferAttribute(m.far, 3));
      g.setAttribute("aCuff", new BufferAttribute(m.cuff, 1));
      g.setAttribute("aNormal", new BufferAttribute(m.normal, 3));
      g.setIndex(new BufferAttribute(m.index, 1));
      handy = true;
      drop(REACH);
      drop(HOLD);
    });

  const moons = createSatellites();
  const moonUniforms = {
    ...base,
    uSpot: { value: moons.spot },
    uFace: { value: moons.turn },
    uGone: { value: moons.gone },
    uHot: { value: moons.hot },
    uGround: { value: new Color() },
    uGlow: uniforms.uGlow,
    uAlpha: { value: 0 },
    uPresent: { value: 0 },
  };
  const moonGeometry = new BufferGeometry();
  {
    const { tris, tones, owner } = bodies();
    const center = new Float32Array(tris.length);
    const flat = new Float32Array(tris.length);
    const corner = new Float32Array(tris.length);
    const seed = new Float32Array((tris.length / 3) * 4);
    const which = new Float32Array((tris.length / 3) * 2);
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < tones.length; i++) {
      const q = i * 9;
      a.fromArray(tris, q);
      b.fromArray(tris, q + 3);
      c.fromArray(tris, q + 6);
      const mid = a.clone().add(b).add(c).divideScalar(3);
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const s4 = [r(), r(), r(), r()];
      for (let v = 0; v < 3; v++) {
        mid.toArray(center, q + v * 3);
        n.toArray(flat, q + v * 3);
        corner[q + v * 3 + v] = 1;
        seed.set(s4, (i * 3 + v) * 4);
        which.set([owner[i], tones[i]], (i * 3 + v) * 2);
      }
    }
    moonGeometry.setAttribute("position", new BufferAttribute(tris, 3));
    moonGeometry.setAttribute("aCenter", new BufferAttribute(center, 3));
    moonGeometry.setAttribute("aFlat", new BufferAttribute(flat, 3));
    moonGeometry.setAttribute("aCorner", new BufferAttribute(corner, 3));
    moonGeometry.setAttribute("aSeed", new BufferAttribute(seed, 4));
    moonGeometry.setAttribute("aWhich", new BufferAttribute(which, 2));
  }
  const [moonsBehind, moonsAhead] = [0, 1].map((front) => {
    const m = new Mesh(
      moonGeometry,
      new ShaderMaterial({
        uniforms: { ...moonUniforms, uFront: { value: front } },
        vertexShader: moonVertex,
        fragmentShader: moonFragment,
        transparent: true,
        side: DoubleSide,
      }),
    );
    m.frustumCulled = false;
    return m;
  });

  const lineUniforms = { ...base, uOrb: shardUniforms.uOrb, uAlpha: { value: 0 } };
  const lines = new LineSegments(
    new BufferGeometry(),
    new ShaderMaterial({
      uniforms: lineUniforms,
      vertexShader: lineVertex,
      fragmentShader: lineFragment,
      transparent: true,
      depthTest: false,
    }),
  );
  lines.frustumCulled = false;

  const starUniforms = {
    uView: base.uView,
    uTime: base.uTime,
    uDpr: base.uDpr,
    uWarp: base.uWarp,
    uScroll: { value: 0 },
    uStars: { value: 1 },
    uStar: { value: new Color() },
  };
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute("aRand", new BufferAttribute(Float32Array.from({ length: 700 * 4 }, r), 4));
  starGeometry.setAttribute("position", new BufferAttribute(new Float32Array(700 * 3), 3));
  const stars = new Points(
    starGeometry,
    new ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthTest: false,
    }),
  );
  stars.frustumCulled = false;
  // Order matters more than distance here, so it is spelled out.
  [stars, moonsBehind, lines, glass, palms, shards, points, moonsAhead].forEach((o, i) => {
    o.renderOrder = i;
    scene.add(o);
  });

  let pairA = -1;
  let pairB = -1;
  const orbOf = (i: number, out: Vector4) =>
    i === WORLD ? out.set(0, 0, 0, 1) : i >= REACH ? out.set(ORB.x, ORB.y, ORB.z, ORB.r) : out.set(0, 0, 0, 0);
  const setPair = (a: number, b: number) => {
    if (a === pairA && b === pairB) return;
    const A = get(a);
    const B = get(b);
    pairA = a;
    pairB = b;
    reads.uFrom.value = A.spot;
    reads.uFromFlow.value = A.flow;
    reads.uTo.value = B.spot;
    reads.uToFlow.value = B.flow;
    reads.uBowA.value = A.form.bow;
    reads.uBowB.value = B.form.bow;
    orbOf(a, reads.uOrbA.value);
    orbOf(b, reads.uOrbB.value);
  };
  let lined = -1;
  const setLines = (i: number) => {
    if (i === lined) return;
    lined = i;
    const { form } = get(i);
    lines.visible = form.lines.length > 0;
    lines.geometry.dispose();
    lines.geometry = new BufferGeometry();
    lines.geometry.setAttribute("position", new BufferAttribute(form.lines, 3));
  };

  const colors = () => {
    const css = getComputedStyle(document.documentElement);
    const read = (n: string) => css.getPropertyValue(n).trim();
    // Colors are used as written, so skip color management.
    const set = (c: Color, n: string) => c.setStyle(read(n), "srgb-linear");
    set(base.uInk.value, "--ink");
    set(base.uBrand.value, "--brand");
    set(base.uFaint.value, "--faint");
    set(moonUniforms.uGround.value, "--bg");
    const dark = css.colorScheme.includes("dark");
    set(starUniforms.uStar.value, dark ? "--ink" : "--brand");
    starUniforms.uStars.value = dark ? 0.75 : 0.42;
    uniforms.uGlow.value = dark ? 1 : 0;
    for (const m of [material, glass.material, shards.material, palms.material]) {
      m.blending = dark ? AdditiveBlending : NormalBlending;
      m.needsUpdate = true;
    }
  };

  let w = 1;
  let h = 1;
  const spot = { x: 0, y: 0, scale: 1 };
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, TIERS[tier].dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    base.uDpr.value = dpr;
    base.uView.value.set(w, h);
    Object.assign(spot, bus.place(w, h));
  };

  // Turning: a quaternion the visitor spins, which slowly finds its way home.
  const turn = new Quaternion();
  const home = new Quaternion();
  const step = new Quaternion();
  const swayQ = new Quaternion();
  const axis = new Vector3();
  const spin = { x: 0, y: 0 };
  let held = false;
  let idle = 9;
  const aim = { x: 0, y: 0 };

  const route = createRoute();
  const pointer = { x: -9999, y: -9999, wasX: -9999, wasY: -9999, vx: 0, vy: 0 };
  let chaos = 0;
  let twist = 0;
  let drift = 0;
  let twistV = 0;
  let presence = 0;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let slow = 0;
  let judged = 0;
  let scrollWas = scrollY;
  let pin = 4;

  const render = (dt: number) => {
    const ease = (k: number) => (still ? 1 : 1 - Math.exp(-dt * k));
    clock += dt;
    const { a, b, mix } = route.step(dt, still, LAST);
    setPair(a, b);
    reads.uMix.value = mix;
    const near = route.near();
    const rest = route.rest();
    setLines(near);
    lineUniforms.uAlpha.value = (near >= REACH ? 1 : rest) * (near === 3 || near >= REACH ? 0.22 : 0.5) * presence * reads.uIntro.value;
    const brainy = near === BRAIN && glassy ? rest : 0;
    glass.visible = brainy > 0.01 && presence > 0.05;
    glassUniforms.uAlpha.value = brainy * presence;
    glassUniforms.uReveal.value = glass.visible ? Math.min(1, glassUniforms.uReveal.value + (still ? 1 : dt / 1.5)) : 0;

    // The hands glide from apart to together, so both count as one resting place.
    const holding = near >= REACH ? (a >= REACH ? 1 : Math.max(0, mix * 2 - 1)) : 0;
    const worldly = Math.max(holding, 1 - (near === WORLD ? 1 - rest : 1) * 1.4, 0);
    cycle.hold(near >= REACH);
    if (!still) cycle.step(dt, worldly > 0.9 && presence > 0.6);
    base.uBurst.value = cycle.burst;
    // Smaller explosions in the hands, so the pieces stay above them.
    base.uSpread.value = near >= REACH ? 0.55 : 0.62;
    if (!still) mind.step(dt, near >= REACH);
    base.uMindA.value = mind.a;
    base.uMindB.value = mind.b;
    base.uMindMix.value = mind.mix;
    base.uMindTurn.value = mind.turn;
    orbOf(near === WORLD || near >= REACH ? near : WORLD, shardUniforms.uOrb.value);
    shards.visible = worldly > 0.01 && presence > 0.05;
    palms.visible = handy && holding > 0.01 && presence > 0.05;
    palmUniforms.uAlpha.value = holding * presence;
    palmUniforms.uClose.value = smooth(a >= REACH ? (b === HOLD ? mix : 1) : 0);
    shardUniforms.uAlpha.value = worldly * presence;
    shardUniforms.uPresent.value = worldly * (1 - (1 - reads.uIntro.value) ** 3);
    shardUniforms.uStrain.value = cycle.strain;
    shardUniforms.uFinger.value.set(pointer.x, pointer.y);

    const goal = bus.place(w, h);
    // Pinned shapes travel with the page. They catch up fast, then stay glued.
    pin = goal.pin ? Math.min(60, pin + dt * 40) : 4;
    spot.x += (goal.x - spot.x) * ease(4);
    spot.y += (goal.y - spot.y) * ease(pin);
    spot.scale += (goal.scale - spot.scale) * ease(4);
    base.uCenter.value.set(spot.x, spot.y);
    base.uScale.value = spot.scale;
    presence += (bus.presence * (bus.presence < 0.5 ? (w < 760 ? 0.5 : 0.75) : 1) - presence) * ease(5);
    uniforms.uPresence.value = presence;
    uniforms.uSize.value = Math.max(1.3, Math.min(near === 7 ? 1.8 : 3.4, spot.scale / 96) * (near === 7 ? 1 : Math.max(0.62, Math.sqrt(17290 / TIERS[tier].points)))) * (uniforms.uGlow.value ? 1.5 : 1);
    simUniforms.uReach.value = Math.min(110, Math.max(60, spot.scale * 0.3));

    if (!held) {
      idle += dt;
      spin.x *= Math.exp(-dt * 1.7);
      spin.y *= Math.exp(-dt * 1.7);
      if (idle > 1.2) turn.slerp(home, ease(solid(near) ? 0.55 : 1.7));
    }
    const speed = Math.hypot(spin.x, spin.y);
    if (speed > 0.0001) {
      axis.set(-spin.y, spin.x, 0).normalize();
      step.setFromAxisAngle(axis, -speed * dt);
      turn.premultiply(step);
    }
    const loose = solid(near) ? 1 : 0.32;
    let to = near === WORLD ? clock * 0.13 : near === 7 ? Math.sin(clock * 0.09) * 0.55 : Math.sin(clock * 0.42) * 0.34;
    // Take the short way round when the pace changes.
    to += Math.round((drift - to) / 6.28319) * 6.28319;
    drift += (to - drift) * (reads.uIntro.value < 1 ? 1 : ease(near === WORLD || near === 7 ? 3 : 5));
    swayQ.setFromAxisAngle(axis.set(0, 1, 0), (still ? 0.35 : drift + aim.x * 0.35) * loose);
    step.setFromAxisAngle(axis.set(1, 0, 0), aim.y * 0.12 * loose);
    base.uTurn.value.makeRotationFromQuaternion(swayQ.premultiply(step).premultiply(turn));

    base.uHit.value.fromArray(cycle.hit).applyQuaternion(back.setFromRotationMatrix(base.uTurn.value).invert());

    // The jelly: twist is a spring that chases how fast you are spinning it.
    twistV += (-spin.x * 0.16 - twist) * 90 * dt;
    twistV *= Math.exp(-dt * 5);
    twist += twistV * dt;
    base.uTwist.value = Math.max(-2.4, Math.min(2.4, twist));
    base.uWobble.value = Math.min(0.05, Math.abs(twistV) * 0.012);
    base.uPulse.value *= Math.exp(-dt * 2.4);

    const velocity = (scrollY - scrollWas) / Math.max(dt, 0.008) / innerHeight;
    scrollWas = scrollY;
    const warp = Math.max(-1.4, Math.min(1.4, velocity * 0.35)) + bus.warp;
    base.uWarp.value += ((still ? 0 : warp) - base.uWarp.value) * ease(8);
    bus.warp *= Math.exp(-dt * 3);
    starUniforms.uScroll.value = scrollY;
    base.uTime.value = still ? 4 : clock;
    reads.uIntro.value = Math.min(1, reads.uIntro.value + dt / 2.1);

    const mooning = near === WORLD ? worldly : 0;
    moonsBehind.visible = moonsAhead.visible = mooning > 0.01 && presence > 0.05;
    moonUniforms.uAlpha.value = mooning * presence;
    moonUniforms.uPresent.value = shardUniforms.uPresent.value;
    if (moonsAhead.visible)
      moons.step(dt, {
        face: (x, y, z) => unit.set(x, y, z).applyMatrix4(base.uTurn.value).toArray(),
        x: spot.x,
        y: spot.y,
        scale: spot.scale,
        px: pointer.x,
        py: pointer.y,
        vx: pointer.vx,
        vy: pointer.vy,
        burst: cycle.burst,
        still,
      });

    // Physics. Skipped for visitors who asked for less motion.
    if (!still) {
      if (bus.mess) {
        simUniforms.uMess.value = 1;
        bus.mess = 0;
        chaos = 1;
      }
      chaos = Math.max(0, chaos - dt / 3.4);
      simUniforms.uCalm.value = (1 - chaos) ** 2.2;
      const seen = pointer.wasX > -999 && pointer.x > -999;
      const soft = 1 - Math.exp(-dt * 22);
      pointer.vx += ((seen ? (pointer.x - pointer.wasX) / Math.max(dt, 0.008) : 0) - pointer.vx) * soft;
      pointer.vy += ((seen ? (pointer.y - pointer.wasY) / Math.max(dt, 0.008) : 0) - pointer.vy) * soft;
      pointer.wasX = pointer.x;
      pointer.wasY = pointer.y;
      simUniforms.uPointer.value.set(pointer.x, pointer.y);
      simUniforms.uPush.value.set(pointer.vx, pointer.vy).clampLength(0, 2600);
      simUniforms.uDt.value = Math.min(dt, 1 / 30);
      reads.uState.value = now.texture;
      renderer.setRenderTarget(next);
      renderer.render(simScene, camera);
      renderer.setRenderTarget(null);
      [now, next] = [next, now];
      reads.uState.value = now.texture;
      simUniforms.uMess.value = 0;
    }
    renderer.render(scene, camera);
  };

  const frame = (at: number) => {
    raf = requestAnimationFrame(frame);
    const gap = at - last;
    last = at;
    bus.fps += (1000 / Math.max(gap, 1) - bus.fps) * 0.05;
    render(Math.min(0.05, gap / 1000));
    // Step down if frames keep arriving late.
    if (!pinned && gap < 250 && tier < TIERS.length - 1) {
      judged++;
      if (gap > 24) slow++;
      if (judged > 90) {
        if (slow > 40) {
          tier++;
          bus.points = TIERS[tier].points;
          geometry.setDrawRange(0, bus.points);
          resize();
        }
        judged = slow = 0;
      }
    }
  };
  const wake = () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  colors();
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  wake();
  // Prepare the remaining shapes while the browser is idle.
  let warmed = 0;
  const warmUp = () => {
    if (warmed === BRAIN) fetchBrain();
    if (warmed === REACH) fetchHands();
    if (warmed > LAST) return;
    get(warmed++);
    later = setTimeout(warmUp, 90);
  };
  let later = setTimeout(warmUp, 900);

  return {
    points: () => TIERS[tier].points,
    recolor: colors,
    pointer(x, y) {
      pointer.x = x;
      pointer.y = y;
      if (x > -999) {
        aim.x = (x / w) * 2 - 1;
        aim.y = (y / h) * 2 - 1;
      }
    },
    hold(on) {
      held = on;
      idle = 0;
      if (on) spin.x = spin.y = 0;
    },
    drag(dx, dy, dt) {
      const k = 1 / Math.max(120, spot.scale) / Math.max(dt, 0.008);
      spin.x = spin.x * 0.5 + dx * k * 1.15 * 0.5;
      spin.y = spin.y * 0.5 + dy * k * 1.15 * 0.5;
    },
    pulse(x, y) {
      const near = route.near();
      if (still) return "";
      if (near === WORLD) {
        const i = moons.under(x, y);
        if (i >= 0) {
          moons.smash(i);
          return "body";
        }
      }
      if (near === WORLD || near >= REACH) {
        cycle.now();
        return near === WORLD ? "world" : "body";
      }
      base.uPulse.value = 1;
      return "";
    },
    distance: (x, y) => (route.near() === WORLD && moons.under(x, y) >= 0 ? 0 : Math.hypot(x - spot.x, y - spot.y) / spot.scale),
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      clearTimeout(later);
      for (const p of cache.values()) {
        p.spot.dispose();
        p.flow.dispose();
      }
      now.dispose();
      next.dispose();
      shardGeometry.dispose();
      shards.material.dispose();
      palms.geometry.dispose();
      palms.material.dispose();
      moonGeometry.dispose();
      moonsBehind.material.dispose();
      moonsAhead.material.dispose();
      glass.geometry.dispose();
      glass.material.dispose();
      simMesh.geometry.dispose();
      simMesh.material.dispose();
      reads.uRand.value.dispose();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      geometry.dispose();
      starGeometry.dispose();
      lines.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
