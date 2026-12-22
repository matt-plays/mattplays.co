"use client";

import { useEffect, useRef } from "react";
import { render, setup } from "@/lib/custom-effects/pottery-speckles";

/**
 * The fill of the hero's pottery shape: the "Organic pottery speckles" shader
 * the 2026 file authors on that vector (2865:7350), run as the file wrote it.
 *
 * lib/custom-effects/pottery-speckles.ts is that shader, untouched. This is
 * only the host it needs -- a WebGPU canvas handed to its setup() and
 * render() -- because the shader is static, so one frame is the whole job.
 *
 * The canvas is the vector's own size in the file, 860 x 426, and CSS scales
 * it from there. The shader measures its flecks in output pixels, so drawing
 * it at any other size would change how big the speckle is against the shape.
 *
 * Without WebGPU nothing is drawn and the shape keeps the flat ground colour
 * its parent paints, which is the shader's own background.
 */

/* The values the file sets on this instance of the shader. */
const PARAMS = {
  backgroundColor: { r: 0.9176470041275024, g: 0.9058820009231567, b: 0.8941180109977722, a: 1 },
  accentColor1: { r: 0.1599999964237213, g: 0.12999999523162842, b: 0.10000000149011612, a: 1 },
  accentColor2: { r: 0.4000000059604645, g: 0.23999999463558197, b: 0.12999999523162842, a: 1 },
  accentColor3: { r: 0.5799999833106995, g: 0.47999998927116394, b: 0.3100000023841858, a: 1 },
  accentCount: 2,
  density: 0.3400000035762787,
  minSpeckleSize: 0.800000011920929,
  maxSpeckleSize: 4.800000190734863,
  shapeVariation: 0.7200000286102295,
  clustering: 0.2800000011920929,
  balance1: 0.5600000023841858,
  balance2: 0.28999999165534973,
  balance3: 0.15000000596046448,
  seed: 17,
  edgeSoftness: 0.18000000715255737,
  surfaceGrain: 0.054999999701976776,
};

export const POTTERY_SIZE = { width: 860, height: 426 };

export default function PotterySpeckle() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    /* WebGPU has no types in this project's lib, and this is its only user. */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gpu = (navigator as any).gpu;
    if (!canvas || !gpu) return;
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let device: any = null;

    (async () => {
      try {
        const adapter = await gpu.requestAdapter();
        if (!adapter || cancelled) return;
        device = await adapter.requestDevice();
        if (cancelled) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const context = canvas.getContext("webgpu") as any;
        if (!context) return;
        context.configure({
          device,
          format: gpu.getPreferredCanvasFormat(),
          alphaMode: "premultiplied",
        });
        const frame = { state: {}, params: PARAMS, output: context.getCurrentTexture() };
        setup(device, frame);
        render(device, frame);
        canvas.setAttribute("data-drawn", "");
      } catch {
        /* Leave the flat ground in place. */
      }
    })();

    return () => {
      cancelled = true;
      device?.destroy?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="home-hero__speckle"
      width={POTTERY_SIZE.width}
      height={POTTERY_SIZE.height}
    />
  );
}
