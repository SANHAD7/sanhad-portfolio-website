// ─────────────────────────────────────────────
//  CONFIGURATION
// ─────────────────────────────────────────────
const TOTAL_FRAMES   = 240;
const FRAME_DIR      = '/ezgif-5d04a3c3ed88af61-jpg';
const LERP_EASE      = 0.07;   // lower = smoother, slightly slower
const HERO_FADE_START = 0.08;  // scroll progress (0-1 of heroShell) where fade begins
const HERO_FADE_END   = 0.28;  // scroll progress where hero content is fully invisible

// ─────────────────────────────────────────────
//  DOM REFS
// ─────────────────────────────────────────────
const canvas          = document.getElementById('animation-canvas');
const ctx             = canvas.getContext('2d');
const preloader       = document.getElementById('preloader');
const preloaderBar    = document.getElementById('preloader-bar');
const preloaderPct    = document.getElementById('preloader-percent');
const topnav          = document.getElementById('topnav');
const heroShell       = document.getElementById('hero-shell');
const heroContent     = document.getElementById('hero-content');
const cursorDot       = document.getElementById('cursor-dot');
const cursorRing      = document.getElementById('cursor-ring');

// ─────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────
const images          = new Array(TOTAL_FRAMES);
let loadedCount       = 0;
let currentFrame      = 0;
let targetFrame       = 0;
let canvasW           = 0;
let canvasH           = 0;
let rafId             = null;
let animRunning       = false;

// ─────────────────────────────────────────────
//  CANVAS — resize & draw
// ─────────────────────────────────────────────
function resizeCanvas() {
  canvasW = window.innerWidth;
  canvasH = window.innerHeight;

  const dpr = window.devicePixelRatio || 1;
  canvas.width  = canvasW * dpr;
  canvas.height = canvasH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // clean scale, avoids accumulating ctx.scale()

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  drawFrame(Math.round(currentFrame));
}

function drawFrame(idx) {
  const img = images[idx];
  if (!img || !img.complete || !img.naturalWidth) return;

  const iW = img.naturalWidth;
  const iH = img.naturalHeight;

  // Use COVER instead of CONTAIN
  const scale = Math.max(
    canvasW / iW,
    canvasH / iH
  );

  const dW = iW * scale;
  const dH = iH * scale;

  const dX = (canvasW - dW) / 2;
  const dY = (canvasH - dH) / 2;

  ctx.clearRect(0, 0, canvasW, canvasH);

  ctx.drawImage(
    img,
    Math.round(dX),
    Math.round(dY),
    Math.round(dW),
    Math.round(dH)
  );
}

// ─────────────────────────────────────────────
//  PRELOAD ALL FRAMES
// ─────────────────────────────────────────────
function preloadImages() {
  return new Promise(resolve => {
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img  = new Image();
      const num  = String(i + 1).padStart(3, '0');
      img.src    = `${FRAME_DIR}/ezgif-frame-${num}.jpg`;
      img.decode().catch(() => {}).finally(onLoaded);
      images[i]  = img;
    }

    function onLoaded() {
      loadedCount++;
      const pct = Math.floor((loadedCount / TOTAL_FRAMES) * 100);
      preloaderBar.style.width = `${pct}%`;
      preloaderPct.textContent = `${pct}%`;
      if (loadedCount === TOTAL_FRAMES) {
        setTimeout(() => { hidePreloader(); resolve(); }, 500);
      }
    }
  });
}

function hidePreloader() {
  preloader.classList.add('hidden');
  setTimeout(() => {
    topnav.classList.add('show');
    // Reveal hero card immediately
    if (heroContent) heroContent.style.opacity = '1';
  }, 350);
}

// ─────────────────────────────────────────────
//  SCROLL → FRAME MAPPING
// ─────────────────────────────────────────────
function onScroll() {
  const shellTop    = heroShell.getBoundingClientRect().top + window.scrollY;
  const shellH      = heroShell.offsetHeight;
  const scrolled    = window.scrollY - shellTop;
  const progress    = Math.max(0, Math.min(1, scrolled / shellH)); // 0 → 1 over heroShell

  // Frame target — full 240 frames across entire heroShell scroll
  targetFrame = progress * (TOTAL_FRAMES - 1);

  // Hero text fade — map progress through the fade window to opacity
  if (heroContent) {
    const fadeProgress = (progress - HERO_FADE_START) / (HERO_FADE_END - HERO_FADE_START);
    const opacity      = Math.max(0, Math.min(1, 1 - fadeProgress));
    const translateY   = Math.max(0, fadeProgress) * -40; // subtle upward drift

    heroContent.style.opacity   = opacity;
    heroContent.style.transform = `translateY(${translateY}px)`;
  }

  // Show / hide floating nav based on scroll position
  if (window.scrollY > 80) {
    topnav.classList.add('show');
  }
}

// ─────────────────────────────────────────────
//  MAIN ANIMATION LOOP (RAF)
// ─────────────────────────────────────────────
function animLoop() {
  currentFrame += (targetFrame - currentFrame) * LERP_EASE;

  const idx = Math.round(Math.max(0, Math.min(TOTAL_FRAMES - 1, currentFrame)));
  drawFrame(idx);

  rafId = requestAnimationFrame(animLoop);
}

// ─────────────────────────────────────────────
//  CUSTOM CURSOR
// ─────────────────────────────────────────────
let mX = 0, mY = 0, rX = 0, rY = 0;

window.addEventListener('mousemove', e => {
  mX = e.clientX;
  mY = e.clientY;
  if (cursorDot)  { cursorDot.style.left  = `${mX}px`; cursorDot.style.top  = `${mY}px`; }
});

function cursorLoop() {
  rX += (mX - rX) * 0.11;
  rY += (mY - rY) * 0.11;
  if (cursorRing) { cursorRing.style.left = `${rX}px`; cursorRing.style.top = `${rY}px`; }
  requestAnimationFrame(cursorLoop);
}

function setupCursorHovers() {
  document.querySelectorAll('a, button, input, textarea').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('hov'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('hov'));
  });
}

// ─────────────────────────────────────────────
//  SCROLL REVEAL (portfolio cards)
// ─────────────────────────────────────────────
function setupScrollReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);  // animate only once
      }
    });
  }, { rootMargin: '-8% 0px -8% 0px', threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

// ─────────────────────────────────────────────
//  SMOOTH ANCHOR SCROLLING
// ─────────────────────────────────────────────
function setupSmoothLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

// ─────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────
async function init() {
  // Size canvas immediately to avoid flash
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', onScroll, { passive: true });

  // Start cursor physics immediately
  cursorLoop();
  setupCursorHovers();

  // Preload all frames, then start draw loop
  await preloadImages();

  // Begin the RAF draw loop
  animLoop();

  // Set up scroll reveal for portfolio sections
  setupScrollReveal();

  // Smooth anchor links
  setupSmoothLinks();
}

init();
