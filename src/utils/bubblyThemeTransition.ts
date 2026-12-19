import { flushSync } from 'react-dom';
import type { ThemeMode } from '../types/store';

export interface BubblyThemeOptions {
  originX: number;
  originY: number;
  nextTheme: ThemeMode;
  applyDomTheme: () => void;
  durationMs?: number;
}

const DEFAULT_DURATION_MS = 1800;

// Exact cubic-bezier(0.22, 1, 0.36, 1) solver so canvas wave stays pixel-synced
// with native View Transition clip-path easing across the full 1800ms sweep.
function createCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const sampleDerivX = (t: number) =>
    (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) break;
      const dx = sampleDerivX(t);
      if (Math.abs(dx) < 1e-6) break;
      t = Math.max(0, Math.min(1, t - err / dx));
    }
    return sampleY(t);
  };
}

const easeSilky = createCubicBezier(0.22, 1, 0.36, 1);

interface LiquidBubble {
  angle: number;
  radiusOffset: number;
  baseSize: number;
  spawnAt: number; // normalized raw time [0..0.65]
  lifeSpan: number; // normalized raw time
  wobbleSpeed: number;
  wobbleAmp: number;
  wobblePhase: number;
  driftRate: number;
  limeStrong: boolean;
}

function createBubbles(count: number): LiquidBubble[] {
  const bubbles: LiquidBubble[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    // Spread organically around full 360deg with slight jitter
    const angle = t * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    bubbles.push({
      angle,
      // Ride along and trail slightly behind the advancing frontier
      radiusOffset: -Math.random() * 58 + 8,
      baseSize: 4 + Math.random() * 18, // 4px to 22px
      spawnAt: Math.random() * 0.42,
      lifeSpan: 0.45 + Math.random() * 0.38,
      wobbleSpeed: 2.2 + Math.random() * 3.2,
      wobbleAmp: 4 + Math.random() * 10,
      wobblePhase: Math.random() * Math.PI * 2,
      driftRate: -0.025 + Math.random() * 0.05,
      limeStrong: Math.random() > 0.3,
    });
  }
  return bubbles;
}

