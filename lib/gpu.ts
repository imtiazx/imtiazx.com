let known: boolean | null = null;

/** True if the browser can do hardware 3D. Asked before downloading three.js. */
export function hasGPU() {
  const want = new URLSearchParams(location.search).get("engine");
  if (want === "gl") return true;
  if (want === "2d") return false;
  if (known === null) {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    // Some browsers offer 3D drawn by the processor and call it fine. It isn't.
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    known = Boolean(gl) && !/swiftshader|llvmpipe|softpipe|basic render/i.test(name);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return known;
}
