import React from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';

interface ScheduleProps {
  onBack: () => void;
}

export const Schedule: React.FC<ScheduleProps> = ({ onBack }) => {
  // ID da planilha extraído do link fornecido
  const SHEET_ID = "18KMJ_IjAF1uW3sdOMWWimBawoC2vRS7AY3wumx8_mJk";
  // URL configurada para modo preview (leitura limpa)
  const EMBED_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/preview?widget=true&headers=false&chrome=false`;

  return (
    <div className="animate-in fade-in slide-in-from-right-10 duration-500 h-[calc(100vh-100px)] flex flex-col">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-vet-muted hover:text-vet-brand transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar ao Menu
        </button>

        <a 
          href={`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm text-vet-brand hover:underline"
        >
          Abrir no Google Sheets <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      <div className="bg-vet-card rounded-2xl shadow-xl border border-vet-border overflow-hidden flex-1 flex flex-col">
        <div className="p-4 border-b border-vet-border bg-vet-bg/50">
           <h2 className="text-sm font-bold text-vet-title uppercase tracking-wide">
             Escala de Plantão
           </h2>
        </div>
        
        {/* Container da Planilha */}
        <div className="flex-1 bg-white relative">
          <iframe 
            src={EMBED_URL}
            className="absolute inset-0 w-full h-full border-0"
            title="Escala de Plantão"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
};