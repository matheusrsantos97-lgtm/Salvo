import React, { useState } from 'react';
import { 
  ArrowLeft, 
  User, 
  FileText, 
  Stethoscope, 
  ClipboardList, 
  Sparkles, 
  Copy, 
  Check, 
  MessageCircle,
  FileSpreadsheet
} from 'lucide-react';
import { 
  Species, 
  Gender, 
  ConsultationData, 
  AnamnesisData, 
  PhysicalExamData 
} from '../types';
import { 
  CONSULTATION_EXAM_OPTIONS,
  SIMPLE_OPTIONS, 
  APPETITE_SIMPLE, 
  STOOL_SIMPLE, 
  URINE_SIMPLE, 
  FREQ_OPTIONS, 
  CONTACT_OPTIONS, 
  ACCESS_OPTIONS,
  MUCOSA_OPTIONS,
  HYDRATION_OPTIONS,
  LYMPH_OPTIONS,
  ABDOMEN_OPTIONS
} from '../constants';
import { generateConsultationSummary } from '../services/geminiService';
import { LoadingOverlay } from './LoadingOverlay';

interface ConsultationProps {
  onBack: () => void;
}

const INITIAL_ANAMNESIS: AnamnesisData = {
  mainComplaint: '',
  medication: '',
  diseases: '',
  appetite: '',
  food: '',
  water: '',
  vomit: '',
  stool: '',
  urine: '',
  secretions: '',
  cough: '',
  vaccines: '',
  deworming: '',
  fleaControl: '',
  fleaLastSeen: '',
  neutered: '',
  contacts: '',
  access: '',
  fivFelv: '',
  otherComplaints: ''
};

const INITIAL_PHYSICAL: PhysicalExamData = {
  fc: '',
  fr: '',
  temp: '',
  auscultation: '',
  tpc: '',
  oral: '',
  mucosa: '',
  hydration: '',
  pulse: '',
  ears: '',
  eyes: '',
  lymphNodes: '',
  skin: '',
  abdomen: ''
};

const SUGGESTIONS = {
  breeds: ['SRD', 'Poodle', 'Shih-tzu', 'Bulldog', 'Golden', 'Labrador', 'Yorkshire', 'Pinscher'],
  ages: ['Filhote (<1 ano)', '1 ano', '2 anos', '3 anos', '5 anos', '8 anos', '10+ anos'],
  weights: ['1kg', '5kg', '10kg', '15kg', '20kg', '25kg', '30kg', '40kg+']
};