function startBubblyOverlay(
  originX: number,
  originY: number,
  maxRadius: number,
  nextTheme: ThemeMode,
  durationMs: number,
  showFallbackFill: boolean
): () => void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * dpr));
  canvas.height = Math.max(1, Math.round(vh * dpr));
  canvas.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;pointer-events:none;display:block;';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  ctx.scale(dpr, dpr);

  const bubbles = createBubbles(34);
  const startTime = performance.now();
  const seed = Math.random() * Math.PI * 2;
  const isDarkTarget = nextTheme === 'dark';

  // High-contrast rings aligned to QubitLab 60% Black / 30% White / 10% Lime
  const limeRgb = '163, 230, 53';
  const contrastRgb = isDarkTarget ? '255, 255, 255' : '9, 9, 11';
  const bubbleFillRgb = isDarkTarget ? '17, 17, 20' : '255, 255, 255';

  let rafId = 0;
  let stopped = false;

  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    canvas.remove();
  };

  const drawFrame = (now: number) => {
    if (stopped) return;
    const elapsed = now - startTime;
    const rawT = Math.min(1, elapsed / durationMs);
    const easedT = easeSilky(rawT);
    const currentRadius = easedT * maxRadius;

    ctx.clearRect(0, 0, vw, vh);

    // Master fade-in at frame 0 and gentle dissolve at the tail end
    const edgeAlpha =
      Math.min(1, rawT / 0.06) * (rawT > 0.86 ? (1 - rawT) / 0.14 : 1);

    // Optional lightweight radial sweep ring for non-ViewTransition browsers
    if (showFallbackFill && rawT < 0.92) {
      const ringAlpha = (1 - rawT) * 0.22;
      const grad = ctx.createRadialGradient(
        originX,
        originY,
        Math.max(0, currentRadius - 90),
        originX,
        originY,
        currentRadius + 18
      );
      grad.addColorStop(0, `rgba(${limeRgb}, 0)`);
      grad.addColorStop(0.75, `rgba(${limeRgb}, ${ringAlpha})`);
      grad.addColorStop(1, `rgba(${limeRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(originX, originY, currentRadius + 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. Organic wavy liquid frontier ring (lightweight sine-wave wobble)
    if (currentRadius > 2 && edgeAlpha > 0.01) {
      const segments = vw < 640 ? 64 : 96;
      const waveFade = Math.min(1, currentRadius / 80);

      // Soft outer lime aura
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const wobble =
          (Math.sin(theta * 6 + rawT * 5.2 + seed) * 5.5 +
            Math.cos(theta * 11 - rawT * 7.4 + seed * 1.4) * 2.8) *
          waveFade;
        const r = Math.max(0, currentRadius + wobble);
        const px = originX + Math.cos(theta) * r;
        const py = originY + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      // Subtle translucent lime glow band
      ctx.strokeStyle = `rgba(${limeRgb}, ${(0.24 * edgeAlpha).toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.stroke();

      // Crisp inner liquid meniscus highlight
      ctx.strokeStyle = `rgba(${limeRgb}, ${(0.68 * edgeAlpha).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Whisper-fine high-contrast rim for crispness in both White & Dark modes
      ctx.strokeStyle = `rgba(${contrastRgb}, ${(0.22 * edgeAlpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Floating glossy liquid bubbles riding along & trailing the wave
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const localT = (rawT - b.spawnAt) / b.lifeSpan;
      if (localT <= 0 || localT >= 1) continue;

      // Smooth grow -> float -> clean pop/fade curve
      const popIn = Math.min(1, localT / 0.18);
      const popOut = localT > 0.72 ? (1 - localT) / 0.28 : 1;
      const alpha = popIn * popOut * edgeAlpha;
      if (alpha <= 0.01) continue;

      const scale = 0.6 + 0.55 * popIn + 0.18 * localT;
      const rSize = b.baseSize * 0.5 * scale;
      const theta = b.angle + b.driftRate * localT * 6;
      const radialWobble = Math.sin(localT * b.wobbleSpeed * Math.PI + b.wobblePhase) * b.wobbleAmp;
      const tangentWobble = Math.cos(localT * (b.wobbleSpeed * 0.85) * Math.PI + b.wobblePhase) * (b.wobbleAmp * 0.65);

      const dist = Math.max(0, currentRadius + b.radiusOffset + radialWobble - localT * 18);
      const bx =
        originX + Math.cos(theta) * dist - Math.sin(theta) * tangentWobble;
      const by =
        originY + Math.sin(theta) * dist + Math.cos(theta) * tangentWobble;

      // Skip off-screen bubbles to keep mobile GPU ultra-light
      if (bx < -36 || bx > vw + 36 || by < -36 || by > vh + 36) continue;

      // Translucent glossy body
      const bodyGrad = ctx.createRadialGradient(
        bx - rSize * 0.32,
        by - rSize * 0.32,
        rSize * 0.08,
        bx,
        by,
        rSize
      );
      bodyGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.28 * alpha).toFixed(3)})`);
      bodyGrad.addColorStop(
        0.55,
        `rgba(${bubbleFillRgb}, ${(0.12 * alpha).toFixed(3)})`
      );
      bodyGrad.addColorStop(
        1,
        `rgba(${limeRgb}, ${((b.limeStrong ? 0.32 : 0.18) * alpha).toFixed(3)})`
      );

      ctx.beginPath();
      ctx.arc(bx, by, rSize, 0, Math.PI * 2);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Crisp Lime rim highlight
      ctx.lineWidth = rSize > 6 ? 1.5 : 1.1;
      ctx.strokeStyle = `rgba(${limeRgb}, ${((b.limeStrong ? 0.82 : 0.56) * alpha).toFixed(3)})`;
      ctx.stroke();

      // Subtle dark/light outer contrast ring
      ctx.beginPath();
      ctx.arc(bx, by, rSize + 0.8, 0, Math.PI * 2);
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = `rgba(${contrastRgb}, ${(0.2 * alpha).toFixed(3)})`;
      ctx.stroke();

      // Soft white specular shine dot
      const dotR = Math.max(1, rSize * 0.24);
      ctx.beginPath();
      ctx.arc(bx - rSize * 0.34, by - rSize * 0.34, dotR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.85 * alpha).toFixed(3)})`;
      ctx.fill();
    }

    if (rawT < 1) {
      rafId = requestAnimationFrame(drawFrame);
    } else {
      cleanup();
    }
  };

  rafId = requestAnimationFrame(drawFrame);
  return cleanup;
}

let activeCleanup: (() => void) | null = null;

export async function runBubblyThemeTransition({
  originX,
  originY,
  nextTheme,
  applyDomTheme,
  durationMs = DEFAULT_DURATION_MS,
}: BubblyThemeOptions): Promise<void> {
  if (typeof window === 'undefined') {
    applyDomTheme();
    return;
  }

  // Respect reduced motion preference
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    applyDomTheme();
    return;
  }

  // Clear any prior overlay immediately
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxRadius = Math.hypot(
    Math.max(originX, vw - originX),
    Math.max(originY, vh - originY)
  );

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  // Primary path: native GPU View Transitions API (<16ms start, zero freeze)
  if (typeof doc.startViewTransition === 'function') {
    let stopOverlay = () => {};
    let safetyTimer = 0;

    try {
      const transition = doc.startViewTransition(() => {
        document.documentElement.classList.add('ql-theme-snap');
        flushSync(() => {
          applyDomTheme();
        });
      });

      // Wait for GPU snapshots to be ready (<16ms), then launch wave + bubbles in sync
      transition.ready
        .then(() => {
          stopOverlay = startBubblyOverlay(
            originX,
            originY,
            maxRadius,
            nextTheme,
            durationMs,
            false
          );
          activeCleanup = stopOverlay;

          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${originX}px ${originY}px)`,
                `circle(${maxRadius}px at ${originX}px ${originY}px)`,
              ],
            },
            {
              duration: durationMs,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // If view transition fails mid-way, theme is already applied
        });

      await Promise.race([
        transition.finished.catch(() => {}),
        new Promise<void>((resolve) => {
          safetyTimer = window.setTimeout(resolve, durationMs + 120);
        }),
      ]);
    } catch {
      applyDomTheme();
    } finally {
      if (safetyTimer) window.clearTimeout(safetyTimer);
      stopOverlay();
      if (activeCleanup === stopOverlay) activeCleanup = null;
      document.documentElement.classList.remove('ql-theme-snap');
    }
    return;
  }

  // Fallback path for browsers without View Transitions API (still 0ms start delay)
  document.documentElement.classList.add('ql-theme-snap');
  applyDomTheme();
  const stopOverlay = startBubblyOverlay(
    originX,
    originY,
    maxRadius,
    nextTheme,
    durationMs,
    true
  );
  activeCleanup = stopOverlay;

  await new Promise<void>((resolve) => {
    window.setTimeout(() => {
      stopOverlay();
      if (activeCleanup === stopOverlay) activeCleanup = null;
      document.documentElement.classList.remove('ql-theme-snap');
      resolve();
    }, durationMs + 20);
  });
}
