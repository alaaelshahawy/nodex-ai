import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Nodule } from '../../types/clinical';

export type CTPlane = 'axial' | 'coronal' | 'sagittal';
export type OverlayMode = 'original' | 'mask' | 'heatmap' | 'combined';
export type SegTool = 'none' | 'brush' | 'erase';

interface CTSliceCanvasProps {
  plane: CTPlane;
  sliceIndex: number;
  totalSlices: number;
  nodules: Nodule[];
  selectedNoduleId: string | null;
  overlayMode: OverlayMode;
  windowWidth: number;
  windowCenter: number;
  zoom: number;
  pan: { x: number; y: number };
  showCrosshairs: boolean;
  crosshairNorm: { x: number; y: number; z: number };
  onSliceChange?: (nextSlice: number) => void;
  onSelectNodule?: (noduleId: string) => void;
  onPanChange?: (nextPan: { x: number; y: number }) => void;
  // Segmentation editing props (used on axial view when editing)
  segEditActive?: boolean;
  segTool?: SegTool;
  correctedRadiusFactor?: number;
  brushStrokes?: Array<{ x: number; y: number; mode: 'brush' | 'erase' }>;
  onAddBrushStroke?: (pt: { x: number; y: number; mode: 'brush' | 'erase' }) => void;
  labelBadge?: string;
  compact?: boolean;
}

/**
 * Maps simulated Hounsfield Units (-1000 to +1000) to 0..255 grayscale
 * according to the active radiology Window Width / Window Center.
 */
function huToGray(hu: number, ww: number, wc: number): number {
  const low = wc - ww / 2;
  const high = wc + ww / 2;
  if (hu <= low) return 0;
  if (hu >= high) return 255;
  return Math.round(((hu - low) / ww) * 255);
}

