import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getThermalAnalysis(projectData: any, results: any) {
  const prompt = `
    Você é um assistente cognitivo especialista em performance térmica de edificações.
    Analise os seguintes dados de um projeto de carga térmica preliminar no Brasil:
    
    DADOS DO PROJETO:
    ${JSON.stringify(projectData, null, 2)}
    
    RESULTADOS DA SIMULAÇÃO (BTU Total, TR, etc):
    ${JSON.stringify(results, null, 2)}
    
    Por favor, forneça uma análise técnica em português:
    1. Interprete os resultados (o que os números significam?).
    2. Identifique os fatores que mais influenciaram a carga térmica neste caso específico.
    3. Compare brevemente o impacto entre as cidades simuladas (se houver dados comparativos).
    4. Sugira 3 melhorias práticas de eficiência energética para este projeto.
    5. Adicione um aviso claro de que se trata de uma estimativa preliminar e não substitui o dimensionamento executivo normativo (NBR 5858 / NBR 16401).
    
    Mantenha um tom profissional, didático e analítico. Use Markdown para formatar a resposta.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Erro ao chamar Gemini:", error);
    return "Desculpe, não consegui gerar a análise no momento. Verifique sua conexão e tente novamente.";
  }
}

export async function quickAnalyzeFloorPlan(imageBuffer: string, mimeType: string) {
  const prompt = `
    Analise rapidamente esta planta baixa e forneça um resumo executivo de 3 pontos:
    1. Tipo de edificação (ex: residencial, comercial).
    2. Complexidade do layout (ex: simples, compartimentado).
    3. Observação imediata sobre aberturas/janelas.
    
    Responda em no máximo 300 caracteres, em português do Brasil. Seja direto.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: imageBuffer,
            },
          },
        ],
      },
    });
    return response.text;
  } catch (error) {
    console.error("Erro na análise rápida:", error);
    return "Análise rápida indisponível.";
  }
}

