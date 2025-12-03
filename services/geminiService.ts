import { GoogleGenAI } from "@google/genai";
import { PatientInfo, DailyReportData, ReportType, ConsultationData } from "../types";

const createClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please select a valid Google Cloud project.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateVeterinaryReport = async (
  patient: PatientInfo,
  data: DailyReportData,
  reportType: ReportType
): Promise<string> => {
  const ai = createClient();
  
  // Format helpers
  const foodOfferedStr = data.foodTypes && data.foodTypes.length > 0 
    ? data.foodTypes.join(", ") 
    : "Não especificado";

  const bloodExamsStr = data.bloodExams && data.bloodExams.length > 0
    ? data.bloodExams.join(", ")
    : "";

  const imagingExamsStr = data.imagingExams && data.imagingExams.length > 0
    ? data.imagingExams.join(", ")
    : "";
    
  const hospitalizationStr = data.hospitalizationRequests && data.hospitalizationRequests.length > 0
    ? data.hospitalizationRequests.join(", ")
    : "";

  let prompt = "";

  if (reportType === 'tutor') {
    // PROMPT PARA TUTOR (WhatsApp)
    prompt = `
      CONTEXTO: Você é um assistente virtual auxiliando um veterinário a escrever um relatório de plantão.
      
      INSTRUÇÃO DE FIDELIDADE: O relatório deve refletir fielmente as opções marcadas. Não generalize se a opção for específica.
      
      DADOS DO VETERINÁRIO:
      - Nome: ${data.vetName || "Veterinário Plantonista"}

      DADOS DO PACIENTE:
      - Nome: ${patient.name}
      - Tutor: ${patient.tutorName}
      - Espécie: ${patient.species}
      - Sexo: ${patient.gender}

      PARÂMETROS CLÍNICOS SELECIONADOS:
      1. Comportamento na Noite: "${data.nightStatus || "Não informado"}"
      2. Estado Geral (Manhã): "${data.generalState || "Não informado"}"
      3. Apetite: "${data.appetite || "Não informado"}"
      4. Alimentos Ofertados/Aceitos: "${foodOfferedStr}"
      5. Ingestão de Água: "${data.waterIntake || "Não informado"}"
      6. Vômito: "${data.vomit || "Não informado"}"
      7. Respiratório: "${data.respiratory || "Não informado"}"
      8. Urina (Cor/Aspecto): "${data.urine || "Não informado"}"
      9. Fezes: "${data.feces || "Não informado"}"
      10. Evolução Clínica (Prognóstico): "${data.evolution || "Não informado"}"
      11. Observações/Medicações: "${data.notes ? data.notes : "VAZIO_IGNORAR"}"

      SOLICITAÇÕES FINANCEIRAS E EXAMES (Se houver):
      - Exames de Sangue: "${bloodExamsStr}"
      - Exames de Imagem: "${imagingExamsStr}"
      - Internamento: "${hospitalizationStr}"

      ESTRUTURA OBRIGATÓRIA DA MENSAGEM:
      
      1. INÍCIO (Copie exatamente): 
         "Bom dia ${patient.tutorName} tudo bem ? Segue o boletim do plantão noturno do ${patient.name}"

      2. CORPO DO TEXTO (Clínico):
         - Transforme os parâmetros em texto corrido, natural e profissional.
         - Use emojis moderados.
         - Mencione sobre vômitos ou alterações respiratórias se houver.
         - Destaque a evolução clínica.
         - REGRA DE OBSERVAÇÕES: Se o campo "Observações/Medicações" acima estiver marcado como "VAZIO_IGNORAR", você está PROIBIDO de escrever frases como "Não houve observações extras" ou "Sem intercorrências". Simplesmente ignore este tópico.

      3. SOLICITAÇÕES/EXAMES (CRÍTICO):
         - SE houver itens listados em Exames de Sangue, Imagem ou Internamento, você deve usar EXATAMENTE esta frase padrão para apresentá-los:
           "A veterinária responsável recomendou a realização do [NOME DO EXAME/SOLICITAÇÃO] hoje. Você autoriza?"
         - Caso haja múltiplos itens, adapte ligeiramente para listar todos, mas mantendo a pergunta de autorização no final. Mantenha os valores visíveis se fornecidos.
         - SE NÃO houver solicitações, não escreva este parágrafo.

      4. FECHAMENTO (Copie exatamente antes da assinatura):
         "Se precisar de mais alguma informação, nos avise, e a veterinária responsável entrará em contato assim que possível."

      5. ASSINATURA:
         "Att, Veterinário(a) ${data.vetName || "Plantonista"}"
    `;
  } else {
    // PROMPT PARA PRONTUÁRIO MÉDICO (SIMPLIFICADO E LIMPO)
    prompt = `
      TAREFA: Preencher ficha clínica veterinária.
      
      IMPORTANTE SOBRE FORMATAÇÃO:
      - NÃO use colchetes [ ] na saída final.
      - NÃO use termos técnicos complexos (ex: Não use "Eupneico", use "Respiração normal". Não use "Êmese", use "Vômito").
      - Use linguagem simples e direta.
      - Se houver termos técnicos entre parênteses nos dados de entrada (ex: "Respiração Normal (Eupneico)"), REMOVA o que está nos parênteses e deixe apenas a parte simples.

      DADOS ENTRADA:
      - Noite: ${data.nightStatus}
      - Geral: ${data.generalState}
      - Apetite: ${data.appetite} (Oferta: ${foodOfferedStr})
      - Água: ${data.waterIntake}
      - Respiratório: ${data.respiratory}
      - Urina: ${data.urine}
      - Fezes: ${data.feces}
      - Vômito: ${data.vomit}
      - Extras: ${data.notes}
      - Exames: ${bloodExamsStr} ${imagingExamsStr} ${hospitalizationStr}

      SAÍDA ESPERADA (Preencha os campos com texto simples, sem colchetes):

      Como passou o período: Resuma "${data.nightStatus}" e "${data.generalState}" em linguagem simples.

      Ficou em pé, andou pela baia ou passeio: Baseado no estado geral (${data.generalState}), diga simplesmente se ficou em pé, andou ou ficou deitado.

      Comeu: ${data.appetite} - Oferta: ${foodOfferedStr}

      Bebeu: ${data.waterIntake}

      Urina: ${data.urine} (Remova termos técnicos se houver)

      Fezes: ${data.feces}

      Vômito: ${data.vomit} (Use "sem vômito" ou descreva o tipo simplesmente)

      Outras informações relevantes: ${data.respiratory ? "Respiratório: " + data.respiratory + ". " : ""} ${data.notes ? data.notes : "Sem observações adicionais."} ${bloodExamsStr || imagingExamsStr || hospitalizationStr ? "| Solicitado: " + bloodExamsStr + " " + imagingExamsStr + " " + hospitalizationStr : ""}

      Contato com o tutor: Boletim enviado via WhatsApp
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        maxOutputTokens: 2000,
        temperature: reportType === 'medical' ? 0.1 : 0.7,
        systemInstruction: "Você é um assistente veterinário profissional. O uso de terminologia médica, descrição de fluidos corporais (sangue, vômito, urina, fezes) e procedimentos clínicos é esperado e autorizado para fins de documentação técnica e comunicação com tutores. Não bloqueie conteúdo clínico.",
        safetySettings: [
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_CIVIC_INTEGRITY', threshold: 'BLOCK_NONE' }
        ]
      }
    });

    if (response.text) {
      return response.text;
    }

    return "Erro: A IA retornou uma resposta vazia.";

  } catch (error: any) {
    console.error("Error generating report:", error);
    throw new Error(error.message || "Erro desconhecido ao gerar relatório.");
  }
};

export const refineVeterinaryReport = async (
  currentReport: string,
  instructions: string
): Promise<string> => {
  const ai = createClient();

  const prompt = `
    TEXTO ATUAL:
    """
    ${currentReport}
    """

    SOLICITAÇÃO DE ALTERAÇÃO:
    "${instructions}"

    TAREFA:
    Reescreva o texto atual aplicando as alterações. Mantenha o tom profissional.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        maxOutputTokens: 2000,
        temperature: 0.7,
        safetySettings: [
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' }
        ]
      }
    });

    return response.text || currentReport;
  } catch (error: any) {
    console.error("Error refining report:", error);
    throw new Error("Não foi possível refinar o relatório.");
  }
};