export const CTSliceCanvas: React.FC<CTSliceCanvasProps> = ({
  plane,
  sliceIndex,
  totalSlices,
  nodules,
  selectedNoduleId,
  overlayMode,
  windowWidth,
  windowCenter,
  zoom,
  pan,
  showCrosshairs,
  crosshairNorm,
  onSliceChange,
  onSelectNodule,
  onPanChange,
  segEditActive = false,
  segTool = 'none',
  correctedRadiusFactor = 1.0,
  brushStrokes = [],
  onAddBrushStroke,
  labelBadge,
  compact = false,
}) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [draggingPan, setDraggingPan] = useState(false);
  const [paintingSeg, setPaintingSeg] = useState(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const normSlice = Math.max(
    0,
    Math.min(1, sliceIndex / Math.max(1, totalSlices - 1))
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 + pan.x, h / 2 + pan.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);

    // Grayscale palette mapped through real Window/Level
    const airCol = huToGray(-980, windowWidth, windowCenter);
    const lungParenchymaCol = huToGray(-780, windowWidth, windowCenter);
    const vesselCol = huToGray(-120, windowWidth, windowCenter);
    const softTissueCol = huToGray(45, windowWidth, windowCenter);
    const fatCol = huToGray(-70, windowWidth, windowCenter);
    const boneCol = huToGray(620, windowWidth, windowCenter);

    const cx = w * 0.5;
    const cy = h * 0.5;

    if (plane === 'axial') {
      // Thoracic soft tissue body ellipse
      const bodyRx = w * 0.42;
      const bodyRy = h * 0.34;
      ctx.fillStyle = `rgb(${fatCol},${fatCol},${fatCol})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, bodyRx, bodyRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pectoral/mediastinal soft tissue
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, bodyRx * 0.91, bodyRy * 0.87, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lung shape tapers at apex (normSlice ~ 0.15) and widens mid-thorax
      const lungScale =
        0.58 + 0.42 * Math.sin(Math.min(1, Math.max(0.08, normSlice)) * Math.PI);

      // Right lung (viewer left) & Left lung (viewer right)
      const drawLungField = (side: -1 | 1) => {
        const lx = cx + side * w * 0.165;
        const ly = cy + h * 0.01;
        const lrx = w * 0.145 * lungScale;
        const lry = h * 0.23 * lungScale;

        ctx.fillStyle = `rgb(${lungParenchymaCol},${lungParenchymaCol},${lungParenchymaCol})`;
        ctx.beginPath();
        ctx.ellipse(lx, ly, lrx, lry, side * -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Subtle pulmonary vasculature branching
        ctx.strokeStyle = `rgba(${vesselCol},${vesselCol},${vesselCol},0.55)`;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + normSlice * 1.4;
          const rLen = lrx * (0.55 + (i % 3) * 0.15);
          ctx.beginPath();
          ctx.moveTo(lx - side * lrx * 0.25, ly);
          ctx.quadraticCurveTo(
            lx + Math.cos(ang) * rLen * 0.5,
            ly + Math.sin(ang) * rLen * 0.5,
            lx + Math.cos(ang) * rLen,
            ly + Math.sin(ang) * rLen * 1.2
          );
          ctx.stroke();
        }
      };

      drawLungField(-1);
      drawLungField(1);

      // Mediastinum & heart silhouette (more prominent in mid/lower slices)
      const heartScale = Math.max(0.35, Math.min(1.05, normSlice * 1.35));
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.beginPath();
      ctx.ellipse(
        cx + w * 0.03 * heartScale,
        cy - h * 0.03,
        w * 0.095 * heartScale,
        h * 0.11 * heartScale,
        -0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Trachea / main bronchi air column
      if (normSlice < 0.58) {
        ctx.fillStyle = `rgb(${airCol},${airCol},${airCol})`;
        if (normSlice < 0.42) {
          ctx.beginPath();
          ctx.arc(cx, cy - h * 0.06, w * 0.022, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const split = (normSlice - 0.42) * w * 0.25;
          ctx.beginPath();
          ctx.arc(cx - split, cy - h * 0.04, w * 0.017, 0, Math.PI * 2);
          ctx.arc(cx + split, cy - h * 0.04, w * 0.017, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Thoracic vertebral body & spinal canal
      ctx.fillStyle = `rgb(${boneCol},${boneCol},${boneCol})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + h * 0.22, w * 0.042, h * 0.036, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.beginPath();
      ctx.arc(cx, cy + h * 0.255, w * 0.016, 0, Math.PI * 2);
      ctx.fill();

      // Sternum
      ctx.fillStyle = `rgb(${boneCol},${boneCol},${boneCol})`;
      ctx.fillRect(cx - w * 0.025, cy - h * 0.275, w * 0.05, h * 0.018);

      // Bilateral rib cross-sections along chest wall
      ctx.fillStyle = `rgb(${boneCol},${boneCol},${boneCol})`;
      for (let r = 0; r < 10; r++) {
        const theta = -Math.PI * 0.82 + (r / 9) * Math.PI * 1.64;
        const rxPos = cx + Math.sin(theta) * bodyRx * 0.89;
        const ryPos = cy - Math.cos(theta) * bodyRy * 0.84;
        if (Math.abs(rxPos - cx) > w * 0.06) {
          ctx.beginPath();
          ctx.ellipse(rxPos, ryPos, 4.2, 2.6, theta, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (plane === 'coronal') {
      // Coronal chest reconstruction
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.beginPath();
      ctx.roundRect(w * 0.14, h * 0.08, w * 0.72, h * 0.84, 34);
      ctx.fill();

      const depthFactor = 0.65 + 0.35 * Math.sin(normSlice * Math.PI);
      [-1, 1].forEach((side) => {
        const lx = cx + side * w * 0.155;
        ctx.fillStyle = `rgb(${lungParenchymaCol},${lungParenchymaCol},${lungParenchymaCol})`;
        ctx.beginPath();
        ctx.ellipse(
          lx,
          h * 0.47,
          w * 0.135 * depthFactor,
          h * 0.31,
          side * -0.08,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });

      // Central mediastinal column + trachea
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.fillRect(cx - w * 0.045, h * 0.14, w * 0.09, h * 0.68);
      ctx.fillStyle = `rgb(${airCol},${airCol},${airCol})`;
      ctx.fillRect(cx - 4, h * 0.12, 8, h * 0.25);

      // Rib markers laterally
      ctx.fillStyle = `rgb(${boneCol},${boneCol},${boneCol})`;
      for (let i = 0; i < 8; i++) {
        const ry = h * (0.2 + i * 0.08);
        ctx.beginPath();
        ctx.ellipse(w * 0.17, ry, 4, 2.5, 0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.83, ry, 4, 2.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Sagittal chest reconstruction
      ctx.fillStyle = `rgb(${softTissueCol},${softTissueCol},${softTissueCol})`;
      ctx.beginPath();
      ctx.roundRect(w * 0.2, h * 0.08, w * 0.6, h * 0.84, 28);
      ctx.fill();

      const lateralDist = Math.abs(normSlice - 0.5);
      const sagLungScale = lateralDist < 0.08 ? 0.5 : 0.95;

      ctx.fillStyle = `rgb(${lungParenchymaCol},${lungParenchymaCol},${lungParenchymaCol})`;
      ctx.beginPath();
      ctx.ellipse(
        cx - w * 0.02,
        h * 0.48,
        w * 0.19 * sagLungScale,
        h * 0.31,
        0.04,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Posterior vertebral column
      ctx.fillStyle = `rgb(${boneCol},${boneCol},${boneCol})`;
      for (let v = 0; v < 10; v++) {
        ctx.fillRect(w * 0.68, h * (0.14 + v * 0.068), w * 0.045, h * 0.045);
      }
    }

    // Render Pulmonary Nodules visible on or near the current slice
    nodules.forEach((nod) => {
      const isSelected = nod.id === selectedNoduleId;
      let nx = 0;
      let ny = 0;
      let sliceDist = 1;

      if (plane === 'axial') {
        nx = w * (0.12 + nod.coords.x * 0.76);
        ny = h * (0.18 + nod.coords.y * 0.64);
        sliceDist = Math.abs(normSlice - nod.coords.z);
      } else if (plane === 'coronal') {
        nx = w * (0.14 + nod.coords.x * 0.72);
        ny = h * (0.15 + nod.coords.z * 0.68);
        sliceDist = Math.abs(normSlice - nod.coords.y);
      } else {
        nx = w * (0.24 + nod.coords.y * 0.48);
        ny = h * (0.15 + nod.coords.z * 0.68);
        sliceDist = Math.abs(normSlice - nod.coords.x);
      }

      const visibilityThreshold = 0.095;
      if (sliceDist <= visibilityThreshold) {
        const proximity = 1 - sliceDist / visibilityThreshold;
        const baseRadiusPx = Math.max(4.5, nod.maxDiameterMm * 0.85) * (0.55 + 0.45 * proximity);

        // Nodule HU attenuation rendering
        const nodCol = huToGray(nod.meanDensityHU, windowWidth, windowCenter);
        if (nod.type === 'Part-Solid') {
          const ggoCol = huToGray(-420, windowWidth, windowCenter);
          ctx.fillStyle = `rgba(${ggoCol},${ggoCol},${ggoCol},0.85)`;
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx * 1.15, 0, Math.PI * 2);
          ctx.fill();

          const solidCol = huToGray(25, windowWidth, windowCenter);
          ctx.fillStyle = `rgb(${solidCol},${solidCol},${solidCol})`;
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx * 0.56, 0, Math.PI * 2);
          ctx.fill();
        } else if (nod.type === 'Ground-Glass (GGO)') {
          ctx.fillStyle = `rgba(${nodCol},${nodCol},${nodCol},0.72)`;
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgb(${nodCol},${nodCol},${nodCol})`;
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx, 0, Math.PI * 2);
          ctx.fill();
        }

        // Spiculation strands if spiculated
        if (nod.margins === 'Spiculated') {
          ctx.strokeStyle = `rgba(${nodCol},${nodCol},${nodCol},0.7)`;
          ctx.lineWidth = 1;
          for (let s = 0; s < 8; s++) {
            const ang = (s / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(
              nx + Math.cos(ang) * baseRadiusPx * 1.45,
              ny + Math.sin(ang) * baseRadiusPx * 1.45
            );
            ctx.stroke();
          }
        }

        // AI Grad-CAM Heatmap Overlay
        if (overlayMode === 'heatmap' || overlayMode === 'combined') {
          const grad = ctx.createRadialGradient(
            nx,
            ny,
            baseRadiusPx * 0.15,
            nx,
            ny,
            baseRadiusPx * 2.5
          );
          const hot = nod.malignancyRiskPct >= 50;
          grad.addColorStop(
            0,
            hot ? 'rgba(244, 63, 94, 0.72)' : 'rgba(245, 158, 11, 0.62)'
          );
          grad.addColorStop(
            0.45,
            hot ? 'rgba(245, 158, 11, 0.38)' : 'rgba(82, 127, 239, 0.34)'
          );
          grad.addColorStop(1, 'rgba(82, 127, 239, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Segmentation Mask Overlay
        if (overlayMode === 'mask' || overlayMode === 'combined' || segEditActive) {
          // Original AI contour
          ctx.strokeStyle = segEditActive ? '#A69AF5' : isSelected ? '#10B981' : '#527FEF';
          ctx.lineWidth = isSelected ? 1.8 : 1.3;
          if (segEditActive) {
            ctx.setLineDash([4, 3]);
          }
          ctx.beginPath();
          ctx.arc(nx, ny, baseRadiusPx * 1.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Corrected mask contour when editing or already corrected
          const factor = isSelected
            ? correctedRadiusFactor
            : 1 + nod.segmentationOffsetMm / Math.max(4, nod.maxDiameterMm);
          if (segEditActive || Math.abs(factor - 1) > 0.02) {
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(nx, ny, baseRadiusPx * 1.15 * factor, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Brush strokes rendered in manual segmentation mode
        if (segEditActive && isSelected && brushStrokes.length > 0) {
          brushStrokes.forEach((pt) => {
            ctx.fillStyle =
              pt.mode === 'brush'
                ? 'rgba(16, 185, 129, 0.45)'
                : 'rgba(244, 63, 94, 0.45)';
            ctx.beginPath();
            ctx.arc(pt.x * w, pt.y * h, 4.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Nodule tag label
        if (!compact && overlayMode !== 'original') {
          ctx.font = '600 10px Inter, sans-serif';
          ctx.fillStyle = isSelected ? '#F5F7FF' : '#AAB6D3';
          ctx.fillText(
            `${nod.label} (${nod.maxDiameterMm}mm)`,
            nx + baseRadiusPx + 5,
            ny - 4
          );
        }
      }
    });

    // Synchronized Crosshairs
    if (showCrosshairs) {
      let chX = cx;
      let chY = cy;
      if (plane === 'axial') {
        chX = w * (0.12 + crosshairNorm.x * 0.76);
        chY = h * (0.18 + crosshairNorm.y * 0.64);
      } else if (plane === 'coronal') {
        chX = w * (0.14 + crosshairNorm.x * 0.72);
        chY = h * (0.15 + crosshairNorm.z * 0.68);
      } else {
        chX = w * (0.24 + crosshairNorm.y * 0.48);
        chY = h * (0.15 + crosshairNorm.z * 0.68);
      }

      ctx.strokeStyle = 'rgba(82, 127, 239, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(chX, 0);
      ctx.lineTo(chX, h);
      ctx.moveTo(0, chY);
      ctx.lineTo(w, chY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Orientation labels (R / L / A / P / S / I)
    ctx.font = '600 10px JetBrains Mono, monospace';
    ctx.fillStyle = 'rgba(170, 182, 211, 0.75)';
    if (plane === 'axial') {
      ctx.fillText('A', w / 2 - 4, 14);
      ctx.fillText('P', w / 2 - 4, h - 6);
      ctx.fillText('R', 8, h / 2 + 4);
      ctx.fillText('L', w - 16, h / 2 + 4);
    } else if (plane === 'coronal') {
      ctx.fillText('S', w / 2 - 4, 14);
      ctx.fillText('I', w / 2 - 4, h - 6);
      ctx.fillText('R', 8, h / 2 + 4);
      ctx.fillText('L', w - 16, h / 2 + 4);
    } else {
      ctx.fillText('S', w / 2 - 4, 14);
      ctx.fillText('I', w / 2 - 4, h - 6);
      ctx.fillText('A', 8, h / 2 + 4);
      ctx.fillText('P', w - 16, h / 2 + 4);
    }
  }, [
    plane,
    sliceIndex,
    totalSlices,
    nodules,
    selectedNoduleId,
    overlayMode,
    windowWidth,
    windowCenter,
    zoom,
    pan,
    showCrosshairs,
    crosshairNorm,
    segEditActive,
    correctedRadiusFactor,
    brushStrokes,
    normSlice,
    compact,
  ]);

  const toCanvasNormalized = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const worldX = (px - canvas.width / 2 - pan.x) / zoom + canvas.width / 2;
    const worldY = (py - canvas.height / 2 - pan.y) / zoom + canvas.height / 2;
    return {
      x: Math.max(0, Math.min(1, worldX / canvas.width)),
      y: Math.max(0, Math.min(1, worldY / canvas.height)),
      rawX: worldX,
      rawY: worldY,
      w: canvas.width,
      h: canvas.height,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (segEditActive && plane === 'axial' && segTool !== 'none' && onAddBrushStroke) {
      setPaintingSeg(true);
      const pt = toCanvasNormalized(e);
      if (pt) {
        onAddBrushStroke({ x: pt.x, y: pt.y, mode: segTool });
      }
      return;
    }

    // Check if clicked near a nodule to select it
    if (onSelectNodule && plane === 'axial') {
      const pt = toCanvasNormalized(e);
      if (pt) {
        const hit = nodules.find((nod) => {
          const nx = pt.w * (0.12 + nod.coords.x * 0.76);
          const ny = pt.h * (0.18 + nod.coords.y * 0.64);
          return Math.hypot(pt.rawX - nx, pt.rawY - ny) < 18;
        });
        if (hit) {
          onSelectNodule(hit.id);
          return;
        }
      }
    }

    setDraggingPan(true);
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (paintingSeg && segEditActive && plane === 'axial' && segTool !== 'none' && onAddBrushStroke) {
      const pt = toCanvasNormalized(e);
      if (pt) {
        onAddBrushStroke({ x: pt.x, y: pt.y, mode: segTool });
      }
      return;
    }

    if (draggingPan && onPanChange) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      onPanChange({ x: pan.x + dx, y: pan.y + dy });
    }
  };

  const handleMouseUp = () => {
    setDraggingPan(false);
    setPaintingSeg(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!onSliceChange) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? 1 : -1;
    const next = Math.max(0, Math.min(totalSlices - 1, sliceIndex + delta));
    onSliceChange(next);
  };

  return (
    <div className="relative w-full h-full bg-[#050811] rounded-xl overflow-hidden border border-[#527FEF]/25 select-none">
      <canvas
        ref={canvasRef}
        width={420}
        height={340}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`w-full h-full object-contain ${
          segEditActive && plane === 'axial' && segTool !== 'none'
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Top-Left Plane Badge */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none">
        <span className="rounded bg-black/70 border border-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F7FF]">
          {labelBadge || t(`workstation.planes.${plane}`)}
        </span>
        <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono-clinical text-[#AAB6D3]">
          {t('workstation.planes.sliceCounter', {
            current: sliceIndex + 1,
            total: totalSlices,
          })}
        </span>
      </div>

      {/* Bottom-Left Window/Level HUD */}
      {!compact && (
        <div className="absolute bottom-2 left-2 pointer-events-none rounded bg-black/65 px-2 py-0.5 text-[10px] font-mono-clinical text-[#AAB6D3]">
          W:{windowWidth} L:{windowCenter} • {zoom.toFixed(1)}x
        </div>
      )}
    </div>
  );
};
