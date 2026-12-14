import { Renderer } from "ogl";

export function createRenderer(options: {
  alpha: boolean;
  dpr: number;
}): Renderer | null {
  const canvas = document.createElement("canvas");
  let gl: RenderingContext | null = null;
  try {
    // Probe the actual canvas instead of allocating a second WebGL context.
    const attributes = {
      alpha: options.alpha,
      premultipliedAlpha: false,
      antialias: false,
    };
    gl =
      canvas.getContext("webgl2", attributes) ??
      canvas.getContext("webgl", attributes);
    if (!gl) return null;
    return new Renderer({ ...options, canvas });
  } catch {
    if (gl && "getExtension" in gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return null;
  }
}

export function releaseRenderer(renderer: Renderer) {
  renderer.gl.canvas.remove();
  renderer.gl.getExtension("WEBGL_lose_context")?.loseContext();
}
