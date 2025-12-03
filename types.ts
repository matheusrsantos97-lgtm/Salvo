export enum Species {
  DOG = 'Cão',
  CAT = 'Gato',
  OTHER = 'Outro'
}

export enum Gender {
  MALE = 'Macho',
  FEMALE = 'Fêmea'
}

export type ReportType = 'tutor' | 'medical';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Em um app real, isso seria hash/token
  crmv?: string;
  birthDate?: string;
  phone?: string;
}

export interface PatientInfo {
  name: string;
  tutorName: string;
  species: Species;
  gender: Gender;
}

export type Sentiment = 'positive' | 'negative' | 'neutral';

export interface OptionItem {
  label: string;
  sentiment: Sentiment;
}

export interface DailyReportData {
  vetName: string;
  generalState: string;
  appetite: string;
  foodTypes: string[];
  waterIntake: string;
  urine: string;
  feces: string;
  vomit: string;
  respiratory: string; // Novo campo opcional
  nightStatus: string;
  evolution: string;
  notes: string;
  // Novos campos financeiros/exames
  bloodExams: string[];
  imagingExams: string[];
  hospitalizationRequests: string[];
}

// --- HOSPITALIZATION TYPES ---

export type Frequency = 'SID' | 'BID' | 'TID' | 'QID' | '4/4h' | 'Contínuo' | 'Se Necessário' | '';

export interface Prescription {
  id: number; // 1 to 10
  name: string;
  dosage: string;
  frequency: Frequency;
  schedule: number[]; // Array of hours (0-23)
}

export interface Inpatient {
  id: string;
  name: string;
  species: Species;
  breed: string;
  gender: Gender;
  age: string;
  weight: string;
  diagnosis: string; // Afeição principal
  prescriptions: Prescription[];
  entryDate: string;
  veterinarian?: string;
}

export const INITIAL_PATIENT_INFO: PatientInfo = {
  name: '',
  tutorName: '',
  species: Species.DOG,
  gender: Gender.FEMALE
};

export const INITIAL_REPORT_DATA: DailyReportData = {
  vetName: '',
  generalState: '',
  appetite: '',
  foodTypes: [],
  waterIntake: '',
  urine: '',
  feces: '',
  vomit: '',
  respiratory: '', // Inicialização
  nightStatus: '',
  evolution: '',
  notes: '',
  bloodExams: [],
  imagingExams: [],
  hospitalizationRequests: []
};

// --- CONSULTATION TYPES ---

export interface AnamnesisData {
  mainComplaint: string;
  medication: string;
  diseases: string;
  appetite: string;
  food: string;
  water: string;
  vomit: string;
  stool: string;
  urine: string;
  secretions: string;
  cough: string;
  vaccines: string;
  deworming: string;
  fleaControl: string;
  fleaLastSeen: string;
  neutered: string;
  contacts: string;
  access: string;
  fivFelv: string; // Gatos
  otherComplaints: string;
}

export interface PhysicalExamData {
  fc: string;
  fr: string;
  temp: string;
  auscultation: string;
  tpc: string;
  oral: string;
  mucosa: string;
  hydration: string;
  pulse: string;
  ears: string;
  eyes: string;
  lymphNodes: string;
  skin: string;
  abdomen: string;
}

export interface ConsultationData {
  id: string;
  date: string;
  // Patient
  patientName: string;
  species: Species;
  breed: string;
  gender: Gender;
  neutered: string; // Sim/Não
  age: string;
  weight: string;
  // Tutor
  tutorName: string;
  // Sections
  anamnesis: AnamnesisData;
  physicalExam: PhysicalExamData;
  requestedExams: string[];
  // Plan
  diagnosis: string; // Suspeitas ou diagnóstico
  treatment: string; // Implícito no pedido (ex: receita)
  conversation: string;
  returnPlan: string;
}