// --- CONSULTATION AI SERVICES ---

export const generateConsultationSummary = async (data: ConsultationData, type: 'tutor' | 'record'): Promise<string> => {
  const ai = createClient();
  const an = data.anamnesis;
  const pe = data.physicalExam;

  let prompt = "";

  if (type === 'tutor') {
    prompt = `
      Você é um veterinário empático e profissional. Escreva um resumo da consulta para enviar ao tutor ${data.tutorName} pelo WhatsApp.
      
      DADOS DO PACIENTE:
      Nome: ${data.patientName} (${data.species})
      
      RESUMO CLÍNICO:
      - Queixa: ${an.mainComplaint}
      - Alterações encontradas no exame físico: ${pe.mucosa !== 'Normocorada (Rosada)' ? 'Mucosa: ' + pe.mucosa : ''}, ${pe.hydration !== 'Hidratado' ? 'Hidratação: ' + pe.hydration : ''}, ${pe.abdomen !== 'Normotenso/Indolor' ? 'Abdome: ' + pe.abdomen : ''}, ${pe.temp}ºC.
      - Suspeita/Diagnóstico: ${data.diagnosis}
      - Plano/Tratamento: ${data.treatment}
      - Exames solicitados: ${data.requestedExams.join(', ') || 'Nenhum'}
      - Retorno: ${data.returnPlan}

      INSTRUÇÕES:
      1. Use linguagem simples e acolhedora.
      2. Explique brevemente o diagnóstico ou suspeita.
      3. Reforce a importância do tratamento ou exames.
      4. Corrija erros de digitação dos dados fornecidos.
      5. Finalize se colocando à disposição.
    `;
  } else {
    // MEDICAL RECORD - STRICT FORMAT
    prompt = `
      Você é um assistente administrativo veterinário. Formate os dados abaixo EXATAMENTE no modelo solicitado para prontuário médico. Não adicione introduções ou conclusões fora do formato.
      
      DADOS BRUTOS:
      Paciente: ${data.patientName}, ${data.species}, ${data.breed}, ${data.gender}, ${data.neutered === 'Sim' ? 'Castrado' : 'Fértil'}, ${data.age}, ${data.weight}kg.
      Tutor: ${data.tutorName}
      
      ANAMNESE:
      Queixa: ${an.mainComplaint}
      Medicação em casa: ${an.medication}
      Doenças prévias: ${an.diseases}
      Apetite: ${an.appetite} | Comida: ${an.food}
      Água: ${an.water}
      Vômito: ${an.vomit}
      Fezes: ${an.stool}
      Urina: ${an.urine}
      Secreções: ${an.secretions}
      Tosse/Espirro: ${an.cough}
      Vacinas: ${an.vaccines} | Vermífugo: ${an.deworming} | Pulgas: ${an.fleaControl} (Visto: ${an.fleaLastSeen})
      Castrado: ${an.neutered}
      Contactantes: ${an.contacts}
      Acesso rua: ${an.access}
      Outras queixas: ${an.otherComplaints}
      ${data.species === 'Gato' ? `FIV/FeLV: ${an.fivFelv}` : ''}

      EXAME FÍSICO:
      FC: ${pe.fc} | FR: ${pe.fr} | Temp: ${pe.temp}
      Ausculta: ${pe.auscultation}
      TPC: ${pe.tpc}
      Oral: ${pe.oral} | Mucosa: ${pe.mucosa}
      Hidratação: ${pe.hydration}
      Pulso: ${pe.pulse}
      Orelhas: ${pe.ears}
      Olhos: ${pe.eyes}
      Linfonodos: ${pe.lymphNodes}
      Pele/Pêlo: ${pe.skin}
      Abdome: ${pe.abdomen}

      EXTRAS:
      Exames: ${data.requestedExams.join(', ')}
      Suspeita: ${data.diagnosis}
      Tratamento: ${data.treatment}
      Conversa: ${data.conversation}
      Retorno: ${data.returnPlan}

      MODELO DE SAÍDA (Copie e preencha):

      ${data.patientName}, ${data.species}, ${data.breed}, ${data.gender}, ${data.neutered === 'Sim' ? 'Castrado' : 'Fértil'}, ${data.age}, peso ${data.weight}

      tutores presentes nesta consulta: ${data.tutorName}

      Anamnese:
      Queixa principal: ${an.mainComplaint}
      Tutor deu alguma medicação em casa: ${an.medication}
      Que outras doenças já teve: ${an.diseases}
      Apetite: ${an.appetite}
      O que come: ${an.food}
      Ingestão de água: ${an.water}
      Vômito: ${an.vomit}
      Fezes: ${an.stool}
      Urina/micção: ${an.urine}
      Secreção nasal/ocular/outras: ${an.secretions}
      Tosse/espirro/cansaço fácil: ${an.cough}
      Vacinação: ${an.vaccines}
      Vermifugação: ${an.deworming}
      Controle de pulgas e carrapatos: ${an.fleaControl}
      Quando foi a última vez que viu pulgas e carrapatos: ${an.fleaLastSeen}
      Castração: ${an.neutered}
      Tem contactantes (estão saudáveis?): ${an.contacts}
      Tem acesso a rua ou ao portão: ${an.access}

      Outras queixas: ${an.otherComplaints}
      ${data.species === 'Gato' ? `Se for gato tem teste de fiv e felv e quando foi feito: ${an.fivFelv}` : ''}

      Exame físico:

      FC (bpm): ${pe.fc}
      FR (mpm): ${pe.fr}
      Temperatura: ${pe.temp}
      Ascultação: ${pe.auscultation}
      Tempo de preenchimento capilar (seg): ${pe.tpc}
      Cavidade oral: ${pe.oral}
      Mucosa: ${pe.mucosa}
      Hidratação: ${pe.hydration}
      Pulso arterial: ${pe.pulse}
      Orelhas/ouvido: ${pe.ears}
      Globo ocular: ${pe.eyes}
      Linfonodos: ${pe.lymphNodes}
      Pele/Pêlo: ${pe.skin}
      Abdome: ${pe.abdomen}

      Exames socilitados: ${data.requestedExams.join(', ')}

      Suspeitas ou diagnóstico: ${data.diagnosis}

      Tratamento: ${data.treatment}

      Conversa com o proprietário: ${data.conversation}

      Retorno quando e o que é para fazer: ${data.returnPlan}
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        maxOutputTokens: 2000,
        temperature: 0.3
      }
    });

    return response.text || "Erro ao gerar texto.";
  } catch (error: any) {
    console.error("Error generating consultation report:", error);
    return "Erro de conexão com a IA.";
  }
};
