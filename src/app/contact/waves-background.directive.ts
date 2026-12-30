import {AfterViewInit, Directive, ElementRef, NgZone, OnDestroy} from '@angular/core';

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

const FRAGMENT = `
precision highp float;
uniform vec2 size; uniform float time; uniform vec2 mouse; uniform float focus;
const float N = 26.;
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * size) / size.y;
  float aspect = size.x / size.y;
  float x = uv.x / aspect * 2.;
  float near = exp(-dot(uv - mouse, uv - mouse) * 7.);
  float thin = max(.0012, 1. / size.y);
  vec3 light = vec3(0.);
  for (float i = 0.; i < N; i++) {
    float p = i / (N - 1.);
    float open = .07 + .3 * smoothstep(0., 1.2, abs(x + .15 * sin(time * .11)));
    float y = focus
      + .15 * sin(x * 1.7 + time * .22 + p * 1.1)
      + .06 * sin(x * 3.9 - time * .31 + p * 3.4)
      + (p - .5) * open * 2. * cos(x * .9 + time * .13 + p * .7);
    y += (mouse.y - y) * near * .28;
    float d = abs(uv.y - y);
    float line = .9 * thin / (d + thin) + .0044 / (d + .075);
    vec3 tint = mix(vec3(.12, .82, 1.), vec3(.16, .42, 1.), smoothstep(0., .5, p));
    tint = mix(tint, vec3(.5, .3, 1.), smoothstep(.5, 1., p));
    light += tint * line * .6;
  }
  light *= .62 + near * .5;
  vec3 color = vec3(.016, .027, .059) + light;
  color = 1. - exp(-color * 1.25);
  color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.23))) * 43758.5) - .5) / 160.;
  gl_FragColor = vec4(color, 1.);
}`;

const FOCUS = -0.18;

/** Animowane fale w tle sekcji kontaktu (WebGL). Bez WebGL płótno znika i zostaje gradient z CSS. */
@Directive({
  selector: 'canvas[appWavesBackground]',
  standalone: true
})
export class WavesBackgroundDirective implements AfterViewInit, OnDestroy {

  private cleanup: (() => void)[] = [];

  constructor(private el: ElementRef<HTMLCanvasElement>, private zone: NgZone) {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.start(this.el.nativeElement));
  }

  ngOnDestroy(): void {
    this.cleanup.forEach(clean => clean());
  }

  private start(canvas: HTMLCanvasElement): void {
    const gl = canvas.getContext('webgl', {antialias: false, powerPreference: 'low-power'});
    const program = gl && this.createProgram(gl);
    if (!gl || !program) {
      canvas.remove();
      return;
    }

    const [size, time, mouse, focus] = ['size', 'time', 'mouse', 'focus'].map(name => gl.getUniformLocation(program, name));
    gl.uniform1f(focus, FOCUS);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = [9, 9];
    let pointer = [9, 9];
    let visible = false;
    let frame = 0;
    let last = 0;
    let slowFrames = 0;
    let quality = Math.min(devicePixelRatio, 1.25);

    const resize = () => {
      canvas.width = Math.round(canvas.clientWidth * quality);
      canvas.height = Math.round(canvas.clientHeight * quality);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (now: number) => {
      const duration = now - last;
      last = now;

      slowFrames = duration > 22 && duration < 500 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 30 && quality > .7) {
        quality *= .75;
        slowFrames = 0;
        resize();
      }

      pointer = pointer.map((value, i) => value + (target[i] - value) * .06);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(time, now / 1000 + 20);
      gl.uniform2f(mouse, pointer[0], pointer[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = visible && !still ? requestAnimationFrame(draw) : 0;
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (!frame)
        draw(0);
    });
    resizeObserver.observe(canvas);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame)
        frame = requestAnimationFrame(draw);
    });
    visibilityObserver.observe(canvas);

    const section = canvas.parentElement!;
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      target[0] = (event.clientX - rect.left - rect.width / 2) / rect.height;
      target[1] = -(event.clientY - rect.top - rect.height / 2) / rect.height;
      if (pointer[0] > 5)
        pointer = [...target];
    };
    section.addEventListener('pointermove', onPointerMove);

    this.cleanup.push(
      () => { visible = false; cancelAnimationFrame(frame); },
      () => resizeObserver.disconnect(),
      () => visibilityObserver.disconnect(),
      () => section.removeEventListener('pointermove', onPointerMove)
    );
  }

  private createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
    const program = gl.createProgram()!;

    const shaders: [number, string][] = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]];
    for (const [type, source] of shaders) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindAttribLocation(program, 0, 'a');
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      return null;

    gl.useProgram(program);
    return program;
  }

}
