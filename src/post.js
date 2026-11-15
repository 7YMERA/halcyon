/*
 * A post-processing pass that runs before the bloom. A single NaN or absurdly bright pixel (a degenerate triangle, a specular
 * hot spot, a hundred additive particles piled on one pixel) would be blurred by the bloom across the whole screen, and as the
 * camera moves that haze pulses: it reads as the screen flickering.
 *
 * It zeroes NaN/Inf (written as a negated comparison, because NaN fails every comparison, whereas Direct3D compilers may
 * optimise isnan() away) and scales any pixel brighter than `max` down to it, keeping its colour.
 */
export const sanitizeShader = (max) => ({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      if (!(l >= 0.0 && l < 1e4)) { c = vec3(0.0); l = 0.0; }
      c *= min(1.0, ${max.toFixed(1)} / max(l, 1e-4));
      gl_FragColor = vec4(c, 1.0);
    }`,
});
