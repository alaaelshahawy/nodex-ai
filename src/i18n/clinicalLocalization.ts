import type { TFunction } from 'i18next';
import type {
  CTStudy,
  Nodule,
  NotificationItem,
  Patient,
  SecondOpinionRequest,
  User,
} from '../types/clinical';

const DOCTOR_NAME_AR: Record<string, string> = {
  'Dr. Elena Vance, MD': 'د. إيلينا فانس',
  'Dr. Marcus Thorne, MD': 'د. ماركوس ثورن',
  'Dr. Priya Nair, MD': 'د. بريا ناير',
  'Dr. H. Kulkarni (Pulmonology)': 'د. هـ. كولكارني (أمراض الصدر)',
  'Dr. L. Bennett (Internal Medicine)': 'د. ل. بينيت (الباطنة)',
  'Dr. S. Patel (Thoracic Oncology)': 'د. س. باتيل (أورام الصدر)',
  'Dr. M. Okafor (Primary Care)': 'د. م. أوكافور (الرعاية الأولية)',
};

const SPECIALTY_AR: Record<string, string> = {
  'Thoracic Radiology & Oncologic Imaging': 'أشعة الصدر والتصوير الورمي',
  'Pulmonary & Interventional Radiology': 'الأشعة الرئوية والتداخلية',
  'Thoracic Oncology Imaging': 'تصوير أورام الصدر',
  'University Medical Research Center': 'المركز الطبي البحثي الجامعي',
};

const PATIENT_NAME_AR: Record<string, string> = {
  'Arthur Pendelton': 'آرثر بندلتون',
  'Sophia Chen': 'صوفيا تشين',
  'Robert Miller': 'روبرت ميلر',
  'Evelyn Harper': 'إيفلين هاربر',
  'David Alvarez': 'ديفيد ألفاريز',
  'Clara Morales': 'كلارا موراليس',
};

const MODALITY_AR: Record<string, string> = {
  'LDCT Chest (Non-Contrast)': 'أشعة مقطعية للصدر منخفضة الجرعة (بدون صبغة)',
  'CT Chest w/ IV Contrast': 'أشعة مقطعية للصدر بالصبغة الوريدية',
  'HRCT Thorax (Thin-Slice)': 'أشعة مقطعية عالية الدقة للصدر',
  'Chest X-Ray / Scout CT': 'أشعة سينية / مسح تمهيدي للصدر',
};

const LOBE_LOCATION_AR: Record<string, string> = {
  'Right Upper Lobe (RUL), Apical-Posterior Segment': 'الفص العلوي الأيمن (RUL)، القطعة القمية الخلفية',
  'Left Lower Lobe (LLL), Superior Segment': 'الفص السفلي الأيسر (LLL)، القطعة العلوية',
  'Left Upper Lobe (LUL), Anterior Segment': 'الفص العلوي الأيسر (LUL)، القطعة الأمامية',
  'Right Middle Lobe (RML), Lateral Segment': 'الفص الأوسط الأيمن (RML)، القطعة الجانبية',
  'Right Lower Lobe (RLL), Posterior Basal Segment': 'الفص السفلي الأيمن (RLL)، القطعة القاعدية الخلفية',
  'Right Lower Lobe (RLL), Lateral Basal Segment': 'الفص السفلي الأيمن (RLL)، القطعة القاعدية الجانبية',
  'Left Lower Lobe (LLL), Anterior Basal Segment': 'الفص السفلي الأيسر (LLL)، القطعة القاعدية الأمامية',
  'Right Middle Lobe (RML), Medial Segment': 'الفص الأوسط الأيمن (RML)، القطعة الإنسية',
  'Right Upper Lobe (RUL), Anterior Segment': 'الفص العلوي الأيمن (RUL)، القطعة الأمامية',
};

const CHECK_LABEL_AR: Record<string, string> = {
  'CT Modality & Protocol': 'نوع الفحص وبروتوكول التصوير',
  'Series Completeness': 'اكتمال سلسلة المقاطع',
  'Image Quality & Motion': 'جودة الصورة وخلوها من الحركة',
  'Orientation & Metadata': 'الاتجاه وبيانات DICOM',
};

