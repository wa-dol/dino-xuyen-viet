// The supplied Dino Pencil Run asset plays only before the first game input.
// Rive canvas-advanced is pinned to 2.55.1 and served from this Site.
const root = document.querySelector('#d31');
const stage = document.querySelector('#idle-dino-stage');
const canvas = document.querySelector('#idle-dino');
const poster = document.querySelector('#idle-dino-poster');
const assetURL = new URL('./assets/dino-pencil-run-transparent.riv', import.meta.url);
const wasmURL = new URL('./assets/rive/rive.wasm', import.meta.url);
const fallbackURL = new URL('./assets/dino-pencil-run-fallback.webp', import.meta.url);
let active = null;
let useFallback = false;

function shouldPlay() {
  return !root.classList.contains('playing') && !document.hidden;
}

function release(session) {
  if (!session) return;
  session.cancelled = true;
  session.abort.abort();
  if (session.frame) session.runtime?.cancelAnimationFrame(session.frame);
  session.frame = 0;
  session.resize?.disconnect();
  for (const key of ['animation', 'artboard', 'file', 'renderer']) {
    session[key]?.delete();
    session[key] = null;
  }
  session.runtime = null;
  if (active === session) {
    active = null;
    stage.classList.remove('rive-ready');
    canvas.width = canvas.height = 1;
  }
}

function showFallback() {
  stage.classList.add('animated-fallback');
  poster.src = fallbackURL.href;
}

async function play() {
  if (active || !shouldPlay()) return;
  if (useFallback) {
    showFallback();
    return;
  }
  const session = {abort: new AbortController(), cancelled: false, frame: 0};
  active = session;
  const stillReady = () => active === session && !session.cancelled && shouldPlay();
  try {
    const [{default: createRive}, bytes] = await Promise.all([
      import('./assets/rive/canvas_advanced.mjs'),
      fetch(assetURL, {signal: session.abort.signal}).then(response => {
        if (!response.ok) throw new Error('Dino Pencil Run could not be loaded');
        return response.arrayBuffer();
      })
    ]);
    if (!stillReady()) return;
    session.runtime = await createRive({locateFile: () => wasmURL.href});
    if (!stillReady()) return;
    session.file = await session.runtime.load(new Uint8Array(bytes));
    if (!stillReady()) return;
    if (!session.file) throw new Error('Dino Pencil Run is not a valid Rive file');
    session.artboard = session.file.artboardByName('Dino Pencil Run');
    if (!session.artboard) throw new Error('Dino Pencil Run artboard is missing');
    const animation = session.artboard.animationByName('Run');
    if (!animation) throw new Error('Dino Pencil Run animation is missing');
    session.animation = new session.runtime.LinearAnimationInstance(animation, session.artboard);
    session.renderer = session.runtime.makeRenderer(canvas);
    const resize = () => {
      const pixels = Math.max(1, Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, 3)));
      if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    };
    resize();
    session.resize = new ResizeObserver(resize);
    session.resize.observe(stage);
    let previousTime = null;
    const draw = time => {
      if (!stillReady()) {
        release(session);
        return;
      }
      const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      session.animation.advance(delta);
      session.animation.apply(1);
      session.artboard.advance(delta);
      const renderer = session.renderer;
      renderer.clear();
      renderer.save();
      renderer.align(session.runtime.Fit.contain, session.runtime.Alignment.center,
        {minX: 0, minY: 0, maxX: canvas.width, maxY: canvas.height}, session.artboard.bounds);
      session.artboard.draw(renderer);
      renderer.restore();
      stage.classList.add('rive-ready');
      session.frame = session.runtime.requestAnimationFrame(draw);
    };
    session.frame = session.runtime.requestAnimationFrame(draw);
  } catch (error) {
    if (!session.cancelled && shouldPlay()) {
      useFallback = true;
      showFallback();
      console.warn('Dino Pencil Run: using the supplied animated preview.', error);
    }
    release(session);
  } finally {
    if (!stillReady()) release(session);
  }
}

function sync() {
  if (shouldPlay()) {
    void play();
  } else {
    release(active);
    // Stop decoding the animated fallback while the original game is running.
    if (stage.classList.contains('animated-fallback')) {
      poster.src = 'runner-pencil.png';
      stage.classList.remove('animated-fallback');
    }
  }
}

new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ['class']});
document.addEventListener('visibilitychange', sync);
window.addEventListener('pagehide', () => release(active));
window.addEventListener('pageshow', sync);
sync();
