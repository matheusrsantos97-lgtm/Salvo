import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Bed, 
  Save, 
  Trash2, 
  Plus, 
  Clock, 
  FileText,
  Syringe,
  CheckCircle2,
  FileDown,
  CalendarDays,
  Calculator,
  X
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Inpatient, Species, Gender, Prescription, Frequency } from '../types';

interface HospitalizationProps {
  onBack: () => void;
}

const STORAGE_KEY = 'animale_inpatients';

const FREQUENCY_OPTIONS: Frequency[] = ['SID', 'BID', 'TID', 'QID', '4/4h', 'Contínuo', 'Se Necessário'];

// --- DRUG LIBRARY CONFIGURATION ---
interface Drug {
  name: string;
  concentration: number; // mg/ml
  defaultDose: number;   // mg/kg
}

const DRUG_LIBRARY: Drug[] = [
  { name: 'Dipirona', concentration: 500, defaultDose: 25 },
  { name: 'Metronidazol', concentration: 5, defaultDose: 12.5 },
  { name: 'Tramadol', concentration: 50, defaultDose: 4 },
  { name: 'Meloxicam 0.2%', concentration: 2, defaultDose: 0.1 },
  { name: 'Meloxicam 2%', concentration: 20, defaultDose: 0.2 },
  { name: 'Cefalotina', concentration: 100, defaultDose: 30 }, // Ex: diluído 1g em 10ml
  { name: 'Enrofloxacina 10%', concentration: 100, defaultDose: 5 },
  { name: 'Dexametasona', concentration: 2, defaultDose: 0.1 },
];

const INITIAL_PRESCRIPTIONS: Prescription[] = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: '',
  dosage: '', // Used as 'Quantidade'
  frequency: '',
  schedule: []
}));

const INITIAL_INPATIENT: Inpatient = {
  id: '',
  name: '',
  species: Species.DOG,
  breed: '',
  gender: Gender.FEMALE,
  age: '',
  weight: '',
  diagnosis: '',
  prescriptions: INITIAL_PRESCRIPTIONS,
  entryDate: ''
};