const CHECK_DESC_AR: Record<string, string> = {
  'Verify thoracic low-dose CT DICOM modality and lung kernel.': 'التحقق من بروتوكول الأشعة المقطعية للصدر منخفضة الجرعة ومرشح الرئة.',
  'Confirm continuous coverage from lung apices to costophrenic angles.': 'التأكد من التغطية المتصلة من قمم الرئتين حتى الزاويتين الضلعيتين.',
  'Check signal-to-noise ratio and absence of respiratory motion artifacts.': 'فحص نسبة الإشارة إلى الضوضاء وخلو الصور من تشوش التنفس.',
  'Validate patient orientation (HFS) and calibrated Hounsfield Units.': 'التحقق من وضعية المريض ومعايرة وحدات هاونسفيلد (HU).',
  'Verify contrast-enhanced thoracic CT protocol.': 'التحقق من بروتوكول الأشعة المقطعية للصدر بالصبغة.',
  'Verify contiguous slices across full chest.': 'التأكد من تتابع المقاطع عبر الصدر بالكامل.',
  'Verify absence of cardiac/respiratory motion artifacts.': 'التحقق من خلو الصور من تشوش حركة القلب أو التنفس.',
  'Validate DICOM metadata and orientation tags.': 'التحقق من بيانات ووسوم DICOM.',
  'Verify thoracic CT protocol and kernel parameters.': 'التحقق من بروتوكول الأشعة المقطعية ومعاملات المرشح.',
  'Verify full lung volume coverage.': 'التأكد من تغطية كامل حجم الرئتين.',
  'Check motion artifact levels.': 'فحص مستوى تشوش الحركة.',
  'Verify DICOM orientation and pixel spacing.': 'التحقق من اتجاه DICOM وتباعد البكسل.',
  'Verify thin-slice <=1.5 mm thoracic LDCT protocol.': 'التحقق من بروتوكول الشرائح الرفيعة (<= 1.5 مم).',
  'Verify patient orientation and Hounsfield calibration.': 'التحقق من وضعية المريض ومعايرة هاونسفيلد.',
  'Verify LDCT protocol.': 'التحقق من بروتوكول الجرعة المنخفضة.',
  'Confirm full thoracic coverage.': 'تأكيد تغطية الصدر الكاملة.',
  'Verify inspiratory hold.': 'التحقق من حبس النفس أثناء الشهيق.',
  'Verify HU calibration.': 'التحقق من معايرة وحدات HU.',
  'Verify complete chest coverage.': 'التحقق من التغطية الكاملة للصدر.',
  'Verify low motion noise.': 'التحقق من انخفاض تشوش الحركة.',
  'Verify DICOM headers.': 'التحقق من ترويسة ملفات DICOM.',
  'Verify LDCT screening protocol.': 'التحقق من بروتوكول الفحص الوقائي.',
  'Verify contiguous slices.': 'التحقق من اتصال المقاطع.',
  'Verify artifact-free scan.': 'التحقق من خلو الفحص من الشوائب.',
  'Verify metadata.': 'التحقق من البيانات الوصفية.',
  'Verify thoracic protocol.': 'التحقق من بروتوكول الصدر.',
  'Verify slices.': 'التحقق من المقاطع.',
  'Verify quality.': 'التحقق من الجودة.',
  'Verify coverage.': 'التحقق من التغطية.',
  'Verify thin-slice thoracic CT protocol.': 'التحقق من بروتوكول الشرائح الرفيعة للصدر.',
  'Confirm apex-to-base slice coverage.': 'تأكيد تغطية المقاطع من القمة إلى القاعدة.',
  'Verify absence of motion artifact.': 'التحقق من عدم وجود تشوش حركة.',
  'Verify DICOM orientation & calibration.': 'التحقق من اتجاه ومعايرة DICOM.',
};

