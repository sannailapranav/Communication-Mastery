import React, { useEffect, useRef } from 'react';

interface WitnessEyeCanvasProps {
  className?: string;
}

interface ChaosDot {
  chaosAngle: number;
  chaosRadiusFactor: number;
  orbitSpeed: number;
  swirlTurns: number;
  driftPhaseX: number;
  driftPhaseY: number;
  driftAmp: number;
  targetAngle: number;
  size: number;
  alpha: number;
}

function createSeededDots(count: number): ChaosDot[] {
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  return Array.from({ length: count }, (_, i) => {
    const targetAngle = (i / count) * Math.PI * 2;
    return {
      chaosAngle: rand() * Math.PI * 2,
      chaosRadiusFactor: 0.72 + rand() * 1.75,
      orbitSpeed: (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.24),
      swirlTurns: (rand() > 0.5 ? 1 : -1) * (0.45 + rand() * 0.65),
      driftPhaseX: rand() * Math.PI * 2,
      driftPhaseY: rand() * Math.PI * 2,
      driftAmp: 0.06 + rand() * 0.14,
      targetAngle,
      size: 1.05 + rand() * 1.15,
      alpha: 0.26 + rand() * 0.44
    };
  });
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

export const WitnessEyeCanvas: React.FC<WitnessEyeCanvasProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dots = createSeededDots(46);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      // Pure black monochrome canvas clear
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Center the Still White Circle (Bindu) calmly behind the upper-middle title area
      const cx = width * 0.5;
      const cy = height < 680 ? height * 0.29 : height * 0.33;
      const ringRadius = Math.min(width * 0.24, height * 0.17, 118);

      if (ringRadius < 20) {
        rafId = requestAnimationFrame(render);
        return;
      }

      // Meditative continuous cycle (11.2s total):
      // 0.0 -> 3.6s: Chaos dots smoothly orbit & align inward into the Still White Circle
      // 3.6 -> 6.6s: Peaceful 3.0-second stillness hold with subtle breathing hairline ring
      // 6.6 -> 9.6s: Gentle breath outward into scattered drifting space
      // 9.6 -> 11.2s: Quiet drifting pause before realigning
      const cycleDuration = 11.2;
      const cycleT = prefersReducedMotion ? 5.1 : elapsed % cycleDuration;

      let align = 1; // 0 = scattered chaos, 1 = aligned stillness
      let stillnessBreath = 0.5;

      if (!prefersReducedMotion) {
        if (cycleT < 3.6) {
          align = easeInOutCubic(cycleT / 3.6);
        } else if (cycleT < 6.6) {
          align = 1;
          const holdPhase = (cycleT - 3.6) / 3.0; // 0 -> 1 over exact 3s stillness
          stillnessBreath = Math.sin(holdPhase * Math.PI);
        } else if (cycleT < 9.6) {
          align = 1 - easeInOutCubic((cycleT - 6.6) / 3.0);
        } else {
          align = 0;
        }
      }

      // 1. Subtle breathing monochrome mist at center (pure white at very low opacity)
      const glowAlpha = 0.04 + align * 0.045 + (align === 1 ? stillnessBreath * 0.025 : 0);
      const centerGlow = ctx.createRadialGradient(
        cx,
        cy,
        ringRadius * 0.04,
        cx,
        cy,
        ringRadius * 2.15
      );
      centerGlow.addColorStop(0, `rgba(255, 255, 255, ${glowAlpha.toFixed(3)})`);
      centerGlow.addColorStop(0.45, `rgba(255, 255, 255, ${(glowAlpha * 0.32).toFixed(3)})`);
      centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = centerGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius * 2.15, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subtle breathing hairline echo ring during stillness & alignment
      const breathExpand =
        prefersReducedMotion
          ? 1.16
          : 1.0 + 0.14 * align + (align > 0.9 ? stillnessBreath * 0.14 : 0);
      const breathRingAlpha = align * (0.16 + stillnessBreath * 0.12);
      if (breathRingAlpha > 0.005) {
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius * breathExpand, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${breathRingAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }

      // 3. Razor-thin Still White Circle (Bindu perimeter)
      const mainRingAlpha = 0.14 + align * 0.72 + (align === 1 ? stillnessBreath * 0.08 : 0);
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${mainRingAlpha.toFixed(3)})`;
      ctx.lineWidth = 0.9 + align * 0.35;
      ctx.stroke();

      // 4. ~46 subtle white/grey chaos dots smoothly orbiting & aligning onto the Still White Circle
      const globalDrift = prefersReducedMotion ? 0 : elapsed * 0.12;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];

        // Scattered drifting polar coordinates
        const chaosAngle = d.chaosAngle + elapsed * d.orbitSpeed;
        const chaosR =
          ringRadius *
          (d.chaosRadiusFactor +
            Math.sin(elapsed * 0.75 + d.driftPhaseX) * d.driftAmp);

        // Target perimeter angle on the Still White Circle
        const targetAngle = d.targetAngle + globalDrift * 0.28;

        // Smooth orbital interpolation inward with gentle spiral swirl
        const angleDelta = shortestAngleDiff(chaosAngle, targetAngle);
        const swirlOffset = Math.sin(align * Math.PI) * d.swirlTurns * 0.55;
        const currentAngle = chaosAngle + angleDelta * align + swirlOffset;
        const currentR = chaosR + (ringRadius - chaosR) * align;

        const wobbleScale = 1 - align;
        const x =
          cx +
          Math.cos(currentAngle) * currentR +
          Math.cos(elapsed * 0.9 + d.driftPhaseY) * (ringRadius * 0.06) * wobbleScale;
        const y =
          cy +
          Math.sin(currentAngle) * currentR +
          Math.sin(elapsed * 0.85 + d.driftPhaseX) * (ringRadius * 0.06) * wobbleScale;

        // Subtle soft white/grey opacity that brightens cleanly when aligned on the circle
        const dotAlpha = d.alpha * (0.62 + align * 0.52);
        const dotRadius = d.size * (1 - align * 0.22);

        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.75, dotRadius), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, dotAlpha).toFixed(3)})`;
        ctx.fill();
      }

      // 5. Central Still Point (Bindu) — single crisp white point of stillness
      const binduHaloR = 5.5 + align * 4.5 + (align === 1 ? stillnessBreath * 2.5 : 0);
      const binduHalo = ctx.createRadialGradient(cx, cy, 0, cx, cy, binduHaloR);
      binduHalo.addColorStop(0, `rgba(255, 255, 255, ${(0.45 + align * 0.45).toFixed(3)})`);
      binduHalo.addColorStop(0.4, `rgba(255, 255, 255, ${(0.14 + align * 0.16).toFixed(3)})`);
      binduHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = binduHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, binduHaloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 1.85 + align * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.65 + align * 0.35).toFixed(3)})`;
      ctx.fill();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full pointer-events-none select-none ${className}`}
    />
  );
};
