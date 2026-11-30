import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: 'blue' | 'teal' | 'indigo';
}

interface GridPulse {
  horizontal: boolean;
  pos: number;
  offset: number;
  speed: number;
  length: number;
}

/**
 * Visible yet minimalist interactive ambient backdrop:
 * - Soft drifting DeepSeek-blue & Gemini-teal aurora washes
 * - Precision architectural grid with silent travelling light beams
 * - 60fps cursor-reactive constellation nodes
 */
export function AmbientField() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to('.ambient-wash-1', {
          xPercent: 14,
          yPercent: -8,
          scale: 1.14,
          duration: 7.5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to('.ambient-wash-2', {
          xPercent: -14,
          yPercent: 10,
          scale: 0.9,
          duration: 9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to('.ambient-wash-3', {
          xPercent: 10,
          yPercent: 10,
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    },
    { scope: wrapperRef }
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const particles: Particle[] = [];
    const pulses: GridPulse[] = [];
    const COUNT = 54;
    const GRID = 64;

    const initScene = () => {
      particles.length = 0;
      const hues: Array<Particle['hue']> = ['blue', 'teal', 'indigo'];
      for (let i = 0; i < COUNT; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.65,
          vy: (Math.random() - 0.5) * 0.65,
          r: 1.8 + Math.random() * 1.6,
          hue: hues[i % hues.length],
        });
      }

      pulses.length = 0;
      for (let i = 0; i < 4; i++) {
        const horizontal = i % 2 === 0;
        const maxTrack = horizontal ? Math.max(1, Math.floor(height / GRID)) : Math.max(1, Math.floor(width / GRID));
        pulses.push({
          horizontal,
          pos: (1 + (i * 3) % maxTrack) * GRID,
          offset: Math.random() * (horizontal ? width : height),
          speed: 1.4 + i * 0.35,
          length: 120 + i * 25,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) initScene();
    };

    const colorFor = (hue: Particle['hue'], alpha: number) => {
      if (hue === 'teal') return `rgba(13, 148, 136, ${alpha})`;
      if (hue === 'indigo') return `rgba(79, 70, 229, ${alpha})`;
      return `rgba(37, 99, 235, ${alpha})`;
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Silent travelling light beams along architectural grid lines
      if (!reduceMotion) {
        for (const beam of pulses) {
          beam.offset += beam.speed;
          if (beam.horizontal) {
            if (beam.offset > width + beam.length) {
              beam.offset = -beam.length;
              beam.pos = (1 + Math.floor(Math.random() * Math.max(2, height / GRID - 1))) * GRID;
            }
            const grad = ctx.createLinearGradient(beam.offset, beam.pos, beam.offset + beam.length, beam.pos);
            grad.addColorStop(0, 'rgba(37, 99, 235, 0)');
            grad.addColorStop(0.5, 'rgba(37, 99, 235, 0.35)');
            grad.addColorStop(1, 'rgba(13, 148, 136, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(beam.offset, beam.pos);
            ctx.lineTo(beam.offset + beam.length, beam.pos);
            ctx.stroke();
          } else {
            if (beam.offset > height + beam.length) {
              beam.offset = -beam.length;
              beam.pos = (1 + Math.floor(Math.random() * Math.max(2, width / GRID - 1))) * GRID;
            }
            const grad = ctx.createLinearGradient(beam.pos, beam.offset, beam.pos, beam.offset + beam.length);
            grad.addColorStop(0, 'rgba(13, 148, 136, 0)');
            grad.addColorStop(0.5, 'rgba(13, 148, 136, 0.34)');
            grad.addColorStop(1, 'rgba(79, 70, 229, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(beam.pos, beam.offset);
            ctx.lineTo(beam.pos, beam.offset + beam.length);
            ctx.stroke();
          }
        }
      }

      // 2. Nimble floating particles & vector links
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 200 && dist > 1) {
              p.x += (dx / dist) * 0.32;
              p.y += (dy / dist) * 0.32;
            }
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = colorFor(p.hue, 0.62);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 165) {
            const alpha = (1 - d / 165) * 0.28;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const dp = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (dp < 190) {
            const alpha = (1 - dp / 190) * 0.42;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(13, 148, 136, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.15;
            ctx.stroke();
          }
        }
      }

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    resize();
    drawFrame();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8FAFC]"
    >
      {/* Clean 64px Precision Grid */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Luminous Aurora Washes */}
      <div className="ambient-wash-1 absolute -top-36 left-[5%] h-[540px] w-[540px] rounded-full bg-gradient-to-br from-blue-500/24 via-cyan-400/18 to-transparent blur-3xl will-change-transform" />
      <div className="ambient-wash-2 absolute top-[12%] -right-28 h-[500px] w-[500px] rounded-full bg-gradient-to-bl from-teal-400/24 via-indigo-400/16 to-transparent blur-3xl will-change-transform" />
      <div className="ambient-wash-3 absolute -bottom-44 left-[28%] h-[460px] w-[660px] rounded-full bg-gradient-to-tr from-indigo-400/18 via-sky-300/20 to-transparent blur-3xl will-change-transform" />

      {/* Travelling Grid Beams + Interactive Particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
