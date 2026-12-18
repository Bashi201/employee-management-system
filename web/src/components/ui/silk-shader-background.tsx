import { useEffect, useRef } from 'react';

// Frame shown to visitors who prefer reduced motion
const STILL_FRAME_TIME = 12;

const vertexSource = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;
  uniform float uTime;
  uniform vec2 uResolution;

  const vec3 WHITE = vec3(1.0);
  const vec3 MIST = vec3(0.886, 0.933, 0.984);
  const vec3 SKY = vec3(0.655, 0.780, 0.945);
  const vec3 STEEL = vec3(0.510, 0.640, 0.830);

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
    float t = uTime * 0.12;

    // Bend the coordinates a few times so straight bands become silk folds
    vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.2;
    for (float i = 1.0; i < 4.0; i++) {
      q.x += 0.55 / i * sin(i * 1.7 * q.y + t * 1.3 + i);
      q.y += 0.45 / i * cos(i * 1.5 * q.x - t + i * 2.0);
    }

    float wash = 0.5 + 0.5 * sin(q.x * 1.4 + q.y * 0.8);
    float fold = pow(0.5 + 0.5 * sin(q.y * 3.2 + q.x * 1.2 + t), 3.0);
    float sheen = pow(0.5 + 0.5 * sin(q.y * 3.2 + q.x * 1.2 + t + 1.5), 10.0);

    vec3 color = mix(MIST, SKY, wash * 0.8);
    color = mix(color, STEEL, fold * 0.7);
    color = mix(color, WHITE, sheen * 0.75);

    // Fine noise hides banding in the pale gradients
    color += (hash(gl_FragCoord.xy) - 0.5) / 128.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function createProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/**
 * Decorative pale blue silk that fills its nearest positioned parent.
 * Shows a static gradient when WebGL is unavailable.
 */
export default function SilkShaderBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Created here, not in JSX: a canvas cannot be reused once its context is released
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 size-full';
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    const program = gl && createProgram(gl);
    if (!gl || !program) return;
    container.appendChild(canvas);

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    // One oversized triangle covers the whole canvas
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uResolution = gl.getUniformLocation(program, 'uResolution');

    let time = STILL_FRAME_TIME;
    const render = () => {
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resizeObserver = new ResizeObserver(() => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      render();
    });
    resizeObserver.observe(container);

    let frameId = 0;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = performance.now();
      const animate = (now: number) => {
        time = STILL_FRAME_TIME + (now - start) / 1000;
        render();
        frameId = requestAnimationFrame(animate);
      };
      frameId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-linear-to-br from-[#e2eefb] via-white to-[#c9dcf5]"
    />
  );
}