export const Hospitalization: React.FC<HospitalizationProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'sheet'>('overview');
  const [inpatients, setInpatients] = useState<Inpatient[]>([]);
  
  // Current Editing State
  const [currentInpatient, setCurrentInpatient] = useState<Inpatient>(INITIAL_INPATIENT);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Calculator State
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcRowIndex, setCalcRowIndex] = useState<number | null>(null);
  
  // Changed dose/concentration to strings to handle input typing (dots/commas) better
  const [calcData, setCalcData] = useState({
    drugName: '',
    weight: 0,
    dose: '', 
    concentration: '',
    result: 0
  });

  // Load Data
  useEffect(() => {
    const loaded = localStorage.getItem(STORAGE_KEY);
    if (loaded) {
      try {
        setInpatients(JSON.parse(loaded));
      } catch (e) {
        console.error("Failed to load inpatients", e);
      }
    }
  }, []);

  // Save to LocalStorage whenever inpatients list changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inpatients));
  }, [inpatients]);

  // Update calculator when weight changes or calculator opens
  useEffect(() => {
    if (showCalculator && currentInpatient.weight) {
      // Handle comma/dot in patient weight
      const weightNum = parseFloat(currentInpatient.weight.replace(',', '.'));
      if (!isNaN(weightNum)) {
        setCalcData(prev => ({ ...prev, weight: weightNum }));
      }
    }
  }, [showCalculator, currentInpatient.weight]);

  // Recalculate result whenever inputs change
  useEffect(() => {
    // Helper to parse input strings safely
    const parseInput = (val: string) => {
      if (!val) return 0;
      return parseFloat(val.replace(',', '.')) || 0;
    };

    const doseNum = parseInput(calcData.dose);
    const concNum = parseInput(calcData.concentration);

    if (calcData.weight > 0 && doseNum > 0 && concNum > 0) {
      // Formula: (Weight * Dose) / Concentration
      const vol = (calcData.weight * doseNum) / concNum;
      setCalcData(prev => ({ ...prev, result: vol }));
    } else {
      setCalcData(prev => ({ ...prev, result: 0 }));
    }
  }, [calcData.weight, calcData.dose, calcData.concentration]);

  const handleCreateNew = () => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - (offset*60*1000));
    const formattedDate = localDate.toISOString().split('T')[0];

    setCurrentInpatient({
      ...INITIAL_INPATIENT,
      id: Date.now().toString(),
      entryDate: formattedDate,
      prescriptions: Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: '',
        dosage: '',
        frequency: '',
        schedule: []
      }))
    });
    setActiveTab('sheet');
  };

  const handleEdit = (patient: Inpatient) => {
    const fixedPrescriptions = patient.prescriptions.map(p => ({
      ...p,
      frequency: p.frequency || ''
    }));
    
    const fixedEntryDate = patient.entryDate || new Date().toISOString().split('T')[0];

    setCurrentInpatient({
      ...patient,
      prescriptions: fixedPrescriptions,
      entryDate: fixedEntryDate
    });
    setActiveTab('sheet');
  };

  const handleSaveSheet = () => {
    if (!currentInpatient.name.trim()) {
      alert("Por favor, preencha o nome do paciente.");
      return;
    }

    setInpatients(prev => {
      const exists = prev.find(p => p.id === currentInpatient.id);
      if (exists) {
        return prev.map(p => p.id === currentInpatient.id ? currentInpatient : p);
      }
      return [...prev, currentInpatient];
    });

    setSuccessMsg("Ficha salva com sucesso!");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDeleteSheet = () => {
    if (confirm("Tem certeza que deseja excluir esta ficha de internamento?")) {
      setInpatients(prev => prev.filter(p => p.id !== currentInpatient.id));
      setActiveTab('overview');
    }
  };

  // --- CALCULATOR HANDLERS ---

  const openCalculator = (rowIndex: number) => {
    if (!currentInpatient.weight) {
      alert("Por favor, preencha o PESO do paciente antes de calcular.");
      return;
    }
    setCalcRowIndex(rowIndex);
    setCalcData({
      drugName: '',
      weight: parseFloat(currentInpatient.weight.replace(',', '.')) || 0,
      dose: '',
      concentration: '',
      result: 0
    });
    setShowCalculator(true);
  };

  const selectDrug = (drugName: string) => {
    const drug = DRUG_LIBRARY.find(d => d.name === drugName);
    if (drug) {
      setCalcData(prev => ({
        ...prev,
        drugName: drug.name,
        dose: drug.defaultDose.toString(),
        concentration: drug.concentration.toString()
      }));
    }
  };

  const applyCalculation = () => {
    if (calcRowIndex === null) return;

    const volume = calcData.result.toFixed(2).replace('.', ','); // Ex: "0,50"
    // Format Name: "Dipirona \n (25mg/kg) ([ ] 500mg/ml)"
    const formattedName = `${calcData.drugName}\n(${calcData.dose}mg/kg) ([ ] ${calcData.concentration}mg/ml)`;

    const newPrescriptions = [...currentInpatient.prescriptions];
    newPrescriptions[calcRowIndex] = {
      ...newPrescriptions[calcRowIndex],
      name: formattedName,
      dosage: `${volume}ml`
    };

    setCurrentInpatient(prev => ({ ...prev, prescriptions: newPrescriptions }));
    setShowCalculator(false);
  };

  // --- PDF EXPORT ---
  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const p = currentInpatient;
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;

    const drawHeader = (startY: number) => {
        doc.setLineWidth(0.5);
        doc.setDrawColor(0, 0, 0);
        
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(`FICHA DE INTERNAMENTO`, 14, startY);
        doc.line(14, startY + 2, pageWidth - 14, startY + 2);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9); 
        doc.setFont("helvetica", "normal");

        const infoY = startY + 7;
        
        const drawField = (label: string, value: string, x: number, y: number) => {
          doc.setFont("helvetica", "bold");
          doc.text(label, x, y);
          const labelWidth = doc.getTextWidth(label);
          doc.setFont("helvetica", "bold");
          doc.text(value || "-", x + labelWidth + 2, y);
        };

        drawField("PACIENTE:", p.name.toUpperCase(), 14, infoY);
        drawField("ESPÉCIE:", p.species.toUpperCase(), 80, infoY);
        drawField("RAÇA:", p.breed.toUpperCase(), 120, infoY);
        drawField("SEXO:", p.gender.toUpperCase(), 160, infoY);
        drawField("PESO:", p.weight, 200, infoY);
        drawField("IDADE:", p.age, 240, infoY);
        
        drawField("DIAGNÓSTICO:", p.diagnosis.toUpperCase(), 14, infoY + 5);

        return infoY + 8; // Returns the Y position where the table should start (approx)
    };

    // GENERATE 2-HOUR INTERVALS FOR PDF (00, 02, 04... 22)
    const hours = Array.from({ length: 12 }, (_, i) => (i * 2).toString().padStart(2, '0'));
    
    // Function to calculate rows based on the "Max 10, aim for 2 blanks" logic
    const getCalculatedRows = () => {
        // 1. Filter existing filled meds
        const filled = p.prescriptions.filter(m => m.name.trim() !== '');
        const filledCount = filled.length;
        
        // 2. We want 2 blank spaces for manual entry
        const desiredBlanks = 2;
        const maxRows = 10;
        
        // 3. Logic: Total rows cannot exceed 10.
        //    Blank rows = Min(desiredBlanks, 10 - filledCount)
        const allowedBlanks = Math.max(0, Math.min(desiredBlanks, maxRows - filledCount));
        
        // 4. Construct final array
        const finalRows = [...filled];
        
        // Add calculated blanks
        for (let i = 0; i < allowedBlanks; i++) {
             finalRows.push({ 
                 id: filledCount + i + 1, 
                 name: '', 
                 dosage: '', 
                 frequency: '', 
                 schedule: [] 
             });
        }
        
        return finalRows;
    };

    const calculatedRows = getCalculatedRows();

    const generateTableForDay = (dayOffset: number, startYPos: number): number => {
      let dateStr = "Data não definida";
      if (p.entryDate) {
        const [year, month, day] = p.entryDate.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        date.setDate(date.getDate() + dayOffset);
        dateStr = date.toLocaleDateString('pt-BR');
      }

      const tableBody = calculatedRows.map(med => {
          // If name is empty, it's a blank row for manual entry
          if (!med.name) {
              // 3 Text columns + 12 Time columns
              return ['', '', '', ...Array(12).fill('')];
          }
          return [
            med.name, // Keep raw string with newline
            med.frequency,
            med.dosage,
            ...hours.map(h => med.schedule.includes(parseInt(h)) ? 'CIRCLE' : '')
          ];
      });

      autoTable(doc, {
        startY: startYPos,
        head: [
            // COLSPAN: 3 (Text) + 12 (Hours) = 15
            [{ content: `DATA: ${dateStr}`, colSpan: 15, styles: { halign: 'left', fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' } }],
            ['MEDICAMENTO', 'FREQ.', 'QTD', ...hours]
        ],
        body: tableBody,
        theme: 'grid',
        styles: {
          font: "helvetica",
          fontStyle: 'bold',
          fontSize: 8,
          textColor: [0, 0, 0],
          lineColor: [0, 0, 0],
          lineWidth: 0.2, 
          cellPadding: 1, 
          halign: 'center',
          valign: 'middle',
          minCellHeight: 5
        },
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: 'bold',
          lineWidth: 0.2,
          lineColor: [0, 0, 0]
        },
        columnStyles: {
          0: { cellWidth: 50, halign: 'left' },
          1: { cellWidth: 15 },
          2: { cellWidth: 15 },
        },
        willDrawCell: (data) => {
          // If it's the Name column (0) and body section, we hide default text to draw manually
          if (data.section === 'body' && data.column.index === 0 && data.cell.raw) {
              data.cell.text = []; 
          }
          if (data.section === 'body' && data.column.index > 2 && data.cell.raw === 'CIRCLE') {
             data.cell.text = [];
          }
        },
        didDrawCell: (data) => {
          // Custom Drawing for Medication Name (Col 0)
          if (data.section === 'body' && data.column.index === 0 && data.cell.raw) {
              const text = data.cell.raw as string;
              // Check if it has the format we expect (newline)
              if (text.includes('\n')) {
                  const parts = text.split('\n');
                  const x = data.cell.x + 2;
                  let y = data.cell.y + 3.5; // Start Y

                  // Line 1: Name (Bold, Normal Size)
                  doc.setFont("helvetica", "bold");
                  doc.setFontSize(8);
                  doc.text(parts[0].toUpperCase(), x, y);

                  // Line 2: Details (Normal, Smaller Size)
                  if (parts[1]) {
                      y += 3.5; // Spacing
                      doc.setFont("helvetica", "normal");
                      doc.setFontSize(6); // Smaller font as requested
                      doc.text(parts[1], x, y);
                  }
              } else {
                  // Fallback for manual entries without newlines
                  const x = data.cell.x + 2;
                  const y = data.cell.y + (data.cell.height / 2) + 1;
                  doc.setFont("helvetica", "bold");
                  doc.setFontSize(8);
                  doc.text(text.toUpperCase(), x, y);
              }
          }

          if (data.column.index === 2) {
             const x = data.cell.x + data.cell.width;
             const y = data.cell.y;
             const h = data.cell.height;
             doc.setLineWidth(0.8);
             doc.line(x, y, x, y + h);
          }
          if (data.section === 'body' && data.column.index > 2 && data.cell.raw === 'CIRCLE') {
            const cell = data.cell;
            const x = cell.x + cell.width / 2;
            const y = cell.y + cell.height / 2;
            const r = Math.min(cell.width, cell.height) * 0.25;
            
            // Draw Circle: White fill, Black stroke
            doc.setFillColor(255, 255, 255); 
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.3);
            doc.circle(x, y, r, 'FD');
          }
        }
      });
      
      return (doc as any).lastAutoTable.finalY;
    };

    // --- GENERATION LOGIC ---

    // 1. Draw Day 1
    const day1HeaderY = 12;
    const day1TableStartY = drawHeader(day1HeaderY);
    const day1EndY = generateTableForDay(0, day1TableStartY);

    // 2. Check Space for Day 2
    // We assume Day 2 table height is roughly same as Day 1 table height (calculatedRows is same)
    // Day 1 Table Height = day1EndY - day1TableStartY
    const day1TableHeight = day1EndY - day1TableStartY;
    
    // If we draw Day 2 on same page, we don't draw header. Just the table.
    // Space needed = Gap + Table Height
    const gap = 15;
    const spaceNeededOnSamePage = gap + day1TableHeight;
    const availableSpaceOnPage = pageHeight - day1EndY - 10; // 10mm bottom margin

    if (spaceNeededOnSamePage <= availableSpaceOnPage) {
        // Fits on same page
        // Draw dashed separator
        doc.setDrawColor(150, 150, 150);
        doc.setLineDash([2, 2], 0);
        doc.line(10, day1EndY + 7, pageWidth - 10, day1EndY + 7);
        doc.setLineDash([], 0); 

        // Draw Table 2 directly (no header)
        generateTableForDay(1, day1EndY + 15);
    } else {
        // New Page
        doc.addPage();
        // On new page, we DO draw the header again
        const day2TableStartY = drawHeader(12);
        generateTableForDay(1, day2TableStartY);
    }

    // Page Numbers
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        doc.text(`Página ${i}/${totalPages}`, pageWidth - 20, pageHeight - 5);
    }

    doc.save(`Ficha_Internamento_${p.name.replace(/ /g, '_')}.pdf`);
  };

  const handleInfoChange = (field: keyof Inpatient, value: any) => {
    setCurrentInpatient(prev => ({ ...prev, [field]: value }));
  };

  const handleMedicationChange = (index: number, field: keyof Prescription, value: any) => {
    const newPrescriptions = [...currentInpatient.prescriptions];
    newPrescriptions[index] = { ...newPrescriptions[index], [field]: value };
    setCurrentInpatient(prev => ({ ...prev, prescriptions: newPrescriptions }));
  };

  const toggleScheduleTime = (medIndex: number, hour: number) => {
    const newPrescriptions = [...currentInpatient.prescriptions];
    const med = newPrescriptions[medIndex];
    
    if (med.schedule.includes(hour)) {
      med.schedule = med.schedule.filter(h => h !== hour);
    } else {
      med.schedule = [...med.schedule, hour].sort((a, b) => a - b);
    }
    
    setCurrentInpatient(prev => ({ ...prev, prescriptions: newPrescriptions }));
  };

  const renderTimeGrid = () => {
    // GENERATE 2-HOUR INTERVALS FOR UI (0, 2, 4... 22)
    const hours = Array.from({ length: 12 }, (_, i) => i * 2);

    return (
      <div className="overflow-x-auto border border-vet-border rounded-xl shadow-lg bg-vet-card pb-2">
        <table className="w-full text-sm border-collapse min-w-[1200px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 bg-vet-input border-b border-r border-vet-border p-3 text-left w-[350px] text-xs font-bold text-vet-muted uppercase tracking-wider shadow-[4px_0_10px_rgba(0,0,0,0.2)]">
                Detalhamento do Fármaco
              </th>
              {hours.map(h => (
                <th key={h} className="bg-vet-input border-b border-r border-vet-border p-1 text-center min-w-[30px] text-xs text-vet-muted font-mono">
                  {h.toString().padStart(2, '0')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentInpatient.prescriptions.map((med, index) => (
              <tr key={med.id} className="hover:bg-vet-bg/30 transition-colors">
                <td className="sticky left-0 z-20 bg-vet-card border-b border-r border-vet-border p-3 shadow-[4px_0_10px_rgba(0,0,0,0.2)]">
                  <div className="flex flex-col gap-2">
                    {/* Line 1: Number + Name + Calculator */}
                    <div className="flex items-center gap-2 h-full">
                        <span className="text-xs font-bold text-vet-brand w-4 self-start mt-2">{med.id}.</span>
                        <div className="relative w-full flex items-center gap-1">
                          <textarea 
                              placeholder="Nome do medicamento"
                              value={med.name}
                              onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                              className="bg-vet-input border border-vet-border rounded px-2 py-1.5 text-sm w-full text-vet-text focus:border-vet-brand outline-none placeholder-vet-disabled resize-none"
                              rows={2}
                          />
                          <button 
                            onClick={() => openCalculator(index)}
                            className="p-1.5 bg-vet-input border border-vet-border rounded hover:bg-vet-brand hover:text-white hover:border-vet-brand transition-colors text-vet-muted self-start mt-0.5"
                            title="Calculadora de Doses"
                          >
                            <Calculator className="w-4 h-4" />
                          </button>
                        </div>
                    </div>
                    {/* Line 2: Freq + Dose */}
                    <div className="flex gap-2 pl-6">
                        <select
                          value={med.frequency}
                          onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                          className="bg-vet-input border border-vet-border rounded px-2 py-1 text-xs text-vet-muted focus:border-vet-brand outline-none w-1/2"
                        >
                          <option value="">Freq.</option>
                          {FREQUENCY_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <input 
                            type="text" 
                            placeholder="Qtd (ex: 1ml)"
                            value={med.dosage}
                            onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                            className="bg-vet-input border border-vet-border rounded px-2 py-1 text-xs w-1/2 text-vet-text focus:border-vet-brand outline-none placeholder-vet-disabled"
                        />
                    </div>
                  </div>
                </td>
                {hours.map(h => {
                  const isActive = med.schedule.includes(h);
                  return (
                    <td key={h} className="border-b border-r border-vet-border p-0 text-center relative h-20">
                      <button
                        onClick={() => toggleScheduleTime(index, h)}
                        className={`w-full h-full flex items-center justify-center transition-all group ${
                          isActive 
                            ? 'bg-vet-brand/10' 
                            : 'hover:bg-vet-input'
                        }`}
                        title={med.name ? `${med.name} às ${h}h` : `Horário ${h}h`}
                      >
                         <div className={`w-4 h-4 rounded-full transition-all border ${
                            isActive 
                                ? 'bg-white border-zinc-900 scale-110 shadow-sm' 
                                : 'bg-transparent border-vet-disabled/30 group-hover:border-white/50'
                         }`}></div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-10 duration-500 min-h-screen flex flex-col pb-20 relative">
      
      {/* --- CALCULATOR MODAL --- */}
      {showCalculator && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-vet-card border border-vet-border rounded-2xl shadow-2xl w-full max-w-md animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-vet-border flex justify-between items-center">
              <h3 className="font-bold text-vet-title flex items-center gap-2">
                <Calculator className="w-5 h-5 text-vet-brand" />
                Calculadora de Doses
              </h3>
              <button 
                onClick={() => setShowCalculator(false)}
                className="text-vet-muted hover:text-vet-error transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
               {/* Shortcuts */}
               <div>
                 <label className="text-xs font-bold text-vet-muted uppercase tracking-wider mb-2 block">Selecionar Medicamento</label>
                 <div className="flex flex-wrap gap-2">
                   {DRUG_LIBRARY.map(drug => (
                     <button
                       key={drug.name}
                       onClick={() => selectDrug(drug.name)}
                       className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          calcData.drugName === drug.name 
                          ? 'bg-vet-brand text-white border-vet-brand'
                          : 'bg-vet-input text-vet-muted border-vet-border hover:border-vet-brand/50'
                       }`}
                     >
                       {drug.name}
                     </button>
                   ))}
                 </div>
               </div>

               <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-xs text-vet-muted block mb-1">Peso (kg)</label>
                    <input 
                      type="number"
                      disabled
                      value={calcData.weight}
                      className="w-full bg-vet-bg border border-vet-border rounded p-2 text-vet-disabled text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-vet-muted block mb-1">Dose (mg/kg)</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      value={calcData.dose}
                      onChange={(e) => setCalcData(prev => ({ ...prev, dose: e.target.value }))}
                      className="w-full bg-vet-input border border-vet-border rounded p-2 text-vet-title text-sm outline-none focus:border-vet-brand"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-vet-muted block mb-1">Conc. (mg/ml)</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      value={calcData.concentration}
                      onChange={(e) => setCalcData(prev => ({ ...prev, concentration: e.target.value }))}
                      className="w-full bg-vet-input border border-vet-border rounded p-2 text-vet-title text-sm outline-none focus:border-vet-brand"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-vet-brand font-bold block mb-1">Volume Final (ml)</label>
                    <div className="w-full bg-vet-brand/10 border border-vet-brand rounded p-2 text-vet-brand font-bold text-lg text-center">
                       {calcData.result.toFixed(2)} ml
                    </div>
                  </div>
               </div>

               <div className="bg-vet-bg p-3 rounded-lg text-xs text-vet-muted space-y-1 font-mono">
                  <p>Cálculo: (Peso x Dose) ÷ Concentração</p>
                  <p>({calcData.weight} x {calcData.dose || 0}) ÷ {calcData.concentration || 1} = {calcData.result.toFixed(4)}</p>
                  <div className="pt-2 border-t border-vet-border mt-2">
                    <p className="text-vet-title font-bold mb-1">Preview:</p>
                    <p>{calcData.drugName || 'Nome'}</p>
                    <p className="text-[10px] text-vet-muted">({calcData.dose || 0}mg/kg) ([ ] {calcData.concentration || 0}mg/ml)</p>
                  </div>
               </div>

               <button
                 onClick={applyCalculation}
                 className="w-full bg-vet-brand hover:bg-vet-brand-hover text-white font-bold py-3 rounded-xl shadow-lg transition-transform active:scale-[0.98]"
               >
                 Aplicar na Ficha
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6 shrink-0">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-vet-muted hover:text-vet-brand transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar ao Menu
        </button>
        
        {activeTab === 'sheet' && (
           <div className="flex items-center gap-2">
             {successMsg && (
                <span className="text-vet-success text-sm font-bold animate-in fade-in flex items-center gap-1 mr-2">
                    <CheckCircle2 className="w-4 h-4" /> {successMsg}
                </span>
             )}
             <button 
                onClick={handleExportPDF}
                className="p-2 text-vet-text hover:bg-vet-input rounded-lg transition-colors border border-vet-border flex items-center gap-2 text-sm font-medium"
                title="Baixar PDF de 2 Dias"
             >
                <FileDown className="w-5 h-5 text-vet-brand" />
                <span className="hidden sm:inline">PDF (2 Dias)</span>
             </button>
             <div className="h-6 w-px bg-vet-border mx-1"></div>
             <button 
                onClick={handleDeleteSheet}
                className="p-2 text-vet-error hover:bg-vet-error/10 rounded-lg transition-colors border border-transparent hover:border-vet-error/30"
                title="Excluir Ficha"
             >
                <Trash2 className="w-5 h-5" />
             </button>
             <button 
                onClick={handleSaveSheet}
                className="flex items-center gap-2 bg-vet-brand hover:bg-vet-brand-hover text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-vet-brand/20 transition-all"
             >
                <Save className="w-4 h-4" /> Salvar Ficha
             </button>
           </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-vet-card p-1 rounded-xl border border-vet-border w-fit mb-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'overview' 
              ? 'bg-vet-input text-vet-text shadow-sm ring-1 ring-vet-border' 
              : 'text-vet-muted hover:text-vet-text'
          }`}
        >
          <Bed className="w-4 h-4" />
          Visão Geral
        </button>
        <button
          onClick={() => {
             if (!currentInpatient.id) handleCreateNew();
             setActiveTab('sheet');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'sheet' 
              ? 'bg-vet-brand text-white shadow-md' 
              : 'text-vet-muted hover:text-vet-text'
          }`}
        >
          <FileText className="w-4 h-4" />
          Ficha Internado
        </button>
      </div>

      {/* VIEW: LIST (OVERVIEW) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in slide-in-from-bottom-5">
            {/* Create New Card */}
            <button 
                onClick={handleCreateNew}
                className="flex flex-col items-center justify-center p-8 bg-vet-card border-2 border-dashed border-vet-border rounded-2xl hover:border-vet-brand hover:bg-vet-input/50 transition-all group min-h-[200px]"
            >
                <div className="bg-vet-input p-4 rounded-full mb-3 group-hover:scale-110 transition-transform border border-vet-border">
                    <Plus className="w-6 h-6 text-vet-brand" />
                </div>
                <span className="font-bold text-vet-title">Nova Ficha de Internamento</span>
                <span className="text-xs text-vet-muted mt-1">Clique para iniciar</span>
            </button>

            {/* Existing Inpatients */}
            {inpatients.map(patient => (
                <div 
                    key={patient.id}
                    onClick={() => handleEdit(patient)}
                    className="bg-vet-card border border-vet-border p-6 rounded-2xl shadow-lg hover:border-vet-brand/50 hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Bed className="w-24 h-24 text-vet-brand -rotate-12 transform translate-x-4 -translate-y-4" />
                    </div>
                    
                    <div className="relative z-10">
                        <h3 className="text-xl font-bold text-vet-title mb-1">{patient.name}</h3>
                        <p className="text-sm text-vet-brand font-medium mb-4">{patient.diagnosis || 'Sem diagnóstico definido'}</p>
                        
                        <div className="space-y-2 text-sm text-vet-muted">
                            <div className="flex justify-between">
                                <span>Espécie:</span>
                                <span className="text-vet-text">{patient.species}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Sexo:</span>
                                <span className="text-vet-text">{patient.gender}</span>
                            </div>
                             <div className="flex justify-between">
                                <span>Início:</span>
                                <span className="text-vet-text">
                                    {patient.entryDate ? new Date(patient.entryDate + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-vet-border flex items-center gap-2 text-xs font-bold text-vet-muted uppercase tracking-wider">
                            <Syringe className="w-3 h-3" />
                            {patient.prescriptions.filter(p => p.name).length} Medicação(ões)
                        </div>
                    </div>
                </div>
            ))}
        </div>
      )}

      {/* VIEW: SHEET (EDITOR) */}
      {activeTab === 'sheet' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-5">
            
            {/* 1. Header Information */}
            <div className="bg-vet-card p-6 rounded-2xl border border-vet-border shadow-lg">
                <h3 className="text-sm font-bold text-vet-muted uppercase tracking-wider mb-4 border-b border-vet-border pb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Identificação e Diagnóstico
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Nome do Paciente</label>
                        <input 
                            type="text"
                            value={currentInpatient.name}
                            onChange={(e) => handleInfoChange('name', e.target.value)}
                            className="w-full bg-vet-input border border-vet-border rounded-lg px-4 py-2.5 text-vet-title focus:border-vet-brand outline-none"
                            placeholder="Nome"
                        />
                    </div>
                     <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Afeição Principal (Diagnóstico)</label>
                        <input 
                            type="text"
                            value={currentInpatient.diagnosis}
                            onChange={(e) => handleInfoChange('diagnosis', e.target.value)}
                            className="w-full bg-vet-input border border-vet-border rounded-lg px-4 py-2.5 text-vet-title focus:border-vet-brand outline-none"
                            placeholder="Diagnóstico"
                        />
                    </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                     <div>
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Espécie</label>
                        <select
                          value={currentInpatient.species}
                          onChange={(e) => handleInfoChange('species', e.target.value)}
                          className="w-full bg-vet-input border border-vet-border rounded-lg px-3 py-2.5 text-vet-title focus:border-vet-brand outline-none text-sm"
                        >
                            <option value={Species.DOG}>Cão</option>
                            <option value={Species.CAT}>Gato</option>
                            <option value={Species.OTHER}>Outro</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Raça</label>
                        <input 
                            type="text"
                            value={currentInpatient.breed}
                            onChange={(e) => handleInfoChange('breed', e.target.value)}
                            className="w-full bg-vet-input border border-vet-border rounded-lg px-3 py-2.5 text-vet-title focus:border-vet-brand outline-none text-sm"
                            placeholder="Raça"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Sexo</label>
                        <select
                          value={currentInpatient.gender}
                          onChange={(e) => handleInfoChange('gender', e.target.value)}
                          className="w-full bg-vet-input border border-vet-border rounded-lg px-3 py-2.5 text-vet-title focus:border-vet-brand outline-none text-sm"
                        >
                            <option value={Gender.MALE}>Macho</option>
                            <option value={Gender.FEMALE}>Fêmea</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-vet-muted mb-1 ml-1">Idade</label>
                        <input 
                            type="text"
                            value={currentInpatient.age}
                            onChange={(e) => handleInfoChange('age', e.target.value)}
                            className="w-full bg-vet-input border border-vet-border rounded-lg px-3 py-2.5 text-vet-title focus:border-vet-brand outline-none text-sm"
                            placeholder="Ex: 5 anos"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-vet-brand mb-1 ml-1">Peso (kg)</label>
                        <input 
                            type="text"
                            value={currentInpatient.weight}
                            onChange={(e) => handleInfoChange('weight', e.target.value)}
                            className="w-full bg-vet-input border-2 border-vet-border rounded-lg px-3 py-2.5 text-vet-title focus:border-vet-brand outline-none text-sm font-bold"
                            placeholder="Ex: 15.5"
                        />
                    </div>
                </div>

                <div className="mt-4 pt-4 border-t border-vet-border">
                    <label className="block text-xs font-bold text-vet-brand mb-1 ml-1 flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Data de Início (Dia 1 da Ficha)
                    </label>
                    <input 
                        type="date"
                        value={currentInpatient.entryDate || ''}
                        onChange={(e) => handleInfoChange('entryDate', e.target.value)}
                        className="bg-vet-input border border-vet-border rounded-lg px-4 py-2 text-vet-title focus:border-vet-brand outline-none [color-scheme:dark]"
                    />
                    <p className="text-[10px] text-vet-muted mt-1 ml-1">
                        Esta data será usada como referência para gerar o PDF (Dia 1 e Dia 2).
                    </p>
                </div>
            </div>

            {/* 2. Medications Grid */}
            <div className="space-y-4">
                 <div className="flex items-center justify-between">
                     <h3 className="text-sm font-bold text-vet-muted uppercase tracking-wider ml-1 flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Grade de Medicações
                    </h3>
                 </div>
                 
                 {renderTimeGrid()}
                 
                 <p className="text-xs text-vet-muted italic ml-1">
                     * Clique nos círculos para agendar o horário da medicação.
                 </p>
            </div>
        </div>
      )}
    </div>
  );
};