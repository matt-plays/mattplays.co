// @ts-nocheck
/*
 * "Organic pottery speckles" -- the shader authored on the home hero's
 * pottery shape (2865:7350) in Portfolio Core 2026, exactly as the file
 * exports it. Do not edit by hand: re-export from Figma instead.
 * Hosted by components/home/PotterySpeckle.tsx.
 */

// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component: unknown,
  _properties: unknown,
): void {}

export default function Effect() { }
export function setup(device, frame) {
    var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  backgroundColor: vec4f,
  accentColor1: vec4f,
  accentColor2: vec4f,
  accentColor3: vec4f,
  accentCount: vec4f,
  density: vec4f,
  minSpeckleSize: vec4f,
  maxSpeckleSize: vec4f,
  shapeVariation: vec4f,
  clustering: vec4f,
  balance1: vec4f,
  balance2: vec4f,
  balance3: vec4f,
  seed: vec4f,
  edgeSoftness: vec4f,
  surfaceGrain: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

fn hash21(p: vec2f) -> f32 {
  // Float-only hashing avoids unsigned overflow/bitcast dependencies in
  // renderer backends while keeping each jittered candidate deterministic.
  var h = fract(vec3f(p.x, p.y, p.x) * vec3f(0.1031, 0.1030, 0.0973));
  h = h + vec3f(dot(h, h.yzx + vec3f(33.33)));
  return fract((h.x + h.y) * h.z);
}

fn hash22(p: vec2f) -> vec2f {

  let n = hash21(p);

  return vec2f(n, hash21(p + vec2f(37.17, 11.83)));

}

fn valueNoise(p: vec2f) -> f32 {

  let i = floor(p);

  let f = fract(p);

  let u = f * f * (3.0 - 2.0 * f);

  let a = hash21(i);

  let b = hash21(i + vec2f(1.0, 0.0));

  let c = hash21(i + vec2f(0.0, 1.0));

  let d = hash21(i + vec2f(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);

}

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment fn fs_main(@location(0) outputUv_in: vec2f) -> @location(0) vec4f {
  let time = u.frameData.x;
  let outputUv = outputUv_in;
  let dims = max(u.frameData.yz, vec2f(1.0));
  let inputDims = max(u.inputDimsData.xy, vec2f(1.0));
  let inputTexel = vec2f(1.0) / inputDims;
  let uv = outputUv;
  // texel and aspect are input-relative to match uv. Zoom fills rescale texel
  // alongside their uv redefinition below (see zoomLocal).
  let texel = inputTexel;
  let aspect = inputDims.x / max(inputDims.y, 1.0);
  let backgroundColor = u.backgroundColor;
  let accentColor1 = u.accentColor1;
  let accentColor2 = u.accentColor2;
  let accentColor3 = u.accentColor3;
  // accentCount: 0=1, 1=2, 2=3
  let accentCount = i32(u.accentCount.x + 0.5);
  let density = u.density.x;
  let minSpeckleSize = u.minSpeckleSize.x;
  let maxSpeckleSize = u.maxSpeckleSize.x;
  let shapeVariation = u.shapeVariation.x;
  let clustering = u.clustering.x;
  let balance1 = u.balance1.x;
  let balance2 = u.balance2.x;
  let balance3 = u.balance3.x;
  let seed = u.seed.x;
  let edgeSoftness = u.edgeSoftness.x;
  let surfaceGrain = u.surfaceGrain.x;
  let pixel = uv * dims;
  let safeMin = max(0.15, min(minSpeckleSize, maxSpeckleSize));
  let safeMax = max(safeMin + 0.05, max(minSpeckleSize, maxSpeckleSize));
  let cellSize = max(3.0, safeMax * 2.35);
  // Index a skewed lattice, then place two fully jittered independent candidates
  // per cell. Variable 0–2 occupancy removes the one-dot-per-square signature.
  let latticeDet = 1.0727;
  let gridPos = vec2f(
    0.88 * pixel.x + 0.47 * pixel.y,
    -0.41 * pixel.x + pixel.y
  ) / (cellSize * latticeDet);
  let baseCell = floor(gridPos);
  let seedShift = vec2f(seed * 13.71, seed * 29.43);
  var coverage = 0.0;
  var chosenColor = accentColor1;
  var bestDistance = 100000.0;
  for (var oy = -2; oy <= 2; oy = oy + 1) {
    for (var ox = -2; ox <= 2; ox = ox + 1) {
      let cell = baseCell + vec2f(f32(ox), f32(oy));
      for (var candidate = 0; candidate < 2; candidate = candidate + 1) {
        let candidateOffset = vec2f(f32(candidate) * 173.17, f32(candidate) * 97.31);
        let rnd = hash22(cell + seedShift + candidateOffset);
        let rnd2 = hash22(cell + seedShift + candidateOffset + vec2f(91.7, 43.2));
        let latticePoint = cell + vec2f(0.025) + rnd * 0.95;
        let center = vec2f(
          latticePoint.x - 0.47 * latticePoint.y,
          0.41 * latticePoint.x + 0.88 * latticePoint.y
        ) * cellSize;
        let clusterNoise = valueNoise(center / max(48.0, safeMax * 18.0) + seedShift * 0.013);
        let clusterWeight = mix(1.0, smoothstep(0.18, 0.82, clusterNoise) * 1.65, clustering);
        let existence = density * 0.5 * clusterWeight;
        let exists = step(rnd2.x, clamp(existence, 0.0, 0.82));
        let sizeBias = pow(rnd2.y, 1.8);
        let radius = mix(safeMin, safeMax, sizeBias) * 0.5;
        let delta = pixel - center;
        let angle = atan2(delta.y, delta.x);
        let lobeA = sin(angle * (3.0 + floor(rnd.x * 4.0)) + rnd.y * 6.28318);
        let lobeB = sin(angle * (7.0 + floor(rnd2.x * 5.0)) + rnd2.y * 6.28318);
        let organicRadius = radius * (1.0 + shapeVariation * (0.16 * lobeA + 0.08 * lobeB));
        let stretch = mix(1.0, mix(0.52, 1.65, rnd.x), shapeVariation * 0.75);
        let cs = cos(rnd.y * 6.28318);
        let sn = sin(rnd.y * 6.28318);
        let rotated = vec2f(delta.x * cs - delta.y * sn, delta.x * sn + delta.y * cs);
        let shapedDistance = length(vec2f(rotated.x / stretch, rotated.y * stretch));
        let softnessPx = mix(0.12, max(0.45, radius * 0.75), edgeSoftness);
        let fleck = exists * (1.0 - smoothstep(organicRadius - softnessPx, organicRadius + softnessPx, shapedDistance));
        if (fleck > coverage || (fleck > 0.001 && shapedDistance < bestDistance)) {
          coverage = max(coverage, fleck);
          bestDistance = shapedDistance;
          let colorDomain = center / cellSize + candidateOffset;
        let domain1 = vec2f(
          colorDomain.x * 0.9396926 - colorDomain.y * 0.3420201,
          colorDomain.x * 0.3420201 + colorDomain.y * 0.9396926
        ) + vec2f(17.31, 83.19) + seedShift * 0.071;
        let domain2 = vec2f(
          colorDomain.x * 0.7660444 + colorDomain.y * 0.6427876,
          -colorDomain.x * 0.6427876 + colorDomain.y * 0.7660444
        ) + vec2f(61.73, 29.47) + seedShift * 0.113;
        let domain3 = vec2f(
          colorDomain.x * 0.4539905 - colorDomain.y * 0.8910065,
          colorDomain.x * 0.8910065 + colorDomain.y * 0.4539905
        ) + vec2f(103.21, 7.83) + seedShift * 0.157;
        let score1 = pow(max(hash21(domain1), 0.0001), 1.0 / max(balance1, 0.0001));
        let score2 = pow(max(hash21(domain2), 0.0001), 1.0 / max(balance2, 0.0001));
        let score3 = pow(max(hash21(domain3), 0.0001), 1.0 / max(balance3, 0.0001));
          if (accentCount == 0) {
            chosenColor = accentColor1;
          } else if (accentCount == 1) {
            chosenColor = select(accentColor2, accentColor1, score1 >= score2);
          } else {
            if (score1 >= score2 && score1 >= score3) {
              chosenColor = accentColor1;
            } else if (score2 >= score3) {
              chosenColor = accentColor2;
            } else {
              chosenColor = accentColor3;
            }
          }
        }
      }
    }
  }
  let fineGrain = hash21(floor(pixel * 1.7) + seedShift * 3.1) - 0.5;
  let broadGrain = valueNoise(pixel / 2.6 + seedShift) - 0.5;
  let grain = (fineGrain * 0.65 + broadGrain * 0.35) * surfaceGrain;
  let ground = vec4f(clamp(backgroundColor.rgb + vec3f(grain), vec3f(0.0), vec3f(1.0)), backgroundColor.a);
  let fleckColor = vec4f(clamp(chosenColor.rgb + vec3f(grain * 0.35), vec3f(0.0), vec3f(1.0)), chosenColor.a);
  return mix(ground, fleckColor, clamp(coverage * chosenColor.a, 0.0, 1.0));
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformBuf = device.createBuffer({
        size: 288,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
export function render(device, frame) {
    var params = frame.params || {};
    function finiteNumber(value, fallback) {
        var num = Number(value);
        return Number.isFinite(num) ? num : fallback;
    }
    function numberParam(name, fallback) {
        return finiteNumber(params[name], fallback);
    }
    function boolParam(name, fallback) {
        if (typeof params[name] === 'boolean')
            return params[name] ? 1 : 0;
        return fallback ? 1 : 0;
    }
    function selectParam(name, count, fallbackIndex) {
        // A select is a numeric dropdown: params[name] is the chosen option's index.
        var index = Math.round(Number(params[name]));
        return Number.isFinite(index) && index >= 0 && index < count ? index : fallbackIndex;
    }
    function colorParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.r, fallback[0]),
            finiteNumber(value.g, fallback[1]),
            finiteNumber(value.b, fallback[2]),
            finiteNumber(value.a, fallback[3]),
        ];
    }
    function pointParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
        ];
    }
    function pointRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
        ];
    }
    function pointPointLineParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.x2, fallback[2]),
            finiteNumber(value.y2, fallback[3]),
        ];
    }
    function pointAngleRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
            finiteNumber(value.angle, fallback[3]),
        ];
    }
    function colorPointParam(name, fallback) {
        var value = params[name] || {};
        var color = value.color || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            0,
            0,
            finiteNumber(color.r, fallback[2]),
            finiteNumber(color.g, fallback[3]),
            finiteNumber(color.b, fallback[4]),
            finiteNumber(color.a, fallback[5]),
        ];
    }
    function gradientParam(name, fallback) {
        var value = params[name] || {};
        var stops = Array.isArray(value.stops) && value.stops.length > 0 ? value.stops : fallback;
        // Layout: 8 stop colors (rgba), then 8 positions packed 4-per-vec4, then the live count.
        var out = new Array(44).fill(0);
        var count = Math.min(stops.length, 8);
        for (var i = 0; i < count; i++) {
            var stop = stops[i] || {};
            var color = stop.color || {};
            out[i * 4] = finiteNumber(color.r, 0);
            out[i * 4 + 1] = finiteNumber(color.g, 0);
            out[i * 4 + 2] = finiteNumber(color.b, 0);
            out[i * 4 + 3] = finiteNumber(color.a, 1);
            out[32 + i] = finiteNumber(stop.position, 0);
        }
        out[40] = count;
        return out;
    }
    var output = frame.output || {};
    var width = Math.max(1, finiteNumber(output.width, 1));
    var height = Math.max(1, finiteNumber(output.height, 1));
    var time = 0;
    var inputWidth = width;
    var inputHeight = height;
    device.queue.writeBuffer(frame.state.uniformBuf, 0, new Float32Array([
        time, width, height, 0,
        inputWidth, inputHeight, 0, 0,
        ...colorParam("backgroundColor", [0.91, 0.84, 0.69, 1]),
        ...colorParam("accentColor1", [0.16, 0.13, 0.1, 1]),
        ...colorParam("accentColor2", [0.4, 0.24, 0.13, 1]),
        ...colorParam("accentColor3", [0.58, 0.48, 0.31, 1]),
        selectParam("accentCount", 3, 2), 0, 0, 0,
        numberParam("density", 0.34), 0, 0, 0,
        numberParam("minSpeckleSize", 0.8), 0, 0, 0,
        numberParam("maxSpeckleSize", 4.8), 0, 0, 0,
        numberParam("shapeVariation", 0.72), 0, 0, 0,
        numberParam("clustering", 0.28), 0, 0, 0,
        numberParam("balance1", 0.56), 0, 0, 0,
        numberParam("balance2", 0.29), 0, 0, 0,
        numberParam("balance3", 0.15), 0, 0, 0,
        numberParam("seed", 17), 0, 0, 0,
        numberParam("edgeSoftness", 0.18), 0, 0, 0,
        numberParam("surfaceGrain", 0.055), 0, 0, 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: frame.state.uniformBuf } },
        ],
    });
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    "backgroundColor": {
        type: "color",
        label: "Background",
        defaultValue: { "r": 0.91, "g": 0.84, "b": 0.69, "a": 1 },
    },
    "accentColor1": {
        type: "color",
        label: "Accent 1",
        defaultValue: { "r": 0.16, "g": 0.13, "b": 0.1, "a": 1 },
    },
    "accentColor2": {
        type: "color",
        label: "Accent 2",
        defaultValue: { "r": 0.4, "g": 0.24, "b": 0.13, "a": 1 },
    },
    "accentColor3": {
        type: "color",
        label: "Accent 3",
        defaultValue: { "r": 0.58, "g": 0.48, "b": 0.31, "a": 1 },
    },
    "accentCount": {
        type: "number",
        label: "Accent colors",
        defaultValue: 2,
        control: "select",
        options: [{ "value": 0, "label": "1" }, { "value": 1, "label": "2" }, { "value": 2, "label": "3" }],
    },
    "density": {
        type: "number",
        label: "Density",
        defaultValue: 0.34,
        control: "slider",
        min: 0.03,
        max: 0.95,
        step: 0.01,
    },
    "minSpeckleSize": {
        type: "number",
        label: "Minimum size",
        defaultValue: 0.8,
        control: "slider",
        min: 0.2,
        max: 6,
        step: 0.1,
        unit: "px",
    },
    "maxSpeckleSize": {
        type: "number",
        label: "Maximum size",
        defaultValue: 4.8,
        control: "slider",
        min: 0.5,
        max: 18,
        step: 0.1,
        unit: "px",
    },
    "shapeVariation": {
        type: "number",
        label: "Shape variation",
        defaultValue: 0.72,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "clustering": {
        type: "number",
        label: "Clustering",
        defaultValue: 0.28,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "balance1": {
        type: "number",
        label: "Accent 1 balance",
        defaultValue: 0.56,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "balance2": {
        type: "number",
        label: "Accent 2 balance",
        defaultValue: 0.29,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "balance3": {
        type: "number",
        label: "Accent 3 balance",
        defaultValue: 0.15,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "seed": {
        type: "number",
        label: "Seed",
        defaultValue: 17,
        control: "input",
        min: 0,
        max: 9999,
        step: 1,
    },
    "edgeSoftness": {
        type: "number",
        label: "Edge softness",
        defaultValue: 0.18,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "surfaceGrain": {
        type: "number",
        label: "Surface grain",
        defaultValue: 0.055,
        control: "slider",
        min: 0,
        max: 0.18,
        step: 0.005,
    },
});

export const manifest = {
  "version": 2,
  "name": "Organic pottery speckles",
  "isAnimated": false,
  "usesMouse": false
}
