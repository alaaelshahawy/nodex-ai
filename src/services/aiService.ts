import type { Nodule, SegmentationCorrection } from '../types/clinical';

/**
 * Simulated Explainable AI (XAI) & Segmentation Pipeline Service.
 * Note: Does NOT perform real medical image inference or retrain models.
 * Corrected masks are stored in local demo state to illustrate a future
 * human-in-the-loop (HITL) model improvement pipeline.
 */
export const aiService = {
  buildSegmentationCorrectionRecord(params: {
    nodule: Nodule;
    doctorName: string;
    reason: string;
    originalRadiusFactor: number;
    correctedRadiusFactor: number;
    brushStrokeCount: number;
  }): SegmentationCorrection {
    const baseRadius = params.nodule.maxDiameterMm / 2;
    const origArea = Math.PI * Math.pow(baseRadius * params.originalRadiusFactor, 2);
    const corrArea = Math.PI * Math.pow(baseRadius * params.correctedRadiusFactor, 2);

    return {
      id: `SEG-HIST-${Date.now().toString().slice(-5)}`,
      noduleId: params.nodule.id,
      noduleLabel: params.nodule.label,
      doctorName: params.doctorName,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      reason:
        params.reason.trim() ||
        'Manual boundary refinement verified by reviewing radiologist.',
      originalRadiusFactor: Number(params.originalRadiusFactor.toFixed(2)),
      correctedRadiusFactor: Number(params.correctedRadiusFactor.toFixed(2)),
      brushStrokeCount: params.brushStrokeCount,
      originalAreaMm2: Number(origArea.toFixed(1)),
      correctedAreaMm2: Number(corrArea.toFixed(1)),
      status: 'Saved for Model Improvement Pipeline',
    };
  },
};
