import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Nodule } from '../../types/clinical';

interface Lung3DViewerProps {
  nodules: Nodule[];
  selectedNoduleId: string | null;
  onSelectNodule: (noduleId: string) => void;
}

/**
 * Interactive 3D Lung Reconstruction Simulator.
 * Projects bilateral lung parenchyma wireframes, bronchial tree,
 * and 3D nodule coordinates with mouse-drag rotation.
 */
export const Lung3DViewer: React.FC<Lung3DViewerProps> = ({
  nodules,
  selectedNoduleId,
  onSelectNodule,
}) => {
  const { t } = useTranslation();
  const [yaw, setYaw] = useState(0.32);
  const [pitch, setPitch] = useState(0.14);
  const [autoRotate, setAutoRotate] = useState(false);
  const draggingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!autoRotate) return;
    const id = setInterval(() => {
      setYaw((y) => y + 0.03);
    }, 50);
    return () => clearInterval(id);
  }, [autoRotate]);

  const project = (x: number, y: number, z: number) => {
    // Rotate around Y (yaw) then X (pitch)
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    const scale = 260 / (260 + z2 * 110);
    return {
      sx: 200 + x1 * 125 * scale,
      sy: 165 + y2 * 125 * scale,
      depth: z2,
      scale,
    };
  };

  // Build lung wireframe points for Right & Left lungs
  const buildLungRings = (side: -1 | 1) => {
    const rings: Array<{ points: string; depth: number }> = [];
    const levels = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.72];
    levels.forEach((lv) => {
      const profile = Math.sin(((lv + 0.85) / 1.7) * Math.PI);
      const rx = 0.36 * (0.5 + 0.5 * profile);
      const rz = 0.42 * (0.55 + 0.45 * profile);
      const cx = side * 0.48;
      const pts: string[] = [];
      let avgZ = 0;
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const p = project(cx + Math.cos(a) * rx, lv, Math.sin(a) * rz);
        pts.push(`${p.sx.toFixed(1)},${p.sy.toFixed(1)}`);
        avgZ += p.depth;
      }
      rings.push({ points: pts.join(' '), depth: avgZ / 19 });
    });
    return rings;
  };

  const rightRings = buildLungRings(-1);
  const leftRings = buildLungRings(1);

  const tracheaTop = project(0, -0.92, 0);
  const carina = project(0, -0.42, 0);
  const bronchusR = project(-0.34, -0.18, 0);
  const bronchusL = project(0.34, -0.18, 0);

  const projectedNodules = nodules
    .map((nod) => {
      const nx = (nod.coords.x - 0.5) * 1.9;
      const ny = (nod.coords.z - 0.5) * 1.5;
      const nz = (nod.coords.y - 0.5) * 0.9;
      const proj = project(nx, ny, nz);
      return { nod, proj };
    })
    .sort((a, b) => b.proj.depth - a.proj.depth);

  return (
    <div
      className="relative w-full h-full bg-[#050811] rounded-xl overflow-hidden border border-[#527FEF]/25 select-none"
      onMouseDown={(e) => {
        draggingRef.current = true;
        lastRef.current = { x: e.clientX, y: e.clientY };
      }}
      onMouseMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastRef.current.x;
        const dy = e.clientY - lastRef.current.y;
        lastRef.current = { x: e.clientX, y: e.clientY };
        setYaw((y) => y + dx * 0.01);
        setPitch((p) => Math.max(-0.9, Math.min(0.9, p + dy * 0.01)));
      }}
      onMouseUp={() => {
        draggingRef.current = false;
      }}
      onMouseLeave={() => {
        draggingRef.current = false;
      }}
    >
      <svg
        viewBox="0 0 400 320"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        <defs>
          <radialGradient id="lungGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#527FEF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="320" fill="url(#lungGlow)" />

        {/* Bronchial Tree */}
        <g stroke="#A69AF5" strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
          <line
            x1={tracheaTop.sx}
            y1={tracheaTop.sy}
            x2={carina.sx}
            y2={carina.sy}
          />
          <line
            x1={carina.sx}
            y1={carina.sy}
            x2={bronchusR.sx}
            y2={bronchusR.sy}
          />
          <line
            x1={carina.sx}
            y1={carina.sy}
            x2={bronchusL.sx}
            y2={bronchusL.sy}
          />
        </g>

        {/* Lung Wireframe Lobes */}
        {[...rightRings, ...leftRings].map((ring, i) => (
          <polyline
            key={i}
            points={ring.points}
            fill="#527FEF"
            fillOpacity="0.06"
            stroke="#527FEF"
            strokeOpacity={ring.depth < 0 ? 0.55 : 0.28}
            strokeWidth="1.2"
          />
        ))}

        {/* 3D Nodule Markers */}
        {projectedNodules.map(({ nod, proj }) => {
          const isSelected = nod.id === selectedNoduleId;
          const highRisk = nod.malignancyRiskPct >= 50;
          const color = highRisk
            ? '#F43F5E'
            : nod.malignancyRiskPct >= 25
            ? '#F59E0B'
            : '#10B981';
          const radius = Math.max(5, Math.min(13, nod.maxDiameterMm * 0.72)) * proj.scale;

          return (
            <g
              key={nod.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNodule(nod.id);
              }}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle
                  cx={proj.sx}
                  cy={proj.sy}
                  r={radius + 6}
                  fill="none"
                  stroke="#F5F7FF"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={proj.sx}
                cy={proj.sy}
                r={radius}
                fill={color}
                fillOpacity="0.85"
                stroke="#F5F7FF"
                strokeWidth="1"
              />
              <text
                x={proj.sx + radius + 5}
                y={proj.sy + 3}
                fill="#F5F7FF"
                fontSize="10"
                fontWeight="600"
              >
                {nod.label} ({nod.maxDiameterMm}mm)
              </text>
            </g>
          );
        })}
      </svg>

      {/* Top-Left HUD */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none">
        <span className="rounded bg-black/70 border border-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F7FF]">
          {t('workstation.planes.lung3d')}
        </span>
        <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-[#AAB6D3]">
          {t('workstation.planes.dragToRotate')}
        </span>
      </div>

      {/* Bottom-Right Controls */}
      <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoRotate((a) => !a)}
          className="rounded-lg bg-black/70 hover:bg-[#527FEF]/40 border border-white/15 p-1.5 text-[#F5F7FF] transition-colors"
          title={autoRotate ? 'Pause 3D Rotation' : 'Auto-Rotate 3D'}
        >
          {autoRotate ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setYaw(0.32);
            setPitch(0.14);
            setAutoRotate(false);
          }}
          className="rounded-lg bg-black/70 hover:bg-[#527FEF]/40 border border-white/15 p-1.5 text-[#F5F7FF] transition-colors"
          title="Reset 3D Angle"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