const NOTIFICATION_AR: Record<string, { title: string; message: string }> = {
  'NOTIF-1': {
    title: 'تنبيه حرج: نمو في حجم العقدة',
    message: 'آرثر بندلتون (STU-2026-8841): ازداد قطر عقدة الفص العلوي الأيمن من 8.2 مم إلى 12.6 مم (+53.7%).',
  },
  'NOTIF-2': {
    title: 'فشل التحقق الفني — يتطلب إجراءً',
    message: 'روبرت ميلر (STU-2026-8860): نقص في تغطية المقاطع (142 مقطعاً) وتشوش حركة واضح.',
  },
  'NOTIF-3': {
    title: 'تقرير بانتظار الاعتماد النهائي',
    message: 'ديفيد ألفاريز (STU-2026-8832): مسودة التقرير المراجعة جاهزة لتوقيعك الرقمي.',
  },
  'NOTIF-4': {
    title: 'تم رفع دراسة أشعة مقطعية جديدة',
    message: 'إيفلين هاربر (STU-2026-8849): أُضيفت أشعة الصدر بالصبغة إلى قائمة المراجعة الحرجة.',
  },
  'NOTIF-5': {
    title: 'تقرير الأشعة الخاص بك جاهز',
    message: 'اعتمدت د. إيلينا فانس وأرسلت تقرير الفحص السنوي للأشعة المقطعية للصدر.',
  },
  'NOTIF-6': {
    title: 'تم استلام فحصك وهو قيد المراجعة',
    message: 'تم استلام الأشعة المقطعية للصدر بتاريخ 26 نوفمبر 2026 وتجري مراجعتها حالياً من قبل أخصائي الأشعة.',
  },
};

export function localizeDoctorName(name: string, lang: string): string {
  if (lang !== 'ar') return name;
  return DOCTOR_NAME_AR[name] ?? name;
}

export function localizeSpecialty(text: string | undefined, lang: string): string {
  if (!text) return '';
  if (lang !== 'ar') return text;
  return SPECIALTY_AR[text] ?? text;
}

export function localizePatientName(name: string, lang: string): string {
  if (lang !== 'ar') return name;
  return PATIENT_NAME_AR[name] ?? name;
}

export function localizeUser(user: User, lang: string): User {
  if (lang !== 'ar') return user;
  return {
    ...user,
    name:
      user.role === 'doctor'
        ? localizeDoctorName(user.name, lang)
        : localizePatientName(user.name, lang),
    specialty: localizeSpecialty(user.specialty, lang),
    institution: localizeSpecialty(user.institution, lang),
  };
}

export function localizePatient(patient: Patient, lang: string): Patient {
  if (lang !== 'ar') return patient;
  return {
    ...patient,
    name: localizePatientName(patient.name, lang),
    primaryPhysician: localizeDoctorName(patient.primaryPhysician, lang),
  };
}

export function localizeModality(modality: string, lang: string): string {
  if (lang !== 'ar') return modality;
  return MODALITY_AR[modality] ?? modality;
}

export function localizeNodule(nodule: Nodule, lang: string): Nodule {
  if (lang !== 'ar') return nodule;
  return {
    ...nodule,
    location: LOBE_LOCATION_AR[nodule.location] ?? nodule.location,
  };
}

export function localizeStudyCheckLabel(label: string, lang: string): string {
  if (lang !== 'ar') return label;
  return CHECK_LABEL_AR[label] ?? label;
}

export function localizeStudyCheckDesc(desc: string, lang: string): string {
  if (lang !== 'ar') return desc;
  return CHECK_DESC_AR[desc] ?? desc;
}

export function localizeStudy(study: CTStudy, lang: string): CTStudy {
  if (lang !== 'ar') return study;
  return {
    ...study,
    patientName: localizePatientName(study.patientName, lang),
    assignedDoctorName: localizeDoctorName(study.assignedDoctorName, lang),
    modality: localizeModality(study.modality, lang),
  };
}

export function localizeNotification(
  item: NotificationItem,
  lang: string
): NotificationItem {
  if (lang !== 'ar') return item;
  const mapped = NOTIFICATION_AR[item.id];
  if (mapped) {
    return { ...item, title: mapped.title, message: mapped.message };
  }
  return item;
}

export function localizeSecondOpinion(
  req: SecondOpinionRequest,
  lang: string
): SecondOpinionRequest {
  if (lang !== 'ar') return req;
  return {
    ...req,
    patientName: localizePatientName(req.patientName, lang),
    consultantName: localizeDoctorName(req.consultantName, lang),
    consultantSpecialty: localizeSpecialty(req.consultantSpecialty, lang),
    requestedBy: localizeDoctorName(req.requestedBy, lang),
  };
}

export function localizeSex(sex: 'M' | 'F', lang: string): string {
  if (lang !== 'ar') return sex;
  return sex === 'M' ? 'ذكر' : 'أنثى';
}

export function formatRoleLabel(role: 'doctor' | 'patient', t: TFunction): string {
  return role === 'doctor' ? t('common.doctor') : t('common.patient');
}
