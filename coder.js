"use strict";

/* ---------- Personagem da capa, animado ----------
   A ilustração é uma imagem só. Um shader (WebGL) deforma de leve cada parte dela:
   cabeça, respiração, mão, dedos, pálpebras e olhar. O monitor ao fundo recebe código
   novo a cada tecla. Sem WebGL, ou com "reduzir movimento", fica a imagem parada.
   As coordenadas abaixo são pixels da ilustração (819 x 580). */
(() => {
  const root = document.documentElement;
  const stage = document.querySelector("#coder");
  const picture = stage.querySelector("img");
  const hit = document.querySelector("#coderButton");
  const bubble = document.querySelector("#coderBubble");
  const motionButton = document.querySelector("#motionButton");
  const W = 819, H = 580;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const VERTEX = "attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x * .5 + .5, .5 - a.y * .5) * vec2(819., 580.); gl_Position = vec4(a, 0., 1.); }";
  const FRAGMENT = `
precision highp float;
varying vec2 p;
uniform sampler2D art, code;
uniform float time, blink, breath, flash;
uniform vec3 head;     // giro, x, y
uniform vec2 hand, gaze;
uniform vec4 fingers;

float fall(float a, float b, float x) { return 1. - smoothstep(a, b, x); }
float hash(vec2 v) { return fract(sin(dot(v, vec2(12.99, 78.23))) * 43758.5); }

float finger(vec2 q, vec2 a, vec2 b) {
  vec2 d = b - a;
  float h = clamp(dot(q - a, d) / dot(d, d), 0., 1.);
  return smoothstep(0., 1., h) * fall(4.5, 12.5, distance(q, a + d * h));
}

// Pálpebra: pele da cor de cima do olho e a linha dos cílios descendo
vec3 lid(vec3 col, vec2 s, vec2 c, vec2 r, vec2 skinAt) {
  float x = (s.x - c.x) / r.x;
  if (abs(x) > 1.12 || blink < .02) return col;
  float top = c.y - r.y * (1. - x * x * .75);
  float bottom = c.y + r.y * (.92 - x * x * .8);
  float y = mix(top, bottom, blink);
  float side = fall(.94, 1.1, abs(x));
  vec3 skin = texture2D(art, skinAt / vec2(819., 580.)).rgb;
  float cover = smoothstep(top - 4., top - 2.5, s.y) * fall(y - .5, y + .5, s.y);
  float lash = fall(1.1, 2.1, abs(s.y - y));
  col = mix(col, skin * (.97 - .1 * blink), cover * side);
  return mix(col, vec3(.07, .045, .04), lash * side);
}

void main() {
  vec2 s = p;

  // Notebook em primeiro plano: nada atrás dele pode arrastar a tampa
  float edge = min(p.y - 322., p.x - (410. - (p.y - 325.) * .26));
  float free = fall(-24., -3., edge);

  // Respiração do tronco
  vec2 b = (p - vec2(285., 335.)) / vec2(125., 88.);
  s.y += breath * exp(-dot(b, b)) * free;

  // Cabeça gira em torno do pescoço
  float hw = fall(.96, 1.45, length((p - vec2(336., 150.)) / vec2(104., 130.))) * fall(232., 288., p.y);
  vec2 r = p - vec2(330., 262.);
  s += hw * (head.x * vec2(r.y, -r.x) - head.yz);

  // Mão e dedos no teclado
  float base = fall(-9., 2., p.y - (462. + (p.x - 248.) * .24));
  s -= hand * fall(.7, 1.3, length((p - vec2(298., 431.)) / vec2(72., 38.))) * free * base;
  float keep = fall(-10., -2., edge);
  s.y += keep * dot(fingers, vec4(
    finger(p, vec2(306., 440.), vec2(321., 460.)),
    finger(p, vec2(325., 430.), vec2(338., 460.)),
    finger(p, vec2(341., 424.), vec2(352., 457.)),
    finger(p, vec2(350., 419.), vec2(361., 449.))));

  // Olhar: só a íris se move, o contorno do olho fica
  vec2 e = s;
  e -= gaze * fall(.35, 1., length((s - vec2(320., 168.)) / vec2(19., 13.)));
  e -= gaze * vec2(.7, 1.) * fall(.35, 1., length((s - vec2(384., 171.)) / vec2(17., 12.5)));
  vec3 col = texture2D(art, e / vec2(819., 580.)).rgb;
  col = lid(col, s, vec2(320.5, 167.5), vec2(19.5, 12.5), vec2(312., 148.));
  col = lid(col, s, vec2(387., 172.), vec2(16.5, 12.), vec2(386., 153.));

  // Código sendo escrito no monitor
  vec2 m = vec2((p.x - 507.) / 132., (p.y + (p.x - 507.) * .028 - 238.) / 82.);
  float inside = smoothstep(0., .015, m.x) * fall(.985, 1., m.x) * smoothstep(0., .02, m.y) * fall(317., 319., p.y);
  if (inside > 0.) col = mix(col, texture2D(code, m).rgb, inside);

  // Luzes: logo do notebook, neon da estante, reflexo da tela no rosto, janelas da cidade
  vec2 g = p - vec2(510., 408.);
  col += vec3(.05, .19, .5) * exp(-dot(g, g) / 1100.) * (.28 + .2 * sin(time * 1.7) + flash * .35);
  float neon = fall(.75, 1.4, length((p - vec2(171., 91.)) / vec2(38., 28.)));
  float buzz = .5 + .5 * sin(time * 2.1);
  buzz *= step(.06, hash(vec2(floor(time * 11.), 3.)) + step(.35, fract(time * .09)));
  col *= 1. + neon * (buzz * .55 - .2);
  vec2 f = (p - vec2(388., 270.)) / vec2(60., 120.);
  col += col * vec3(.02, .09, .24) * exp(-dot(f, f)) * (.45 + .55 * flash) * free;
  bool city = p.y < 206. ? p.y > 105. && p.x > 562. && p.x < 608. : p.y < 292. && p.x > 657. && p.x < 735.;
  if (city) {
    float blue = smoothstep(.1, .28, col.b - col.r);
    col *= 1. + blue * .55 * sin(time * .8 + hash(floor(p / vec2(9., 8.))) * 40.);
  }

  // Vapor do café
  if (p.y > 318. && p.y < 408. && p.x > 78. && p.x < 160.) {
    float up = (408. - p.y) / 90.;
    float steam = 0.;
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float cx = 107. + k * 19. + sin(up * 6. - time * (1.1 + k * .3) + k * 2.) * (2. + up * 8.);
      steam += exp(-pow((p.x - cx) / (2.2 + up * 5.), 2.)) * (.6 + .4 * sin(up * 9. - time * 1.6 + k * 3.));
    }
    col += vec3(.5, .62, .85) * steam * .17 * smoothstep(0., .12, up) * fall(.45, 1., up);
  }
  gl_FragColor = vec4(col, 1.);
}`;

  /* ---------- Código no monitor ---------- */
  const screen = document.createElement("canvas");
  screen.width = 528; screen.height = 328;
  const pen = screen.getContext("2d");
  const colors = ["#2f7fe0", "#2b9bc4", "#2fa596", "#6f93d6", "#c08a5a"];
  const ROWS = 10, UNIT = 4, ROW = 8 * UNIT;
  let lines = [], indent = 0, dirty = true;
  const pick = (min, max) => min + Math.random() * (max - min);
  function newLine() {
    indent = Math.max(0, Math.min(3, indent + Math.floor(pick(-1.4, 2))));
    lines.push({ x: 3 + indent * 7, limit: pick(28, 92), used: 0, words: [] });
    if (lines.length > ROWS) lines.shift();
  }
  function type() {
    let line = lines.at(-1);
    if (line.used >= line.limit) { newLine(); dirty = true; return true; }
    let word = line.words.at(-1);
    if (!word || word.w >= word.max) {
      if (word) line.used += 3;
      word = { w: 0, max: pick(6, 26), at: line.used, color: colors[Math.floor(pick(0, colors.length))] };
      line.words.push(word);
    }
    word.w += 3.2; line.used += 3.2;
    dirty = true;
    return false;
  }
  function paint(caret) {
    pen.fillStyle = "#091425";
    pen.fillRect(0, 0, screen.width, screen.height);
    lines.forEach((line, i) => {
      const y = i * ROW + 12;
      line.words.forEach((word) => {
        pen.fillStyle = word.color;
        pen.globalAlpha = i === lines.length - 1 ? 1 : .74;
        pen.fillRect((line.x + word.at) * UNIT, y, word.w * UNIT, 9);
      });
      pen.globalAlpha = 1;
      if (caret && i === lines.length - 1) {
        pen.fillStyle = "#dbe8ff";
        pen.fillRect((line.x + line.used + 1.5) * UNIT, y - 5, 5, 19);
      }
    });
  }
  for (let i = 0; i < 6; i++) { newLine(); while (lines.at(-1).used < lines.at(-1).limit) type(); }
  newLine();

  /* ---------- WebGL ---------- */
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let gl, at, codeTexture;
  function setup(source) {
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    at = {};
    for (const name of ["art", "code", "time", "blink", "breath", "flash", "head", "hand", "gaze", "fingers"]) at[name] = gl.getUniformLocation(program, name);
    const texture = (unit, pixels) => {
      const result = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, result);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pixels);
      return result;
    };
    texture(0, source);
    codeTexture = texture(1, screen);
    gl.uniform1i(at.art, 0);
    gl.uniform1i(at.code, 1);
    return true;
  }

  // Encaixe igual ao object-fit: cover da imagem, para posicionar balão e área de clique
  function place() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    const scale = Math.max(w / W, h / H);
    stage.style.setProperty("--s", scale);
    stage.style.setProperty("--x", `${(w - W * scale) * .45}px`);
    stage.style.setProperty("--y", `${(h - H * scale) * .5}px`);
    if (!gl) return;
    const quality = Math.max(1, Math.min(2, scale * devicePixelRatio));
    canvas.width = Math.round(W * quality);
    canvas.height = Math.round(H * quality);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  /* ---------- Atuação ---------- */
  const tap = [-9, -9, -9, -9];            // quando cada dedo bateu na tecla
  const now = { turn: 0, x: 0, y: 0, gx: 0, gy: 0, hx: 0, hy: 0, flash: 0 };
  const act = { typing: true, until: 4, key: 0, blink: 1.8, blinkFrom: -9, look: 0, last: -1, handX: 0, enter: -9, nod: -9, rush: -9 };
  const pointer = { x: 0, y: 0, when: -99 };
  let clock = 0;

  function strike() {
    let i;
    do i = Math.floor(Math.random() * 4); while (i === act.last);
    act.last = i;
    tap[i] = clock;
    now.flash = 1;
    if (type()) act.enter = clock;
    if (Math.random() < .3) act.handX = pick(-2.6, 2.2);
  }
  function step(dt) {
    clock += dt;
    const rushing = clock - act.rush < 2.6;
    if (clock > act.until && !rushing) {
      act.typing = !act.typing;
      act.until = clock + (act.typing ? pick(4, 8) : pick(1.1, 2.4));
      act.look = act.typing ? 0 : (Math.random() < .6 ? 1 : 2);
      if (!act.typing && Math.random() < .7) act.blink = clock + .1;
    }
    if ((act.typing || rushing) && clock > act.key) {
      strike();
      act.key = clock + (rushing ? pick(.05, .09) : Math.random() < .08 ? pick(.3, .55) : pick(.09, .19));
    }
    if (clock > act.blink) { act.blinkFrom = clock; act.blink = clock + (Math.random() < .15 ? .32 : pick(2.2, 5)); }

    // Para onde ele olha: o cursor, quem visita, o monitor ou a tela do notebook
    let gx = 2.4, gy = 2.6, turn = .016, tilt = 1.2;
    if (clock - pointer.when < 2.2) {
      gx = pointer.x * 3.6; gy = pointer.y * 2.8; turn = pointer.x * .02; tilt = pointer.y * 1.6;
    } else if (!act.typing && !rushing) {
      [gx, gy, turn, tilt] = act.look === 1 ? [0, 0, -.012, -.8] : [3.6, .4, .024, -.4];
    }
    const ease = (key, to, speed) => { now[key] += (to - now[key]) * (1 - Math.exp(-dt * speed)); };
    ease("gx", gx, 16); ease("gy", gy, 16);
    ease("turn", turn + Math.sin(clock * .9) * .006, 4);
    ease("x", turn * 40, 4);
    const nod = clock - act.nod < .7 ? Math.sin((clock - act.nod) / .7 * Math.PI * 2) * 2.6 : 0;
    ease("y", tilt + Math.sin(clock * 1.35) * .7 + now.flash * .35 + nod, 12);
    const enter = Math.max(0, 1 - (clock - act.enter) / .22);
    ease("hx", act.handX + enter * 4, 14);
    ease("hy", act.typing || rushing ? Math.sin(clock * 7) * .5 - now.flash * 1.6 - enter * 2 : .4, 18);
    now.flash *= Math.exp(-dt * 9);
  }
  function draw() {
    if (dirty || Math.floor(clock * 2) !== act.caret) {
      act.caret = Math.floor(clock * 2);
      paint(act.typing || act.caret % 2 === 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, codeTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, screen);
      dirty = false;
    }
    const lift = tap.map((when) => {
      const k = (clock - when) / .17;
      return k > 0 && k < 1 ? Math.sin(k * Math.PI) * 4.6 : 0;
    });
    const k = (clock - act.blinkFrom) / .2;
    gl.uniform1f(at.time, clock);
    gl.uniform1f(at.blink, k > 0 && k < 1 ? Math.min(1, Math.sin(k * Math.PI) * 1.25) : 0);
    gl.uniform1f(at.breath, 1.4 + Math.sin(clock * 1.35) * 1.4);
    gl.uniform1f(at.flash, now.flash);
    gl.uniform3f(at.head, now.turn, now.x, now.y);
    gl.uniform2f(at.hand, now.hx, now.hy);
    gl.uniform2f(at.gaze, now.gx, now.gy);
    gl.uniform4f(at.fingers, ...lift);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- Liga e desliga: fora da tela, aba escondida ou pausado não gasta nada ---------- */
  let ready = false, seen = true, frame = 0, before = 0;
  let paused = false;
  try { paused = localStorage.getItem("motion") === "off"; } catch { /* navegação privada */ }
  function loop(stamp) {
    step(Math.min(.05, (stamp - before) / 1000 || .016));
    before = stamp;
    draw();
    frame = requestAnimationFrame(loop);
  }
  function update() {
    root.dataset.motion = paused || calm.matches ? "off" : "on";
    motionButton.hidden = calm.matches;
    motionButton.setAttribute("aria-pressed", String(paused));
    motionButton.setAttribute("aria-label", paused ? motionButton.dataset.play : motionButton.dataset.pause);
    const run = ready && seen && !document.hidden && root.dataset.motion === "on" && !document.querySelector("dialog[open]");
    if (run && !frame) { before = performance.now(); frame = requestAnimationFrame(loop); }
    if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  motionButton.addEventListener("click", () => {
    paused = !paused;
    try { localStorage.setItem("motion", paused ? "off" : "on"); } catch { /* navegação privada */ }
    update();
  });
  calm.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; update(); }).observe(stage);
  new MutationObserver(update).observe(document.querySelector("dialog"), { attributeFilter: ["open"] });
  new ResizeObserver(() => { place(); if (ready && !frame) draw(); }).observe(stage);

  /* ---------- Conversa: passar o mouse e clicar ---------- */
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !seen) return;
    const box = stage.getBoundingClientRect();
    const scale = +stage.style.getPropertyValue("--s") || 1;
    const x = event.clientX - box.left - parseFloat(stage.style.getPropertyValue("--x")) - 350 * scale;
    const y = event.clientY - box.top - parseFloat(stage.style.getPropertyValue("--y")) - 170 * scale;
    const far = Math.max(260, Math.hypot(x, y));
    pointer.x = x / far; pointer.y = y / far; pointer.when = clock;
  }, { passive: true });

  const phrases = JSON.parse(bubble.dataset.lines);
  let phrase = 0, hide;
  function say(text) {
    bubble.textContent = text;
    bubble.classList.remove("on");
    void bubble.offsetWidth;               // reinicia a entrada do balão
    bubble.classList.add("on");
    clearTimeout(hide);
    hide = setTimeout(() => bubble.classList.remove("on"), 6000);
  }
  hit.addEventListener("click", () => {
    bubble.setAttribute("aria-live", "polite");
    phrase = phrase % (phrases.length - 1) + 1;
    act.nod = act.rush = clock;
    act.blink = clock + .25;
    say(phrases[phrase]);
  });

  async function start() {
    place();
    update();
    try {
      let source = picture;
      if (location.protocol === "file:") {
        // Aberto direto do computador, o navegador bloqueia a imagem no WebGL: usa a cópia embutida
        await new Promise((done, fail) => {
          const script = document.createElement("script");
          script.src = "assets/hero-local.js";
          script.onload = done; script.onerror = fail;
          document.head.append(script);
        });
        source = new Image();
        source.src = window.HERO_ART;
      }
      await source.decode();
      if (!setup(source)) return;
    } catch { return; }
    ready = true;
    place();
    draw();
    picture.after(canvas);
    stage.classList.add("live");
    canvas.addEventListener("webglcontextlost", () => { ready = false; stage.classList.remove("live"); update(); });
    update();
    if (root.dataset.motion === "on") setTimeout(() => { if (seen && !phrase) say(phrases[0]); }, 1600);
  }
  start();
})();
