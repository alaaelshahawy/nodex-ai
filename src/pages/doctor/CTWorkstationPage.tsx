import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Brush,
  CheckCircle2,
  Crosshair,
  Eraser,
  Expand,
  Eye,
  GitCompare,
  History,
  Info,
  Layers,
  Maximize2,
  Microscope,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  LungRADSBadge,
  StatusBadge,
  UrgencyBadge,
} from '../../components/common/Badges';
import {
  WorkflowStepper,
  type WorkflowStepDef,
} from '../../components/common/WorkflowStepper';
import {
  CTSliceCanvas,
  type OverlayMode,
  type SegTool,
} from '../../components/ct/CTSliceCanvas';
import { Lung3DViewer } from '../../components/ct/Lung3DViewer';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeModality,
  localizeNodule,
  localizePatientName,
  localizeSex,
} from '../../i18n/clinicalLocalization';
import type { Nodule, WorkflowStageId } from '../../types/clinical';

type RightTab = 'nodules' | 'xai' | 'compare' | 'segmentation';
type ViewFocus = 'quad' | 'axial' | 'coronal' | 'sagittal' | '3d';

const WINDOW_PRESETS: Record<
  'Lung' | 'Mediastinal' | 'Bone',
  { ww: number; wc: number }
> = {
  Lung: { ww: 1500, wc: -600 },
  Mediastinal: { ww: 400, wc: 40 },
  Bone: { ww: 1500, wc: 300 },
};

