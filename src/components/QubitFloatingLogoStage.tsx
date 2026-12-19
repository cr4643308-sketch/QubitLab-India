import React, { useEffect, useRef } from 'react';
import type { ThemeMode } from '../types/store';

interface QubitFloatingLogoStageProps {
  theme: ThemeMode;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  front: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  twinklePhase: number;
  colorIdx: number;
}

const MICRO_BUBBLES = [
  { x: '13%', y: '24%', size: 12, delay: '0s', dur: '4.6s' },
  { x: '84%', y: '21%', size: 9, delay: '0.8s', dur: '3.9s' },
  { x: '10%', y: '68%', size: 8, delay: '1.5s', dur: '4.2s' },
  { x: '87%', y: '66%', size: 13, delay: '0.4s', dur: '5.1s' },
  { x: '27%', y: '11%', size: 7, delay: '1.2s', dur: '3.6s' },
  { x: '72%', y: '85%', size: 10, delay: '2.0s', dur: '4.8s' },
];

export function QubitFloatingLogoStage({ theme }: QubitFloatingLogoStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const logoWrapRef = useRef<HTMLDivElement | null>(null);
  const bookWrapRef = useRef<HTMLDivElement | null>(null);
  const leftPageRef = useRef<SVGPathElement | null>(null);
  const rightPageRef = useRef<SVGPathElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);

  // Smooth interactive pointer parallax targets (no React state re-renders)
  const tiltTargetRef = useRef({ rx: 0, ry: 0 });
  const tiltCurrentRef = useRef({ rx: 0, ry: 0 });

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const stage = stageRef.current;
    const logoWrap = logoWrapRef.current;
    const bookWrap = bookWrapRef.current;
    const canvas = canvasRef.current;
    if (!stage || !logoWrap || !bookWrap || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let size = stage.clientWidth || 320;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resizeCanvas = () => {
      size = stage.clientWidth || 320;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(size * dpr));
      canvas.height = Math.max(1, Math.round(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(stage);

    const particles: SparkParticle[] = [];
    const trail: TrailPoint[] = [];
    const maxParticles = 110;
    const maxTrail = 28;

    let theta = 0.55;
    let time = 0;
    let lastTs = performance.now();
    let rafId = 0;
    let isVisible = true;
    let prevBookX = 0;
    let prevBookY = 0;
    let hasPrev = false;

    const darkPalette = ['#A3E635', '#BEF264', '#FFFFFF'];
    const lightPalette = ['#65A30D', '#84CC16', '#A3E635'];

    const computeOrbit = (angle: number) => {
      const cx = size / 2;
      const cy = size / 2 + size * 0.02;
      const rx = size * 0.4;
      const ry = size * 0.165;
      const tilt = -0.3; // Subtle tilted 3D plane

      const localX = Math.cos(angle) * rx;
      const localY = Math.sin(angle) * ry;

      const x = cx + localX * Math.cos(tilt) - localY * Math.sin(tilt);
      const y = cy + localX * Math.sin(tilt) + localY * Math.cos(tilt);
      const depth = Math.sin(angle); // > 0 in front, < 0 behind
      return { x, y, depth };
    };

    const renderStatic = () => {
      const { x, y } = computeOrbit(0.65);
      bookWrap.style.zIndex = '20';
      bookWrap.style.opacity = '1';
      bookWrap.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(1.06) rotate(-10deg)`;
      logoWrap.style.transform = `perspective(700px) translate3d(0, 0, 0) rotateX(4deg) rotateY(-4deg) scale(1)`;
      ctx.clearRect(0, 0, size, size);
    };

    if (prefersReducedMotion) {
      renderStatic();
      return () => {
        ro.disconnect();
      };
    }

    const tick = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      time += dt;
      theta += dt * 1.15;

      // 1. Centerpiece 3D bubbly levitation + breathing squash/stretch + cursor parallax
      tiltCurrentRef.current.rx +=
        (tiltTargetRef.current.rx - tiltCurrentRef.current.rx) * 0.09;
      tiltCurrentRef.current.ry +=
        (tiltTargetRef.current.ry - tiltCurrentRef.current.ry) * 0.09;

      const bobY = Math.sin(time * 2.0) * 10;
      const breath = 1.005 + Math.sin(time * 2.0 + 0.6) * 0.025;
      const autoRotX = Math.sin(time * 1.25) * 6;
      const autoRotY = Math.cos(time * 0.95) * 8;
      const rxFinal = autoRotX + tiltCurrentRef.current.rx;
      const ryFinal = autoRotY + tiltCurrentRef.current.ry;

      logoWrap.style.transform = `perspective(720px) translate3d(0, ${bobY.toFixed(2)}px, 0) rotateX(${rxFinal.toFixed(2)}deg) rotateY(${ryFinal.toFixed(2)}deg) scale(${breath.toFixed(3)})`;

      // 2. Orbiting book position, true 3D depth sorting & dynamic banking
      const { x, y, depth } = computeOrbit(theta);
      const ahead = computeOrbit(theta + 0.08);
      const vx = ahead.x - x;
      const vy = ahead.y - y;
      const tangentDeg = Math.atan2(vy, vx) * (180 / Math.PI);
      const bankDeg = Math.max(-22, Math.min(22, tangentDeg * 0.22 + depth * 6));

      const isFront = depth > 0;
      const scale = isFront
        ? 1.0 + depth * 0.18 // 1.0 -> 1.18 in front
        : 0.72 + (1 + depth) * 0.13; // 0.72 -> 0.85 behind
      const opacity = isFront ? 1 : 0.78 + (1 + depth) * 0.1;

      bookWrap.style.zIndex = isFront ? '20' : '5';
      bookWrap.style.opacity = opacity.toFixed(3);
      bookWrap.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${bankDeg.toFixed(2)}deg)`;

      // Subtle page fluttering curve
      if (leftPageRef.current && rightPageRef.current) {
        const flutter = Math.sin(time * 5.2) * 2.4;
        leftPageRef.current.setAttribute(
          'd',
          `M22 12 C16 ${(8 - flutter).toFixed(2)}, 9 ${(9 - flutter * 0.6).toFixed(2)}, 4 11 L4 24 C9 ${(22 - flutter * 0.35).toFixed(2)}, 16 ${(21 - flutter * 0.5).toFixed(2)}, 22 25 Z`
        );
        rightPageRef.current.setAttribute(
          'd',
          `M22 12 C28 ${(8 + flutter * 0.7).toFixed(2)}, 35 ${(9 + flutter * 0.45).toFixed(2)}, 40 11 L40 24 C35 ${(22 + flutter * 0.25).toFixed(2)}, 28 ${(21 + flutter * 0.4).toFixed(2)}, 22 25 Z`
        );
      }

      // 3. Emit 2–4 lime sparkle particles from back of moving book
      const speedX = hasPrev ? x - prevBookX : 1;
      const speedY = hasPrev ? y - prevBookY : 0;
      prevBookX = x;
      prevBookY = y;
      hasPrev = true;

      trail.push({ x, y, life: 1, front: isFront });
      if (trail.length > maxTrail) trail.shift();

      const emitCount = 2 + (Math.random() > 0.35 ? 1 : 0);
      for (let i = 0; i < emitCount; i++) {
        if (particles.length >= maxParticles) particles.shift();
        const spread = (Math.random() - 0.5) * 14;
        particles.push({
          x: x - speedX * 1.4 + spread * 0.6,
          y: y - speedY * 1.4 + (Math.random() - 0.5) * 8,
          vx: -speedX * (6 + Math.random() * 8) + (Math.random() - 0.5) * 14,
          vy: -speedY * (5 + Math.random() * 6) - (8 + Math.random() * 14), // buoyant lift
          radius: (1 + Math.random() * 2.5) * (isFront ? 1 : 0.78),
          life: 1,
          maxLife: 0.55 + Math.random() * 0.55,
          twinklePhase: Math.random() * Math.PI * 2,
          colorIdx: Math.floor(Math.random() * 3),
        });
      }

      // 4. Render canvas trail + sparkling comet dust
      const isDark = themeRef.current === 'dark';
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

      // Faint smooth orbital trail ribbon fading behind the book
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const frac = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = 1.2 + frac * 3.8;
          ctx.lineCap = 'round';
          ctx.strokeStyle = isDark
            ? `rgba(163, 230, 53, ${(frac * 0.32).toFixed(3)})`
            : `rgba(101, 163, 13, ${(frac * 0.28).toFixed(3)})`;
          ctx.stroke();
        }
      }

      // Update & draw particles
      const palette = isDark ? darkPalette : lightPalette;
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt / pt.maxLife;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;

        const twinkle = 0.65 + 0.35 * Math.sin(time * 12 + pt.twinklePhase);
        const alpha = Math.max(0, pt.life * twinkle * (isDark ? 0.92 : 0.85));
        const r = pt.radius * (0.45 + 0.55 * pt.life);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = palette[pt.colorIdx];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp subtle soft glow ring on brighter sparks
        if (isDark && r > 1.8) {
          ctx.globalAlpha = alpha * 0.35;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    // Pause cleanly when scrolled off-screen
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(stage);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      ro.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltTargetRef.current = {
      rx: -ny * 20,
      ry: nx * 24,
    };
  };

  const handlePointerLeave = () => {
    tiltTargetRef.current = { rx: 0, ry: 0 };
  };

  const isDark = theme === 'dark';

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative mx-auto w-[240px] h-[240px] sm:w-[320px] sm:h-[320px] select-none flex items-center justify-center"
      aria-label="QubitLab animated 3D logo centerpiece"
    >
      {/* Dual-theme ambient backdrop halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full blur-2xl transition-colors duration-300 ${
          isDark
            ? 'bg-[radial-gradient(circle,rgba(163,230,53,0.26)_0%,rgba(163,230,53,0.06)_55%,transparent_75%)]'
            : 'bg-[radial-gradient(circle,rgba(236,252,203,0.95)_0%,rgba(163,230,53,0.25)_48%,transparent_74%)]'
        }`}
      />

      {/* Subtle architectural orbital ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-6 sm:inset-7 rounded-full border border-dashed transition-colors duration-300 ${
          isDark
            ? 'border-[#A3E635]/20'
            : 'border-[#65A30D]/30'
        }`}
      />

      {/* 6 floating translucent glossy micro-bubbles */}
      {MICRO_BUBBLES.map((b, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full ql-micro-bubble"
          style={{
            left: b.x,
            top: b.y,
            width: `${b.size}px`,
            height: `${b.size}px`,
            animationDelay: b.delay,
            animationDuration: b.dur,
          }}
        />
      ))}

      {/* Real-time 60fps lime particle trail canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-[15]"
      />

      {/* Centerpiece: 3D Glossy Bubbly Lime-Green QubitLab Isometric Hexagon-Cube */}
      <div
        ref={logoWrapRef}
        className="relative z-10 w-[138px] h-[138px] sm:w-[178px] sm:h-[178px] will-change-transform flex items-center justify-center"
      >
        {/* High-contrast dark obsidian circular backing badge so lime pops on White & Dark themes */}
        <div
          className={`absolute inset-0 rounded-full border transition-all duration-300 ${
            isDark
              ? 'bg-[#09090B]/95 border-[#A3E635]/35 shadow-[0_0_46px_rgba(163,230,53,0.26),inset_0_1px_16px_rgba(163,230,53,0.14)]'
              : 'bg-[#09090B] border-[#65A30D] shadow-[0_14px_34px_-10px_rgba(9,9,11,0.45),0_0_0_5px_#ECFCCB,0_0_24px_rgba(163,230,53,0.35)]'
          }`}
        />

        {/* Glossy liquid-glass specular dome highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[7%] left-[18%] right-[18%] h-[28%] rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0)_100%)] blur-[1px]"
        />

        {/* Custom Inline SVG replicating QubitLab's Isometric Hexagon-Cube geometry */}
        <svg
          viewBox="0 0 120 120"
          className="relative w-[78%] h-[78%] overflow-visible drop-shadow-[0_0_14px_rgba(163,230,53,0.52)]"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="qlCubeLime" x1="18" y1="14" x2="104" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ECFCCB" />
              <stop offset="28%" stopColor="#BEF264" />
              <stop offset="68%" stopColor="#A3E635" />
              <stop offset="100%" stopColor="#65A30D" />
            </linearGradient>

            <linearGradient id="qlPinGlow" x1="62" y1="30" x2="36" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#D9F99D" />
              <stop offset="100%" stopColor="#A3E635" />
            </linearGradient>

            <linearGradient id="qlBracketWhite" x1="30" y1="40" x2="90" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E4E4E7" />
            </linearGradient>

            <radialGradient id="qlCoreSheen" cx="35%" cy="28%" r="65%">
              <stop offset="0%" stopColor="#A3E635" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle translucent inner cube volume sheen */}
          <polygon
            points="60,15 100,38 100,82 60,105 20,82 20,38"
            fill="url(#qlCoreSheen)"
          />

          {/* Top-right white circuit connector curve matching reference logo */}
          <path
            d="M66 36 C74 39, 80 43, 83 48"
            stroke="url(#qlBracketWhite)"
            strokeWidth="7.2"
            strokeLinecap="round"
          />

          {/* Left face '<' code bracket */}
          <path
            d="M50 61 L36 69 L50 77"
            stroke="url(#qlBracketWhite)"
            strokeWidth="7.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right face ']' closing code bracket */}
          <path
            d="M68 57 L81 64 L81 78 L68 85"
            stroke="url(#qlBracketWhite)"
            strokeWidth="7.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Outer isometric hexagon cube frame — 3D bubbly lime green */}
          <path
            d="M60 14 L96 34.5 C99 36.2 101 39.5 101 43 V77 C101 80.5 99 83.8 96 85.5 L64 103.8 C61.5 105.2 58.5 105.2 56 103.8 L24 85.5 C21 83.8 19 80.5 19 77 V43 C19 39.5 21 36.2 24 34.5 L56 16.2 C57.2 15.5 58.6 14.8 60 14 Z"
            stroke="url(#qlCubeLime)"
            strokeWidth="8.2"
            strokeLinejoin="round"
          />

          {/* Inner Y-axis isometric edges */}
          <path
            d="M21 38 L60 60 L99 38 M60 60 V104"
            stroke="url(#qlCubeLime)"
            strokeWidth="7.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glossy specular white rim reflection on upper edges */}
          <path
            d="M26 36 L58 17.5 C59.3 16.8 60.8 16.8 62.1 17.5 L94 36"
            stroke="#FFFFFF"
            strokeOpacity="0.6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Top-face circuit-node pin diving smoothly into the left face */}
          <path
            d="M60 35 L43 52 C40.5 54.5 39 57.5 39 60.5"
            stroke="url(#qlPinGlow)"
            strokeWidth="8.2"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="35"
            r="7.8"
            fill="url(#qlPinGlow)"
          />
          <circle cx="57.6" cy="32.6" r="2.2" fill="#FFFFFF" fillOpacity="0.92" />
        </svg>
      </div>

      {/* Orbiting Stylized Open Book SVG (depth-sorted dynamically via rAF) */}
      <div
        ref={bookWrapRef}
        className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
        aria-hidden="true"
      >
        <svg
          width="46"
          height="34"
          viewBox="0 0 44 32"
          fill="none"
          className="overflow-visible drop-shadow-[0_0_12px_rgba(163,230,53,0.65)]"
        >
          <defs>
            <linearGradient id="qlBookCover" x1="2" y1="10" x2="42" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="50%" stopColor="#65A30D" />
              <stop offset="100%" stopColor="#BEF264" />
            </linearGradient>
            <linearGradient id="qlPageLeft" x1="4" y1="10" x2="22" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E4E4E7" />
            </linearGradient>
            <linearGradient id="qlPageRight" x1="22" y1="10" x2="40" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F7FEE7" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>

          {/* Outer lime-accented hard cover */}
          <path
            d="M2 13 C8 11, 16 11.5, 22 14 C28 11.5, 36 11, 42 13 L41 26 C35 24, 28 24.5, 22 27.5 C16 24.5, 9 24, 3 26 Z"
            fill="url(#qlBookCover)"
            stroke="#09090B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          {/* Fluttering left & right crisp vector pages */}
          <path
            ref={leftPageRef}
            d="M22 12 C16 8, 9 9, 4 11 L4 24 C9 22, 16 21, 22 25 Z"
            fill="url(#qlPageLeft)"
            stroke="#65A30D"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            ref={rightPageRef}
            d="M22 12 C28 8, 35 9, 40 11 L40 24 C35 22, 28 21, 22 25 Z"
            fill="url(#qlPageRight)"
            stroke="#65A30D"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Subtle printed line marks on pages */}
          <path
            d="M8 14.5 H17 M8 17.5 H16 M27 14.5 H36 M27 17.5 H35"
            stroke="#65A30D"
            strokeOpacity="0.45"
            strokeWidth="1.1"
            strokeLinecap="round"
          />

          {/* Spine highlight + bookmark dot */}
          <line x1="22" y1="12" x2="22" y2="25.5" stroke="#09090B" strokeOpacity="0.55" strokeWidth="1.2" />
          <path d="M25.5 11 L27 11 L27 18 L26.25 16.8 L25.5 18 Z" fill="#A3E635" />
        </svg>
      </div>
    </div>
  );
}
