import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeModality,
  localizePatientName,
  localizeSex,
} from '../../i18n/clinicalLocalization';
import type { UrgencyLevel } from '../../types/clinical';
import { Modal } from '../common/Modal';

interface UploadCTModalProps {
  open: boolean;
  onClose: () => void;
}

export const UploadCTModal: React.FC<UploadCTModalProps> = ({
  open,
  onClose,
}) => {
  const { patients, uploadSimulatedStudy } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PAT-1001');
  const [modality, setModality] = useState('LDCT Chest (Non-Contrast)');
  const [urgency, setUrgency] = useState<UrgencyLevel>('High');
  const [clinicalIndication, setClinicalIndication] = useState(
    t('uploadModal.defaultIndication')
  );
  const [simulatePoorQuality, setSimulatePoorQuality] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = uploadSimulatedStudy({
      patientId,
      modality,
      urgency,
      clinicalIndication,
      simulatePoorQuality,
    });
    onClose();
    if (created) {
      navigate(`/doctor/study/${created.id}/validate`);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('uploadModal.title')}
      subtitle={t('uploadModal.subtitle')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium lc-text-secondary mb-1.5">
            {t('uploadModal.selectPatient')}
          </label>
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2.5 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {localizePatientName(p.name, i18n.language)} ({p.id} • {p.age}
                {t('common.yearsShort')} {localizeSex(p.sex, i18n.language)})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1.5">
              {t('uploadModal.modality')}
            </label>
            <select
              value={modality}
              onChange={(e) => setModality(e.target.value)}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2.5 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
            >
              <option value="LDCT Chest (Non-Contrast)">
                {localizeModality('LDCT Chest (Non-Contrast)', i18n.language)}
              </option>
              <option value="CT Chest w/ IV Contrast">
                {localizeModality('CT Chest w/ IV Contrast', i18n.language)}
              </option>
              <option value="HRCT Thorax (Thin-Slice)">
                {localizeModality('HRCT Thorax (Thin-Slice)', i18n.language)}
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1.5">
              {t('uploadModal.urgency')}
            </label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2.5 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
            >
              <option value="Critical">{t('urgency.Critical')}</option>
              <option value="High">{t('urgency.High')}</option>
              <option value="Routine">{t('urgency.Routine')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium lc-text-secondary mb-1.5">
            {t('uploadModal.indication')}
          </label>
          <textarea
            rows={2}
            value={clinicalIndication}
            onChange={(e) => setClinicalIndication(e.target.value)}
            required
            className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-xl lc-bg-elevated border lc-border p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={simulatePoorQuality}
            onChange={(e) => setSimulatePoorQuality(e.target.checked)}
            className="mt-0.5 rounded accent-[#F43F5E]"
          />
          <div>
            <p className="text-xs font-semibold lc-text-primary">
              {t('uploadModal.poorQualityTitle')}
            </p>
            <p className="text-[11px] lc-text-secondary mt-0.5">
              {t('uploadModal.poorQualityDesc')}
            </p>
          </div>
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border lc-border px-4 py-2 text-xs font-medium lc-text-secondary hover:lc-text-primary"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{t('uploadModal.submit')}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