export const CTWorkstationPage: React.FC = () => {
  const { studyId } = useParams<{ studyId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const {
    studies,
    workstationPrefs,
    setStudyStage,
    confirmSegmentation,
    saveSegmentationCorrection,
  } = useAppState();

  const study = studies.find((s) => s.id === studyId);
  const priorStudyFull = useMemo(
    () =>
      study?.priorStudy
        ? studies.find((s) => s.id === study.priorStudy?.id)
        : undefined,
    [studies, study]
  );

  const tabParam = searchParams.get('tab');
  const activeTab: RightTab =
    tabParam === 'compare' ||
    tabParam === 'xai' ||
    tabParam === 'segmentation'
      ? tabParam
      : 'nodules';

  const [selectedNoduleId, setSelectedNoduleId] = useState<string | null>(
    study?.nodules[0]?.id ?? null
  );
  const rawSelectedNodule: Nodule | undefined = useMemo(
    () =>
      study?.nodules.find((n) => n.id === selectedNoduleId) ?? study?.nodules[0],
    [study, selectedNoduleId]
  );
  const selectedNodule = rawSelectedNodule
    ? localizeNodule(rawSelectedNodule, i18n.language)
    : undefined;

  const totalSlices = study?.sliceCount ?? 240;
  const [axialSlice, setAxialSlice] = useState<number>(
    rawSelectedNodule?.sliceIndexAxial ?? Math.floor(totalSlices / 2)
  );
  const [coronalSlice, setCoronalSlice] = useState<number>(
    Math.floor((rawSelectedNodule?.coords.y ?? 0.5) * 180)
  );
  const [sagittalSlice, setSagittalSlice] = useState<number>(
    Math.floor((rawSelectedNodule?.coords.x ?? 0.5) * 180)
  );

  const [overlayMode, setOverlayMode] = useState<OverlayMode>(
    workstationPrefs.defaultOverlayMode
  );
  const presetInit = WINDOW_PRESETS[workstationPrefs.defaultWindowPreset];
  const [windowWidth, setWindowWidth] = useState<number>(presetInit.ww);
  const [windowCenter, setWindowCenter] = useState<number>(presetInit.wc);
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showCrosshairs, setShowCrosshairs] = useState<boolean>(
    workstationPrefs.showCrosshairs
  );
  const [viewFocus, setViewFocus] = useState<ViewFocus>('quad');
  const [sidePanelOpen, setSidePanelOpen] = useState<boolean>(true);
  const [cinePlaying, setCinePlaying] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const workstationRef = useRef<HTMLDivElement | null>(null);

  const [segEditMode, setSegEditMode] = useState<boolean>(false);
  const [segTool, setSegTool] = useState<SegTool>('brush');
  const [correctedFactor, setCorrectedFactor] = useState<number>(1.0);
  const [brushStrokes, setBrushStrokes] = useState<
    Array<{ x: number; y: number; mode: 'brush' | 'erase' }>
  >([]);
  const [correctionReason, setCorrectionReason] = useState<string>(
    t('workstation.defaultReason')
  );

  const handleSelectNodule = (noduleId: string) => {
    setSelectedNoduleId(noduleId);
    const nod = study?.nodules.find((n) => n.id === noduleId);
    if (nod) {
      setAxialSlice(nod.sliceIndexAxial);
      setCoronalSlice(Math.round(nod.coords.y * 180));
      setSagittalSlice(Math.round(nod.coords.x * 180));
      setCorrectedFactor(
        1 + nod.segmentationOffsetMm / Math.max(4, nod.maxDiameterMm)
      );
      setBrushStrokes([]);
    }
  };

  useEffect(() => {
    if (!cinePlaying) return;
    const timer = setInterval(() => {
      setAxialSlice((s) => (s + 1) % totalSlices);
    }, 90);
    return () => clearInterval(timer);
  }, [cinePlaying, totalSlices]);

  if (!study) {
    return (
      <div className="max-w-4xl mx-auto lc-bg-card border lc-border rounded-2xl p-8 text-center">
        <p className="text-base font-semibold lc-text-primary">
          {t('common.studyNotFound')}
        </p>
        <button
          type="button"
          onClick={() => navigate('/doctor')}
          className="mt-4 rounded-xl bg-[#527FEF] px-4 py-2 text-xs font-semibold text-white"
        >
          {t('common.backToDashboard')}
        </button>
      </div>
    );
  }

  const patientNameLoc = localizePatientName(study.patientName, i18n.language);

  if (!study.validationCompleted || study.status === 'Awaiting New CT') {
    return (
      <div className="max-w-3xl mx-auto lc-bg-card border border-[#F59E0B]/40 rounded-2xl p-8 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-[#F59E0B] mx-auto" />
        <h2 className="text-lg font-bold lc-text-primary">
          {t('workstation.validationRequiredTitle')}
        </h2>
        <p className="text-sm lc-text-secondary">
          {t('workstation.validationRequiredBody', {
            name: patientNameLoc,
            id: study.id,
          })}
        </p>
        <button
          type="button"
          onClick={() => navigate(`/doctor/study/${study.id}/validate`)}
          className="rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-5 py-2.5 text-xs font-semibold text-white"
        >
          {t('workstation.goToValidation')}
        </button>
      </div>
    );
  }

  const resetView = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
    setWindowWidth(WINDOW_PRESETS.Lung.ww);
    setWindowCenter(WINDOW_PRESETS.Lung.wc);
    setViewFocus('quad');
    if (rawSelectedNodule) {
      setAxialSlice(rawSelectedNodule.sliceIndexAxial);
      setCoronalSlice(Math.round(rawSelectedNodule.coords.y * 180));
      setSagittalSlice(Math.round(rawSelectedNodule.coords.x * 180));
    }
  };

  const toggleFullscreen = async () => {
    if (!workstationRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await workstationRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((f) => !f);
    }
  };

  const switchRightTab = (tab: RightTab) => {
    setSearchParams({ tab });
    if (tab !== 'segmentation') {
      setSegEditMode(false);
    }
  };

  const handleStepClick = (step: WorkflowStepDef) => {
    setStudyStage(study.id, step.id);
    navigate(`/doctor/study/${study.id}/${step.routeSuffix}`);
  };

  const activeStageForStepper: WorkflowStageId =
    activeTab === 'compare'
      ? 'comparison'
      : activeTab === 'xai'
      ? 'xai'
      : activeTab === 'segmentation'
      ? 'segmentation'
      : 'workstation';

  const crosshairNorm = {
    x: sagittalSlice / 180,
    y: coronalSlice / 180,
    z: axialSlice / Math.max(1, totalSlices - 1),
  };

  const handleSaveSegmentation = () => {
    if (!rawSelectedNodule) return;
    saveSegmentationCorrection({
      studyId: study.id,
      noduleId: rawSelectedNodule.id,
      reason: correctionReason,
      originalRadiusFactor: 1.0,
      correctedRadiusFactor: correctedFactor,
      brushStrokeCount: brushStrokes.length,
    });
    setSegEditMode(false);
    setBrushStrokes([]);
  };

  return (
    <div
      ref={workstationRef}
      className={`max-w-[1600px] mx-auto space-y-3 ${
        isFullscreen ? 'p-4 bg-[#0B1020] overflow-y-auto h-screen' : ''
      }`}
    >
      {/* Top Clinical Toolbar */}
      <div className="lc-bg-card border lc-border rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/doctor')}
            className="rounded-xl border lc-border lc-bg-elevated p-2 lc-text-secondary hover:lc-text-primary"
            title={t('common.backToDashboard')}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold lc-text-primary truncate">
                {patientNameLoc}
              </h1>
              <span className="text-xs font-mono-clinical lc-text-muted">
                {study.patientId} • {study.patientAge}
                {t('common.yearsShort')}{' '}
                {localizeSex(study.patientSex, i18n.language)}
              </span>
              <UrgencyBadge urgency={study.urgency} />
              <StatusBadge status={study.status} />
            </div>
            <p className="text-[11px] lc-text-secondary truncate mt-0.5">
              {study.id} • {localizeModality(study.modality, i18n.language)} •{' '}
              {study.sliceCount} {t('common.slices')} ({study.sliceThicknessMm}{' '}
              {t('common.mm')}) • {study.studyDate}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidePanelOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-elevated px-3 py-1.5 text-xs font-medium lc-text-secondary hover:lc-text-primary"
          >
            {sidePanelOpen ? (
              <>
                <PanelRightClose className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {t('workstation.collapsePanel')}
                </span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {t('workstation.expandPanel')}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-elevated px-3 py-1.5 text-xs font-medium lc-text-secondary hover:lc-text-primary"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen
                ? t('workstation.exitFullscreen')
                : t('workstation.fullscreen')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/doctor/study/${study.id}/findings`)}
            className="flex items-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <span>{t('workstation.verifyFindings')}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Workflow Stepper */}
      <WorkflowStepper
        study={study}
        activeStage={activeStageForStepper}
        onSelectStep={handleStepClick}
      />

      {/* Workstation Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left / Center Radiology Viewport Area */}
        <div
          className={`${
            sidePanelOpen ? 'lg:col-span-8' : 'lg:col-span-12'
          } space-y-3`}
        >
          {/* Imaging Controls Strip */}
          <div className="rounded-2xl bg-[#10172A] border border-[#527FEF]/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5F7FF]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] text-[#AAB6D3] me-1 flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-[#527FEF]" />
                {t('workstation.overlayLabel')}
              </span>
              {(
                ['original', 'mask', 'heatmap', 'combined'] as OverlayMode[]
              ).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOverlayMode(id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    overlayMode === id
                      ? 'bg-[#527FEF] text-white'
                      : 'bg-[#1B2542] text-[#AAB6D3] hover:text-white'
                  }`}
                >
                  {t(`workstation.overlays.${id}`)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                Object.keys(WINDOW_PRESETS) as Array<
                  'Lung' | 'Mediastinal' | 'Bone'
                >
              ).map((preset) => {
                const p = WINDOW_PRESETS[preset];
                const active = windowWidth === p.ww && windowCenter === p.wc;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setWindowWidth(p.ww);
                      setWindowCenter(p.wc);
                    }}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#A69AF5]/25 text-[#A69AF5] border border-[#A69AF5]/50'
                        : 'bg-[#1B2542] text-[#AAB6D3] hover:text-white'
                    }`}
                  >
                    {t(`workstation.presets.${preset}`)}
                  </button>
                );
              })}

              <div className="h-4 w-px bg-white/15 mx-1" />

              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(1))))
                }
                className="rounded-lg bg-[#1B2542] p-1.5 text-[#AAB6D3] hover:text-white"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(1))))
                }
                className="rounded-lg bg-[#1B2542] p-1.5 text-[#AAB6D3] hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowCrosshairs((c) => !c)}
                className={`rounded-lg p-1.5 transition-colors ${
                  showCrosshairs
                    ? 'bg-[#527FEF]/25 text-[#527FEF]'
                    : 'bg-[#1B2542] text-[#AAB6D3]'
                }`}
                title="Crosshairs"
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="rounded-lg bg-[#1B2542] px-2 py-1 text-[11px] text-[#AAB6D3] hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                {t('workstation.reset')}
              </button>
            </div>
          </div>

          {/* Keep CT image viewport strictly LTR so radiological R/L anatomical orientations never flip */}
          <div dir="ltr">
            {activeTab === 'compare' && priorStudyFull ? (
              <div className="rounded-2xl bg-[#10172A] border border-[#527FEF]/30 p-3 space-y-3">
                <div
                  dir={i18n.language === 'ar' ? 'rtl' : 'ltr'}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5F7FF]"
                >
                  <div className="flex items-center gap-2">
                    <GitCompare className="h-4 w-4 text-[#A69AF5]" />
                    <span className="font-semibold">
                      {t('workstation.compareTitle')}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#AAB6D3]">
                    {t('workstation.compareSync', {
                      label: selectedNodule?.label ?? 'NOD-01',
                    })}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#AAB6D3] px-1">
                      <span className="font-semibold text-[#F5F7FF]">
                        {t('workstation.priorStudy', {
                          date: priorStudyFull.studyDate,
                        })}
                      </span>
                      <span className="font-mono-clinical">
                        {priorStudyFull.id}
                      </span>
                    </div>
                    <div className="aspect-[4/3]">
                      <CTSliceCanvas
                        plane="axial"
                        sliceIndex={Math.min(
                          axialSlice,
                          priorStudyFull.sliceCount - 1
                        )}
                        totalSlices={priorStudyFull.sliceCount}
                        nodules={priorStudyFull.nodules}
                        selectedNoduleId={priorStudyFull.nodules[0]?.id ?? null}
                        overlayMode={overlayMode}
                        windowWidth={windowWidth}
                        windowCenter={windowCenter}
                        zoom={zoom}
                        pan={pan}
                        showCrosshairs={showCrosshairs}
                        crosshairNorm={crosshairNorm}
                        labelBadge={t('workstation.priorStudy', {
                          date: priorStudyFull.studyDate,
                        })}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#AAB6D3] px-1">
                      <span className="font-semibold text-[#10B981]">
                        {t('workstation.currentStudy', {
                          date: study.studyDate,
                        })}
                      </span>
                      <span className="font-mono-clinical">{study.id}</span>
                    </div>
                    <div className="aspect-[4/3]">
                      <CTSliceCanvas
                        plane="axial"
                        sliceIndex={axialSlice}
                        totalSlices={totalSlices}
                        nodules={study.nodules}
                        selectedNoduleId={selectedNodule?.id ?? null}
                        overlayMode={overlayMode}
                        windowWidth={windowWidth}
                        windowCenter={windowCenter}
                        zoom={zoom}
                        pan={pan}
                        showCrosshairs={showCrosshairs}
                        crosshairNorm={crosshairNorm}
                        onSliceChange={setAxialSlice}
                        onPanChange={setPan}
                        labelBadge={t('workstation.currentStudy', {
                          date: study.studyDate,
                        })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`grid gap-3 ${
                  viewFocus === 'quad'
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1'
                }`}
              >
                {(viewFocus === 'quad' || viewFocus === 'axial') && (
                  <div className="relative aspect-[4/3]">
                    <CTSliceCanvas
                      plane="axial"
                      sliceIndex={axialSlice}
                      totalSlices={totalSlices}
                      nodules={study.nodules}
                      selectedNoduleId={selectedNodule?.id ?? null}
                      overlayMode={overlayMode}
                      windowWidth={windowWidth}
                      windowCenter={windowCenter}
                      zoom={zoom}
                      pan={pan}
                      showCrosshairs={showCrosshairs}
                      crosshairNorm={crosshairNorm}
                      onSliceChange={setAxialSlice}
                      onSelectNodule={handleSelectNodule}
                      onPanChange={setPan}
                      segEditActive={segEditMode}
                      segTool={segTool}
                      correctedRadiusFactor={correctedFactor}
                      brushStrokes={brushStrokes}
                      onAddBrushStroke={(pt) => {
                        setBrushStrokes((prev) => [...prev, pt]);
                        setCorrectedFactor((f) =>
                          pt.mode === 'brush'
                            ? Math.min(1.5, Number((f + 0.015).toFixed(3)))
                            : Math.max(0.65, Number((f - 0.015).toFixed(3)))
                        );
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setViewFocus(viewFocus === 'axial' ? 'quad' : 'axial')
                      }
                      className="absolute top-2 right-2 rounded bg-black/70 hover:bg-[#527FEF]/60 p-1 text-white"
                      title="Expand / Restore"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {(viewFocus === 'quad' || viewFocus === 'coronal') && (
                  <div className="relative aspect-[4/3]">
                    <CTSliceCanvas
                      plane="coronal"
                      sliceIndex={coronalSlice}
                      totalSlices={180}
                      nodules={study.nodules}
                      selectedNoduleId={selectedNodule?.id ?? null}
                      overlayMode={overlayMode}
                      windowWidth={windowWidth}
                      windowCenter={windowCenter}
                      zoom={zoom}
                      pan={pan}
                      showCrosshairs={showCrosshairs}
                      crosshairNorm={crosshairNorm}
                      onSliceChange={setCoronalSlice}
                      onPanChange={setPan}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setViewFocus(
                          viewFocus === 'coronal' ? 'quad' : 'coronal'
                        )
                      }
                      className="absolute top-2 right-2 rounded bg-black/70 hover:bg-[#527FEF]/60 p-1 text-white"
                      title="Expand / Restore"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {(viewFocus === 'quad' || viewFocus === 'sagittal') && (
                  <div className="relative aspect-[4/3]">
                    <CTSliceCanvas
                      plane="sagittal"
                      sliceIndex={sagittalSlice}
                      totalSlices={180}
                      nodules={study.nodules}
                      selectedNoduleId={selectedNodule?.id ?? null}
                      overlayMode={overlayMode}
                      windowWidth={windowWidth}
                      windowCenter={windowCenter}
                      zoom={zoom}
                      pan={pan}
                      showCrosshairs={showCrosshairs}
                      crosshairNorm={crosshairNorm}
                      onSliceChange={setSagittalSlice}
                      onPanChange={setPan}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setViewFocus(
                          viewFocus === 'sagittal' ? 'quad' : 'sagittal'
                        )
                      }
                      className="absolute top-2 right-2 rounded bg-black/70 hover:bg-[#527FEF]/60 p-1 text-white"
                      title="Expand / Restore"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {(viewFocus === 'quad' || viewFocus === '3d') && (
                  <div className="relative aspect-[4/3]">
                    <Lung3DViewer
                      nodules={study.nodules}
                      selectedNoduleId={selectedNodule?.id ?? null}
                      onSelectNodule={handleSelectNodule}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setViewFocus(viewFocus === '3d' ? 'quad' : '3d')
                      }
                      className="absolute top-2 right-2 rounded bg-black/70 hover:bg-[#527FEF]/60 p-1 text-white"
                      title="Expand / Restore"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Slice Navigation & Window/Level Controls */}
          <div className="lc-bg-card border lc-border rounded-2xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-6 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold lc-text-primary flex items-center gap-1.5">
                  {t('workstation.controls.axialNav')}
                  <button
                    type="button"
                    onClick={() => setCinePlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#527FEF]/15 text-[#527FEF] px-2 py-0.5 text-[11px] font-semibold"
                  >
                    {cinePlaying ? (
                      <>
                        <Pause className="h-3 w-3" />{' '}
                        {t('workstation.controls.pause')}
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" />{' '}
                        {t('workstation.controls.play')}
                      </>
                    )}
                  </button>
                </span>
                <span className="font-mono-clinical lc-text-secondary">
                  {axialSlice + 1} / {totalSlices}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={totalSlices - 1}
                value={axialSlice}
                onChange={(e) => setAxialSlice(Number(e.target.value))}
                className="w-full accent-[#527FEF]"
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <div className="flex justify-between text-[11px] lc-text-secondary">
                <span className="flex items-center gap-1">
                  <Sliders className="h-3 w-3" />{' '}
                  {t('workstation.controls.windowWidth')}
                </span>
                <span className="font-mono-clinical">{windowWidth}</span>
              </div>
              <input
                type="range"
                min={200}
                max={2200}
                step={20}
                value={windowWidth}
                onChange={(e) => setWindowWidth(Number(e.target.value))}
                className="w-full accent-[#A69AF5]"
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <div className="flex justify-between text-[11px] lc-text-secondary">
                <span>{t('workstation.controls.windowLevel')}</span>
                <span className="font-mono-clinical">{windowCenter}</span>
              </div>
              <input
                type="range"
                min={-900}
                max={500}
                step={20}
                value={windowCenter}
                onChange={(e) => setWindowCenter(Number(e.target.value))}
                className="w-full accent-[#A69AF5]"
              />
            </div>
          </div>
        </div>

        {/* Right Collapsible Clinical Analysis & XAI Panel */}
        {sidePanelOpen && (
          <div className="lg:col-span-4 lc-bg-card border lc-border rounded-2xl overflow-hidden flex flex-col">
            <div className="grid grid-cols-4 border-b lc-border lc-bg-elevated/60 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => switchRightTab('nodules')}
                className={`py-2.5 px-1.5 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                  activeTab === 'nodules'
                    ? 'border-[#527FEF] text-[#527FEF] bg-[#527FEF]/8'
                    : 'border-transparent lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t('workstation.tabs.nodules')}</span>
              </button>
              <button
                type="button"
                onClick={() => switchRightTab('xai')}
                className={`py-2.5 px-1.5 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                  activeTab === 'xai'
                    ? 'border-[#A69AF5] text-[#A69AF5] bg-[#A69AF5]/8'
                    : 'border-transparent lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <Microscope className="h-3.5 w-3.5" />
                <span>{t('workstation.tabs.xai')}</span>
              </button>
              <button
                type="button"
                onClick={() => switchRightTab('compare')}
                className={`py-2.5 px-1.5 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                  activeTab === 'compare'
                    ? 'border-[#527FEF] text-[#527FEF] bg-[#527FEF]/8'
                    : 'border-transparent lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                <span>{t('workstation.tabs.compare')}</span>
              </button>
              <button
                type="button"
                onClick={() => switchRightTab('segmentation')}
                className={`py-2.5 px-1.5 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                  activeTab === 'segmentation'
                    ? 'border-[#10B981] text-[#10B981] bg-[#10B981]/8'
                    : 'border-transparent lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{t('workstation.tabs.segmentation')}</span>
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[760px] overflow-y-auto">
              {/* Detected Nodules Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider lc-text-muted">
                    {t('workstation.detectedNodules', {
                      count: study.nodules.length,
                    })}
                  </span>
                  {selectedNodule && (
                    <span className="text-[11px] lc-text-secondary">
                      {t('workstation.sliceHash', {
                        num: selectedNodule.sliceIndexAxial + 1,
                      })}
                    </span>
                  )}
                </div>

                {study.nodules.length === 0 ? (
                  <div className="rounded-xl lc-bg-elevated border lc-border p-3 text-xs lc-text-secondary">
                    {t('workstation.noNodules')}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {study.nodules.map((nod) => {
                      const active = nod.id === selectedNodule?.id;
                      return (
                        <button
                          key={nod.id}
                          type="button"
                          onClick={() => handleSelectNodule(nod.id)}
                          className={`w-full text-start rounded-xl border p-2.5 transition-all ${
                            active
                              ? 'border-[#527FEF] bg-[#527FEF]/12'
                              : 'lc-border lc-bg-elevated hover:border-[#527FEF]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold lc-text-primary">
                                {nod.label}
                              </span>
                              <span className="text-[11px] lc-text-secondary">
                                {nod.lobe} • {nod.maxDiameterMm}{' '}
                                {t('common.mm')}
                              </span>
                            </div>
                            <LungRADSBadge category={nod.lungRads} />
                          </div>
                          <div className="flex items-center justify-between mt-1 text-[11px] lc-text-muted">
                            <span>
                              {t(`clinical.noduleType.${nod.type}`)} •{' '}
                              {t(`clinical.margins.${nod.margins}`)}
                            </span>
                            <span
                              className={`font-mono-clinical font-semibold ${
                                nod.malignancyRiskPct >= 50
                                  ? 'text-[#F43F5E]'
                                  : nod.malignancyRiskPct >= 25
                                  ? 'text-[#F59E0B]'
                                  : 'text-[#10B981]'
                              }`}
                            >
                              {t('workstation.riskEstShort', {
                                pct: nod.malignancyRiskPct,
                              })}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* TAB 1: NODULE MEASUREMENTS */}
              {activeTab === 'nodules' && selectedNodule && (
                <div className="space-y-3 pt-2 border-t lc-border">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider lc-text-primary">
                      {t('workstation.quantMeasurements')}
                    </h3>
                    <span className="text-[11px] lc-text-muted">
                      {t('workstation.aiConfidence', {
                        pct: selectedNodule.aiConfidencePct,
                      })}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.maxDiameter')}
                      </span>
                      <p className="text-base font-bold font-mono-clinical lc-text-primary mt-0.5">
                        {selectedNodule.maxDiameterMm} {t('common.mm')}
                      </p>
                    </div>
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.minDiameter')}
                      </span>
                      <p className="text-base font-bold font-mono-clinical lc-text-primary mt-0.5">
                        {selectedNodule.minDiameterMm} {t('common.mm')}
                      </p>
                    </div>
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.volume')}
                      </span>
                      <p className="text-base font-bold font-mono-clinical lc-text-primary mt-0.5">
                        {selectedNodule.volumeMm3} mm³
                      </p>
                    </div>
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.meanDensity')}
                      </span>
                      <p className="text-base font-bold font-mono-clinical lc-text-primary mt-0.5">
                        {selectedNodule.meanDensityHU} {t('common.hu')}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl lc-bg-elevated border lc-border p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="lc-text-muted">
                        {t('workstation.location')}
                      </span>
                      <span className="font-medium lc-text-primary text-end">
                        {selectedNodule.location}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="lc-text-muted">
                        {t('workstation.morphology')}
                      </span>
                      <span className="font-medium lc-text-primary">
                        {t(`clinical.noduleType.${selectedNodule.type}`)} (
                        {t(`clinical.margins.${selectedNodule.margins}`)})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="lc-text-muted">
                        {t('workstation.lungRads')}
                      </span>
                      <LungRADSBadge category={selectedNodule.lungRads} />
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="lc-text-muted">
                        {t('workstation.malignancyRisk')}
                      </span>
                      <span className="font-mono-clinical font-bold text-[#F59E0B]">
                        {t('workstation.researchEst', {
                          pct: selectedNodule.malignancyRiskPct,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => switchRightTab('xai')}
                      className="flex-1 rounded-xl bg-[#A69AF5]/15 hover:bg-[#A69AF5]/25 border border-[#A69AF5]/35 py-2 text-xs font-semibold text-[#A69AF5] transition-colors"
                    >
                      {t('workstation.inspectXai')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchRightTab('segmentation')}
                      className="flex-1 rounded-xl bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/35 py-2 text-xs font-semibold text-[#10B981] transition-colors"
                    >
                      {t('workstation.reviewMask')}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: EXPLAINABLE AI (XAI) */}
              {activeTab === 'xai' && selectedNodule && (
                <div className="space-y-3.5 pt-2 border-t lc-border">
                  <div className="rounded-xl bg-[#A69AF5]/10 border border-[#A69AF5]/30 p-3 text-xs leading-relaxed">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[#A69AF5] flex items-center gap-1.5">
                        <Microscope className="h-3.5 w-3.5" />
                        {t('workstation.xaiHeader')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOverlayMode('combined')}
                        className="text-[11px] underline text-[#527FEF]"
                      >
                        {t('workstation.showHeatmap')}
                      </button>
                    </div>
                    <p className="lc-text-secondary">
                      {selectedNodule.xaiSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.aiConfidenceCard')}
                      </span>
                      <p className="text-base font-bold font-mono-clinical text-[#527FEF] mt-0.5">
                        {selectedNodule.aiConfidencePct}%
                      </p>
                    </div>
                    <div className="rounded-xl lc-bg-elevated border lc-border p-3">
                      <span className="text-[11px] lc-text-muted">
                        {t('workstation.modelUncertainty')}
                      </span>
                      <p
                        className={`text-base font-bold mt-0.5 ${
                          selectedNodule.uncertaintyLevel === 'Low'
                            ? 'text-[#10B981]'
                            : selectedNodule.uncertaintyLevel === 'Moderate'
                            ? 'text-[#F59E0B]'
                            : 'text-[#F43F5E]'
                        }`}
                      >
                        {t(
                          `clinical.uncertainty.${selectedNodule.uncertaintyLevel}`
                        )}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider lc-text-muted mb-1.5">
                      {t('workstation.attentionRegions')}
                    </p>
                    <ul className="space-y-1.5">
                      {selectedNodule.attentionRegions.map((reg, i) => (
                        <li
                          key={i}
                          className="rounded-lg lc-bg-elevated border lc-border px-3 py-1.5 text-xs lc-text-primary flex items-center gap-2"
                        >
                          <span className="h-2 w-2 rounded-full bg-[#F43F5E] shrink-0" />
                          <span>{reg}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider lc-text-muted mb-2">
                      {t('workstation.featureBreakdown')}
                    </p>
                    <div className="space-y-2.5">
                      {selectedNodule.featureContributions.map((fc, i) => {
                        const positive = fc.impact >= 0;
                        const widthPct = Math.min(100, Math.abs(fc.impact) * 1.6);
                        return (
                          <div
                            key={i}
                            className="rounded-xl lc-bg-elevated border lc-border p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold lc-text-primary">
                                {fc.feature}
                              </span>
                              <span
                                className={`font-mono-clinical font-bold ${
                                  positive ? 'text-[#F43F5E]' : 'text-[#10B981]'
                                }`}
                              >
                                {positive ? `+${fc.impact}` : fc.impact}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-black/25 mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  positive ? 'bg-[#F43F5E]' : 'bg-[#10B981]'
                                }`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <p className="text-[11px] lc-text-muted mt-1">
                              {fc.valueText} — {fc.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 p-3 flex items-start gap-2 text-[11px] lc-text-secondary">
                    <Info className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <span>
                      <strong>{t('workstation.decisionSupportTitle')}</strong>{' '}
                      {t('workstation.decisionSupportBody')}
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 3: PREVIOUS CT COMPARISON */}
              {activeTab === 'compare' && (
                <div className="space-y-3.5 pt-2 border-t lc-border">
                  {study.priorStudy && priorStudyFull ? (
                    <>
                      <div className="rounded-xl bg-[#527FEF]/10 border border-[#527FEF]/30 p-3 text-xs">
                        <p className="font-semibold text-[#527FEF]">
                          {t('workstation.priorAvailable', {
                            date: study.priorStudy.studyDate,
                          })}
                        </p>
                        <p className="lc-text-secondary mt-1">
                          {study.priorStudy.summary}
                        </p>
                      </div>

                      {selectedNodule?.priorMetrics ? (
                        <div className="space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold lc-text-primary">
                              {t('workstation.intervalChange', {
                                label: selectedNodule.label,
                              })}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                selectedNodule.priorMetrics.status ===
                                'Interval Growth'
                                  ? 'bg-[#F43F5E]/15 text-[#F43F5E]'
                                  : 'bg-[#10B981]/15 text-[#10B981]'
                              }`}
                            >
                              {t(
                                `clinical.priorStatus.${selectedNodule.priorMetrics.status}`
                              )}
                            </span>
                          </div>

                          <div className="rounded-xl lc-bg-elevated border lc-border p-3 space-y-2">
                            <div className="flex justify-between">
                              <span className="lc-text-muted">
                                {t('workstation.diameter')}
                              </span>
                              <span
                                dir="ltr"
                                className="font-mono-clinical font-semibold lc-text-primary"
                              >
                                {selectedNodule.priorMetrics.maxDiameterMm} mm
                                {' -> '}
                                {selectedNodule.maxDiameterMm} mm (
                                {(
                                  selectedNodule.maxDiameterMm -
                                  selectedNodule.priorMetrics.maxDiameterMm
                                ).toFixed(1)}{' '}
                                mm)
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="lc-text-muted">
                                {t('workstation.volumeLabel')}
                              </span>
                              <span
                                dir="ltr"
                                className="font-mono-clinical font-semibold lc-text-primary"
                              >
                                {selectedNodule.priorMetrics.volumeMm3} mm³
                                {' -> '}
                                {selectedNodule.volumeMm3} mm³
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="lc-text-muted">
                                {t('workstation.densityLabel')}
                              </span>
                              <span
                                dir="ltr"
                                className="font-mono-clinical font-semibold lc-text-primary"
                              >
                                {selectedNodule.priorMetrics.meanDensityHU} HU
                                {' -> '}
                                {selectedNodule.meanDensityHU} HU
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs lc-text-secondary">
                          {t('workstation.selectNodulePrior')}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="rounded-xl lc-bg-elevated border lc-border p-4 text-center space-y-2">
                      <GitCompare className="h-7 w-7 lc-text-muted mx-auto" />
                      <p className="text-xs font-semibold lc-text-primary">
                        {t('workstation.noPriorTitle')}
                      </p>
                      <p className="text-[11px] lc-text-secondary">
                        {t('workstation.noPriorDesc', { name: patientNameLoc })}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: SEGMENTATION REVIEW & MANUAL CORRECTION */}
              {activeTab === 'segmentation' && (
                <div className="space-y-3.5 pt-2 border-t lc-border">
                  {selectedNodule ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold lc-text-primary">
                          {t('workstation.maskReview', {
                            label: selectedNodule.label,
                          })}
                        </span>
                        {selectedNodule.segmentationVerified ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#10B981]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t('status.Verified')}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#F59E0B]">
                            {t('workstation.needsReview')}
                          </span>
                        )}
                      </div>

                      {!segEditMode ? (
                        <div className="space-y-2.5">
                          <p className="text-xs lc-text-secondary leading-relaxed">
                            {t('workstation.maskReviewDesc')}
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                confirmSegmentation(study.id, selectedNodule.id)
                              }
                              className="rounded-xl bg-[#10B981] hover:bg-[#059669] py-2 px-3 text-xs font-semibold text-white transition-colors"
                            >
                              {t('workstation.confirmMask')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSegEditMode(true);
                                setOverlayMode('mask');
                                setViewFocus('axial');
                                setAxialSlice(selectedNodule.sliceIndexAxial);
                              }}
                              className="rounded-xl border border-[#527FEF]/45 bg-[#527FEF]/15 hover:bg-[#527FEF]/25 py-2 px-3 text-xs font-semibold text-[#527FEF] transition-colors"
                            >
                              {t('workstation.editBoundary')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl lc-bg-elevated border border-[#10B981]/40 p-3 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#10B981]">
                              {t('workstation.manualSegActive')}
                            </span>
                            <span className="text-[10px] lc-text-muted">
                              {t('workstation.paintOnAxial')}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setSegTool('brush')}
                              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold border ${
                                segTool === 'brush'
                                  ? 'bg-[#10B981] text-white border-[#10B981]'
                                  : 'lc-bg-input lc-border lc-text-secondary'
                              }`}
                            >
                              <Brush className="h-3.5 w-3.5" />
                              {t('workstation.brushExpand')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSegTool('erase')}
                              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold border ${
                                segTool === 'erase'
                                  ? 'bg-[#F43F5E] text-white border-[#F43F5E]'
                                  : 'lc-bg-input lc-border lc-text-secondary'
                              }`}
                            >
                              <Eraser className="h-3.5 w-3.5" />
                              {t('workstation.eraseTrim')}
                            </button>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] lc-text-secondary mb-1">
                              <span>{t('workstation.boundaryFactor')}</span>
                              <span className="font-mono-clinical">
                                {correctedFactor.toFixed(2)}x
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.65}
                              max={1.5}
                              step={0.05}
                              value={correctedFactor}
                              onChange={(e) =>
                                setCorrectedFactor(Number(e.target.value))
                              }
                              className="w-full accent-[#10B981]"
                            />
                            <div className="flex justify-between text-[10px] lc-text-muted mt-1">
                              <span className="text-[#A69AF5]">
                                {t('workstation.origMaskLegend')}
                              </span>
                              <span className="text-[#10B981]">
                                {t('workstation.corrMaskLegend')}
                              </span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] lc-text-secondary mb-1">
                              {t('workstation.reasonLabel')}
                            </label>
                            <input
                              type="text"
                              value={correctionReason}
                              onChange={(e) =>
                                setCorrectionReason(e.target.value)
                              }
                              className="w-full rounded-lg lc-bg-input border lc-border px-2.5 py-1.5 text-xs lc-text-primary"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleSaveSegmentation}
                              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] py-2 text-xs font-semibold text-white"
                            >
                              <Save className="h-3.5 w-3.5" />
                              {t('workstation.saveCorrectedMask')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSegEditMode(false);
                                setBrushStrokes([]);
                              }}
                              className="rounded-xl border lc-border px-3 py-2 text-xs lc-text-secondary"
                            >
                              {t('common.cancel')}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Segmentation Correction History */}
                      <div className="pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider lc-text-muted mb-2 flex items-center gap-1.5">
                          <History className="h-3.5 w-3.5" />
                          {t('workstation.correctionHistory', {
                            count: study.segmentationHistory.length,
                          })}
                        </p>
                        {study.segmentationHistory.length === 0 ? (
                          <p className="text-[11px] lc-text-muted">
                            {t('workstation.noCorrectionHistory')}
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {study.segmentationHistory.map((h) => (
                              <div
                                key={h.id}
                                className="rounded-xl lc-bg-elevated border lc-border p-2.5 text-[11px] space-y-1"
                              >
                                <div className="flex items-center justify-between font-semibold lc-text-primary">
                                  <span>
                                    {h.noduleLabel} • {h.doctorName}
                                  </span>
                                  <span className="font-mono-clinical lc-text-muted">
                                    {h.timestamp}
                                  </span>
                                </div>
                                <p className="lc-text-secondary">{h.reason}</p>
                                <div className="flex items-center justify-between text-[10px] lc-text-muted">
                                  <span dir="ltr">
                                    {h.originalAreaMm2} -&gt;{' '}
                                    {h.correctedAreaMm2} mm²
                                  </span>
                                  <span className="text-[#A69AF5]">
                                    {h.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs lc-text-secondary">
                      {t('workstation.noSegNodules')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