export const Consultation: React.FC<ConsultationProps> = ({ onBack }) => {
  // --- STATE ---
  const [step, setStep] = useState(1); // 1:Patient, 2:Tutor, 3:Anamnesis, 4:Physical, 5:Exams, 6:Plan
  const [isLoading, setIsLoading] = useState(false);
  
  const [data, setData] = useState<ConsultationData>({
    id: Date.now().toString(),
    date: new Date().toISOString().split('T')[0],
    patientName: '',
    species: Species.DOG,
    breed: '',
    gender: Gender.FEMALE,
    neutered: 'Não',
    age: '',
    weight: '',
    tutorName: '',
    anamnesis: INITIAL_ANAMNESIS,
    physicalExam: INITIAL_PHYSICAL,
    requestedExams: [],
    diagnosis: '',
    treatment: '',
    conversation: '',
    returnPlan: ''
  });

  const [aiResult, setAiResult] = useState({ tutor: '', record: '' });
  const [copied, setCopied] = useState(false);

  // --- HANDLERS ---
  const updateField = (field: keyof ConsultationData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const updateAnamnesis = (field: keyof AnamnesisData, value: string) => {
    setData(prev => ({ ...prev, anamnesis: { ...prev.anamnesis, [field]: value } }));
  };

  const updatePhysical = (field: keyof PhysicalExamData, value: string) => {
    setData(prev => ({ ...prev, physicalExam: { ...prev.physicalExam, [field]: value } }));
  };

  const toggleExam = (exam: string) => {
    setData(prev => {
      const current = prev.requestedExams;
      if (current.includes(exam)) return { ...prev, requestedExams: current.filter(e => e !== exam) };
      return { ...prev, requestedExams: [...current, exam] };
    });
  };

  const generateAI = async (type: 'tutor' | 'record') => {
    setIsLoading(true);
    try {
      const text = await generateConsultationSummary(data, type);
      setAiResult(prev => ({ ...prev, [type]: text }));
    } catch (e) {
      alert("Erro ao gerar texto.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- RENDER HELPERS ---
  
  const QuickPills = ({ options, selected, onSelect }: { options: string[], selected: string, onSelect: (v: string) => void }) => (
    <div className="flex flex-wrap gap-2 mt-2">
      {options.map(opt => (
        <button
          key={opt}
          onClick={() => onSelect(opt)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            selected === opt 
              ? 'bg-vet-brand text-white border-vet-brand' 
              : 'bg-vet-input text-vet-muted border-vet-border hover:border-vet-brand/50'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );

  const SectionTitle = ({ icon: Icon, title }: { icon: any, title: string }) => (
    <div className="flex items-center gap-2 mb-6 border-b border-vet-border pb-3">
      <div className="bg-vet-input p-2 rounded-lg text-vet-brand">
        <Icon className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-bold text-vet-title uppercase tracking-wide">{title}</h2>
    </div>
  );

  return (
    <div className="animate-in fade-in slide-in-from-right-10 duration-500 pb-20">
      {isLoading && <LoadingOverlay />}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="flex items-center gap-2 text-vet-muted hover:text-vet-brand">
          <ArrowLeft className="w-5 h-5" /> Voltar
        </button>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5, 6].map(s => (
            <div key={s} className={`h-2 w-8 rounded-full transition-colors ${step >= s ? 'bg-vet-brand' : 'bg-vet-border'}`} />
          ))}
        </div>
      </div>

      <div className="bg-vet-card border border-vet-border rounded-2xl shadow-xl p-6 max-w-4xl mx-auto">
        
        {/* STEP 1: PATIENT */}
        {step === 1 && (
          <div className="animate-in slide-in-from-right-5">
            <SectionTitle icon={User} title="Dados do Paciente" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div>
                  <label className="text-xs font-bold text-vet-muted uppercase">Nome do Pet</label>
                  <input 
                    value={data.patientName} 
                    onChange={e => updateField('patientName', e.target.value)}
                    className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title focus:border-vet-brand outline-none"
                    placeholder="Nome do animal"
                  />
               </div>
               <div>
                  <label className="text-xs font-bold text-vet-muted uppercase">Espécie</label>
                  <div className="flex gap-2 mt-1">
                     {[Species.DOG, Species.CAT, Species.OTHER].map(s => (
                        <button key={s} onClick={() => updateField('species', s)} className={`flex-1 py-3 rounded-xl border ${data.species === s ? 'bg-vet-brand text-white border-vet-brand' : 'bg-vet-input text-vet-muted border-vet-border'}`}>{s}</button>
                     ))}
                  </div>
               </div>
               
               <div>
                 <label className="text-xs font-bold text-vet-muted uppercase">Raça</label>
                 <input 
                    value={data.breed} 
                    onChange={e => updateField('breed', e.target.value)}
                    className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title outline-none"
                    placeholder="Digite ou selecione"
                  />
                  <QuickPills options={SUGGESTIONS.breeds} selected={data.breed} onSelect={v => updateField('breed', v)} />
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-vet-muted uppercase">Sexo</label>
                    <select 
                      value={data.gender} 
                      onChange={e => updateField('gender', e.target.value)}
                      className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title outline-none"
                    >
                      <option value={Gender.FEMALE}>Fêmea</option>
                      <option value={Gender.MALE}>Macho</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-vet-muted uppercase">Castrado?</label>
                    <div className="flex gap-2 mt-1">
                      {['Sim', 'Não'].map(opt => (
                        <button key={opt} onClick={() => updateField('neutered', opt)} className={`flex-1 py-3 rounded-xl border ${data.neutered === opt ? 'bg-vet-brand text-white border-vet-brand' : 'bg-vet-input text-vet-muted border-vet-border'}`}>{opt}</button>
                      ))}
                    </div>
                  </div>
               </div>

               <div>
                 <label className="text-xs font-bold text-vet-muted uppercase">Idade</label>
                 <input value={data.age} onChange={e => updateField('age', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title outline-none" placeholder="Ex: 5 anos" />
                 <QuickPills options={SUGGESTIONS.ages} selected={data.age} onSelect={v => updateField('age', v)} />
               </div>

               <div>
                 <label className="text-xs font-bold text-vet-muted uppercase">Peso</label>
                 <input value={data.weight} onChange={e => updateField('weight', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title outline-none" placeholder="Ex: 15.5" />
                 <QuickPills options={SUGGESTIONS.weights} selected={data.weight} onSelect={v => updateField('weight', v)} />
               </div>
            </div>
          </div>
        )}

        {/* STEP 2: TUTOR */}
        {step === 2 && (
          <div className="animate-in slide-in-from-right-5">
            <SectionTitle icon={User} title="Dados do Tutor" />
            <div className="space-y-4">
               <div>
                  <label className="text-xs font-bold text-vet-muted uppercase">Nome do Tutor Presente</label>
                  <input 
                    value={data.tutorName} 
                    onChange={e => updateField('tutorName', e.target.value)}
                    className="w-full bg-vet-input border border-vet-border rounded-xl p-4 mt-2 text-lg text-vet-title focus:border-vet-brand outline-none"
                    placeholder="Quem está acompanhando o pet?"
                    autoFocus
                  />
               </div>
            </div>
          </div>
        )}

        {/* STEP 3: ANAMNESIS */}
        {step === 3 && (
          <div className="animate-in slide-in-from-right-5">
            <SectionTitle icon={FileText} title="Anamnese Simplificada" />
            
            <div className="space-y-6">
              {/* Main Complaint - Text Area */}
              <div className="bg-vet-input/50 p-4 rounded-xl border border-vet-border">
                <label className="text-xs font-bold text-vet-brand uppercase mb-2 block">Queixa Principal (Motivo da consulta)</label>
                <textarea 
                  value={data.anamnesis.mainComplaint}
                  onChange={e => updateAnamnesis('mainComplaint', e.target.value)}
                  className="w-full bg-vet-input border border-vet-border rounded-xl p-3 text-vet-title focus:border-vet-brand outline-none h-24 resize-none"
                  placeholder="Descreva o motivo principal..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                 {[
                   { label: 'Deu alguma medicação?', field: 'medication', opts: SIMPLE_OPTIONS },
                   { label: 'Outras doenças prévias?', field: 'diseases', opts: ['Não', 'Sim (Descrever abaixo)', 'Não sabe'] },
                   { label: 'Apetite', field: 'appetite', opts: APPETITE_SIMPLE },
                   { label: 'O que come?', field: 'food', opts: ['Ração Seca', 'Ração Úmida', 'Comida Caseira', 'Petiscos'] },
                   { label: 'Ingestão de Água', field: 'water', opts: ['Normal', 'Aumentada', 'Diminuída', 'Não bebe'] },
                   { label: 'Vômito', field: 'vomit', opts: ['Não', 'Alimentar', 'Biliar', 'Com sangue', 'Espuma'] },
                   { label: 'Fezes', field: 'stool', opts: STOOL_SIMPLE },
                   { label: 'Urina', field: 'urine', opts: URINE_SIMPLE },
                   { label: 'Secreções (Nasal/Ocular)', field: 'secretions', opts: ['Ausente', 'Serosa (Transparente)', 'Mucopurulenta (Verde/Amarelo)', 'Sanguinolenta'] },
                   { label: 'Tosse / Espirro', field: 'cough', opts: ['Ausente', 'Tosse Seca', 'Tosse Produtiva', 'Espirros Frequentes', 'Cansaço Fácil'] },
                   { label: 'Vacinação', field: 'vaccines', opts: FREQ_OPTIONS },
                   { label: 'Vermifugação', field: 'deworming', opts: FREQ_OPTIONS },
                   { label: 'Controle de Pulgas', field: 'fleaControl', opts: FREQ_OPTIONS },
                   { label: 'Viu pulgas recentemente?', field: 'fleaLastSeen', opts: ['Não', 'Sim, hoje', 'Sim, essa semana', 'Sim, mês passado'] },
                   { label: 'Tem contactantes?', field: 'contacts', opts: CONTACT_OPTIONS },
                   { label: 'Acesso à rua?', field: 'access', opts: ACCESS_OPTIONS },
                 ].map((item: any) => (
                   <div key={item.field}>
                     <label className="text-xs font-bold text-vet-muted uppercase">{item.label}</label>
                     <input 
                       value={(data.anamnesis as any)[item.field]} 
                       onChange={e => updateAnamnesis(item.field, e.target.value)}
                       className="w-full bg-vet-input border border-vet-border rounded-lg p-2 mt-1 text-sm text-vet-title outline-none focus:border-vet-brand"
                     />
                     <QuickPills options={item.opts} selected={(data.anamnesis as any)[item.field]} onSelect={v => updateAnamnesis(item.field, v)} />
                   </div>
                 ))}

                 {/* CAT SPECIFIC */}
                 {data.species === Species.CAT && (
                    <div className="md:col-span-2 bg-purple-500/10 p-4 rounded-xl border border-purple-500/30">
                       <label className="text-xs font-bold text-purple-400 uppercase">Teste FIV / FeLV</label>
                       <input 
                         value={data.anamnesis.fivFelv} 
                         onChange={e => updateAnamnesis('fivFelv', e.target.value)}
                         className="w-full bg-vet-input border border-vet-border rounded-lg p-2 mt-1 text-sm text-vet-title outline-none"
                         placeholder="Resultado e Data"
                       />
                       <QuickPills options={['Negativo', 'Positivo FIV', 'Positivo FeLV', 'Nunca testou', 'Não sabe']} selected={data.anamnesis.fivFelv} onSelect={v => updateAnamnesis('fivFelv', v)} />
                    </div>
                 )}
              </div>
              
              <div className="mt-4">
                <label className="text-xs font-bold text-vet-muted uppercase">Outras queixas / Observações</label>
                <input 
                  value={data.anamnesis.otherComplaints}
                  onChange={e => updateAnamnesis('otherComplaints', e.target.value)}
                  className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PHYSICAL EXAM */}
        {step === 4 && (
          <div className="animate-in slide-in-from-right-5">
            <SectionTitle icon={Stethoscope} title="Exame Físico" />
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
               <div>
                  <label className="text-xs font-bold text-vet-brand uppercase">FC (bpm)</label>
                  <input value={data.physicalExam.fc} onChange={e => updatePhysical('fc', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-lg p-2 text-center font-mono font-bold text-vet-title" placeholder="000" />
               </div>
               <div>
                  <label className="text-xs font-bold text-vet-brand uppercase">FR (mpm)</label>
                  <input value={data.physicalExam.fr} onChange={e => updatePhysical('fr', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-lg p-2 text-center font-mono font-bold text-vet-title" placeholder="00" />
               </div>
               <div>
                  <label className="text-xs font-bold text-vet-brand uppercase">Temp (ºC)</label>
                  <input value={data.physicalExam.temp} onChange={e => updatePhysical('temp', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-lg p-2 text-center font-mono font-bold text-vet-title" placeholder="00.0" />
               </div>
               <div>
                  <label className="text-xs font-bold text-vet-brand uppercase">TPC (seg)</label>
                  <input value={data.physicalExam.tpc} onChange={e => updatePhysical('tpc', e.target.value)} className="w-full bg-vet-input border border-vet-border rounded-lg p-2 text-center font-mono font-bold text-vet-title" placeholder="<2" />
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {[
                  { label: 'Mucosa', field: 'mucosa', opts: MUCOSA_OPTIONS },
                  { label: 'Hidratação', field: 'hydration', opts: HYDRATION_OPTIONS },
                  { label: 'Abdome', field: 'abdomen', opts: ABDOMEN_OPTIONS },
                  { label: 'Linfonodos', field: 'lymphNodes', opts: LYMPH_OPTIONS },
                  { label: 'Ausculta Card/Resp', field: 'auscultation', opts: ['Normal', 'Sopro', 'Crepitação', 'Sibilo', 'Abafada'] },
                  { label: 'Cavidade Oral', field: 'oral', opts: ['Normal', 'Tártaro Leve', 'Tártaro Grave', 'Gengivite', 'Úlceras'] },
                  { label: 'Pulso Arterial', field: 'pulse', opts: ['Forte/Cheio', 'Fraco/Filiforme', 'Ausente'] },
                  { label: 'Orelhas / Ouvido', field: 'ears', opts: ['Limpos', 'Sujidade Leve', 'Otite (Secreção)', 'Eritema (Vermelho)'] },
                  { label: 'Globo Ocular', field: 'eyes', opts: ['Normais', 'Secreção', 'Úlcera', 'Catarata'] },
                  { label: 'Pele / Pêlo', field: 'skin', opts: ['Íntegra', 'Alopecia', 'Feridas', 'Ectoparasitas', 'Piodermite'] },
                ].map((item: any) => (
                   <div key={item.field}>
                     <label className="text-xs font-bold text-vet-muted uppercase">{item.label}</label>
                     <input 
                       value={(data.physicalExam as any)[item.field]} 
                       onChange={e => updatePhysical(item.field, e.target.value)}
                       className="w-full bg-vet-input border border-vet-border rounded-lg p-2 mt-1 text-sm text-vet-title outline-none focus:border-vet-brand"
                     />
                     <QuickPills options={item.opts} selected={(data.physicalExam as any)[item.field]} onSelect={v => updatePhysical(item.field, v)} />
                   </div>
                ))}
            </div>
          </div>
        )}

        {/* STEP 5: EXAMS & DIAGNOSIS */}
        {step === 5 && (
           <div className="animate-in slide-in-from-right-5">
             <SectionTitle icon={ClipboardList} title="Exames e Diagnóstico" />
             
             <div className="mb-6">
               <label className="text-xs font-bold text-vet-muted uppercase block mb-2">Exames Solicitados</label>
               <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                 {CONSULTATION_EXAM_OPTIONS.map(exam => (
                   <button
                     key={exam}
                     onClick={() => toggleExam(exam)}
                     className={`text-left px-3 py-2 rounded-lg text-sm border transition-all flex items-center gap-2 ${
                        data.requestedExams.includes(exam) 
                        ? 'bg-vet-brand/20 border-vet-brand text-vet-brand font-bold' 
                        : 'bg-vet-input border-vet-border text-vet-muted hover:bg-vet-border'
                     }`}
                   >
                     <div className={`w-4 h-4 rounded border flex items-center justify-center ${data.requestedExams.includes(exam) ? 'bg-vet-brand border-vet-brand' : 'border-vet-disabled'}`}>
                        {data.requestedExams.includes(exam) && <Check className="w-3 h-3 text-white" />}
                     </div>
                     {exam}
                   </button>
                 ))}
               </div>
             </div>

             <div className="space-y-4">
               <div>
                  <label className="text-xs font-bold text-vet-brand uppercase">Suspeitas ou Diagnóstico</label>
                  <textarea 
                    value={data.diagnosis}
                    onChange={e => updateField('diagnosis', e.target.value)}
                    className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title focus:border-vet-brand outline-none h-20 resize-none"
                    placeholder="Ex: Gastroenterite infecciosa..."
                  />
               </div>
               
               {/* Hidden Treatment Field (Implicit in Record) but useful to have for text gen */}
               <div>
                  <label className="text-xs font-bold text-vet-muted uppercase">Tratamento Instituído / Receita</label>
                  <textarea 
                    value={data.treatment}
                    onChange={e => updateField('treatment', e.target.value)}
                    className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-vet-title focus:border-vet-brand outline-none h-20 resize-none"
                    placeholder="Ex: Dipirona 25mg/kg, Omeprazol..."
                  />
               </div>
             </div>
           </div>
        )}

        {/* STEP 6: PLAN & AI */}
        {step === 6 && (
           <div className="animate-in slide-in-from-right-5">
             <SectionTitle icon={Sparkles} title="Plano e Resumo IA" />
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                   <label className="text-xs font-bold text-vet-muted uppercase">Conversa com Proprietário</label>
                   <textarea 
                     value={data.conversation}
                     onChange={e => updateField('conversation', e.target.value)}
                     className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-sm text-vet-title h-24 resize-none focus:border-vet-brand outline-none"
                     placeholder="Ex: Explicado sobre riscos, custos..."
                   />
                </div>
                <div>
                   <label className="text-xs font-bold text-vet-muted uppercase">Retorno / Orientações</label>
                   <textarea 
                     value={data.returnPlan}
                     onChange={e => updateField('returnPlan', e.target.value)}
                     className="w-full bg-vet-input border border-vet-border rounded-xl p-3 mt-1 text-sm text-vet-title h-24 resize-none focus:border-vet-brand outline-none"
                     placeholder="Ex: Retorno em 48h se houver vômito..."
                   />
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-vet-border">
                {/* TUTOR SUMMARY */}
                <div className="bg-vet-bg p-4 rounded-xl border border-vet-border">
                   <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-vet-brand flex items-center gap-2"><MessageCircle className="w-5 h-5"/> Resumo para Tutor</h3>
                      <button onClick={() => generateAI('tutor')} className="text-xs bg-vet-brand text-white px-3 py-1.5 rounded-lg hover:bg-vet-brand-hover transition-colors">Gerar com IA</button>
                   </div>
                   <textarea 
                      value={aiResult.tutor}
                      onChange={e => setAiResult(prev => ({...prev, tutor: e.target.value}))}
                      className="w-full bg-vet-input border border-vet-border rounded-lg p-3 text-sm h-64 resize-none outline-none focus:border-vet-brand"
                      placeholder="O texto gerado pela IA aparecerá aqui..."
                   />
                   <button onClick={() => copyToClipboard(aiResult.tutor)} className="w-full mt-2 py-2 border border-vet-border rounded-lg text-xs font-bold text-vet-muted hover:bg-vet-input transition-colors flex items-center justify-center gap-2">
                      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />} Copiar
                   </button>
                </div>

                {/* MEDICAL RECORD */}
                <div className="bg-vet-bg p-4 rounded-xl border border-vet-border">
                   <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-vet-info flex items-center gap-2"><FileSpreadsheet className="w-5 h-5"/> Prontuário Médico</h3>
                      <button onClick={() => generateAI('record')} className="text-xs bg-vet-info text-white px-3 py-1.5 rounded-lg hover:bg-blue-600 transition-colors">Gerar com IA</button>
                   </div>
                   <textarea 
                      value={aiResult.record}
                      onChange={e => setAiResult(prev => ({...prev, record: e.target.value}))}
                      className="w-full bg-vet-input border border-vet-border rounded-lg p-3 text-sm h-64 resize-none outline-none focus:border-vet-info font-mono"
                      placeholder="O formato padrão de prontuário aparecerá aqui..."
                   />
                   <button onClick={() => copyToClipboard(aiResult.record)} className="w-full mt-2 py-2 border border-vet-border rounded-lg text-xs font-bold text-vet-muted hover:bg-vet-input transition-colors flex items-center justify-center gap-2">
                      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />} Copiar
                   </button>
                </div>
             </div>
          </div>
        )}

        {/* FOOTER ACTIONS */}
        <div className="mt-8 flex justify-between pt-6 border-t border-vet-border">
           <button 
             onClick={() => setStep(prev => Math.max(1, prev - 1))}
             className={`px-6 py-3 rounded-xl font-bold border ${step === 1 ? 'invisible' : 'bg-vet-input text-vet-muted border-vet-border hover:bg-vet-border'}`}
           >
             Anterior
           </button>
           
           {step < 6 ? (
              <button 
                onClick={() => setStep(prev => Math.min(6, prev + 1))}
                className="px-8 py-3 rounded-xl font-bold bg-vet-brand text-white hover:bg-vet-brand-hover shadow-lg shadow-vet-brand/20 transition-all"
              >
                Próximo
              </button>
           ) : (
             <button 
                onClick={onBack}
                className="px-8 py-3 rounded-xl font-bold bg-vet-success text-white hover:bg-green-600 shadow-lg shadow-green-900/20 transition-all"
             >
               Finalizar Consulta
             </button>
           )}
        </div>

      </div>
    </div>
  );
};