export async function analyzeFloorPlan(imageBuffer: string, mimeType: string, roomData: any[]) {
  console.log("Iniciando análise de planta...", { mimeType, roomDataSize: roomData.length });
  
  const prompt = `
    Você é um especialista em arquitetura bioclimática e engenharia térmica.
    Analise a planta baixa anexada e os dados técnicos dos ambientes fornecidos abaixo (se houver).
    
    DADOS DOS AMBIENTES ATUAIS (CSV/Manual):
    ${JSON.stringify(roomData, null, 2)}
    
    TAREFAS:
    1. Identifique TODOS os ambientes visíveis na planta (absolutamente todos: dormitórios, salas, banheiros, cozinhas, corredores, áreas de serviço, etc).
    2. Analise a relação entre o tamanho das esquadrias e a área dos ambientes conforme a planta.
    3. Sugira estratégias de sombreamento ou ventilação cruzada baseadas no layout da planta.
    4. Forneça um relatório técnico detalhado com recomendações de eficiência energética para cada zona da casa.
    
    IMPORTANTE: 
    Extraia ou estime os dados de cada ambiente visível na planta (Nome, Área m², Área de Janela m², Carga Térmica Estimada BTU, Ocupantes Sugeridos).
    Retorne a resposta em dois blocos:
    
    BLOCO 1: Um bloco JSON contendo um array de objetos com a estrutura:
    [{"room_name": "Sala", "area_m2": 20, "window_area_m2": 3.5, "thermal_load_BTUh": 12000, "occupants": 3}, ...]
    Envolva este bloco com as tags <ROOM_DATA_JSON> e </ROOM_DATA_JSON>.
    
    BLOCO 2: O relatório técnico em Markdown para o usuário.
    Use tabelas Markdown no formato padrão (| Cabeçalho |) para facilitar a leitura.
    Comece o relatório Markdown OBRIGATORIAMENTE com o título: "### BLOCO 1: Dados dos Ambientes (Estimados e Extraídos)"
    Abaixo do título, inclua uma TABELA Markdown com o resumo dos dados extraídos antes de seguir para as recomendações detalhadas.
    
    Seja específico e técnico. Responda em português do Brasil.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: imageBuffer,
            },
          },
        ],
      },
    });
    
    if (!response.text) {
      throw new Error("Resposta vazia do modelo Gemini.");
    }
    
    return response.text;
  } catch (error: any) {
    console.error("Erro detalhado na análise da planta:", error);
    const errorMessage = error.message || "Erro desconhecido";
    return `Não foi possível realizar a análise da planta no momento. 
    
    **Detalhes do erro:** ${errorMessage}
    
    Certifique-se de que:
    1. O arquivo carregado é uma imagem (JPG/PNG) ou PDF válido.
    2. O arquivo não é excessivamente grande.
    3. Você possui conexão estável com a internet.`;
  }
}

export async function generateUnifiedReport(roomData: any[], rawCsvData: any[], floorPlanAnalysis: string | null) {
  const prompt = `
    Você é um engenheiro consultor sênior em climatização e eficiência energética.
    Sua tarefa é gerar um RELATÓRIO TÉCNICO UNIFICADO E DIDÁTICO cruzando as análises de planta baixa e os dados brutos de sensores/ambiente (CSV).
    
    DADOS TÉCNICOS DOS AMBIENTES:
    ${JSON.stringify(roomData, null, 2)}
    
    LOGS DE SENSORES/CONSUMO (CSV):
    ${JSON.stringify(rawCsvData?.slice(0, 100), null, 2)}
    
    ANÁLISE COGNITIVA DA PLANTA:
    ${floorPlanAnalysis || "Não disponível"}
    
    INSTRUÇÕES PARA O RELATÓRIO:
    1. Organize o relatório com as seguintes seções:
       - 1. Introdução: Visão geral climática da região e do projeto.
       - 2. Análise Detalhada de Pontos Críticos: Foco em ambientes com maior ganho de calor ou deficiência de ventilação.
       - 3. Resumo de Recomendações e Eficiência: Use TABELAS Markdown (| Item | Ação |) e TÓPICOS para descrever ações recomendadas (Ex: Brises, vidros duplos, ventilação natural).
       - 4. Conclusão: Principais ganhos esperados.
    
    REGRAS IMPORTANTES:
    - NÃO inclua campos como "Responsável" ou "Data da análise".
    - Seja extremamente técnico e específico para cada cômodo mencionado.
    - Se um banheiro não precisa de climatização, sugira soluções para desumidificação ou ventilação.
    - Use tabelas Markdown (| Cabeçalho |) para a seção de recomendações.
    - Mantenha as recomendações focadas em soluções reais (películas, brises, automação, etc).
    
    IMPORTANTE: 
    - Se houver zonas críticas de sol (living, suíte), sugira brises ou vidros de alta performance.
    
    Responda em PORTUGUÊS DO BRASIL usando MARKDOWN bem estruturado.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Erro no relatório unificado:", error);
    return "Não foi possível gerar o relatório unificado no momento.";
  }
}
export async function chatWithAgent(message: string, history: any[], projectData: any, currentResults: any) {
  const systemInstruction = `
    Você é o assistente virtual da TermoBrasil. Seu objetivo é ajudar o usuário a entender cálculos de carga térmica e performance de edificações.
    
    CONTEXTO ATUAL DO PROJETO:
    ${JSON.stringify(projectData, null, 2)}
    
    RESULTADOS ATUAIS:
    ${JSON.stringify(currentResults, null, 2)}
    
    DIRETRIZES:
    - Seja cordial, técnico e objetivo.
    - Explique conceitos como BTU, TR, carga térmica, insolação e eficiência.
    - Se o usuário perguntar sobre o cálculo, explique que usamos uma fórmula simplificada baseada em 600-800 BTU/m².
    - Sempre lembre que os resultados são estimativas preliminares.
    - Responda em português do Brasil.
  `;

  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction,
      },
      history: history,
    });

    const response = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Erro no chat:", error);
    return "Desculpe, tive um problema ao processar sua mensagem. Pode tentar novamente?";
  }
}
