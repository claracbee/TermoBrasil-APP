import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, AlertCircle, CheckCircle2, Lightbulb, Zap, Info } from "lucide-react";
import { getThermalAnalysis } from "../services/geminiService";
import ReactMarkdown from 'react-markdown';

interface Props {
  project: any;
  currentResult: any;
  results: any[];
}

export default function AIAssistantSection({ project, currentResult, results }: Props) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generateAnalysis = async () => {
    setLoading(true);
    try {
      const text = await getThermalAnalysis(project, {
        current: currentResult,
        comparative: results.slice(0, 5)
      });
      setAnalysis(text || "Não foi possível gerar a análise.");
    } catch (error) {
      console.error(error);
      setAnalysis("Erro ao processar análise cognitiva.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-green-200 shadow-lg bg-gradient-to-br from-white to-green-50/30 overflow-hidden">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-green-100 bg-white/50">
        <div className="flex items-center gap-3">
          <div className="bg-brand p-2.5 rounded-xl shadow-sm shadow-green-200">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-slate-800">Assistente Cognitivo TermoBrasil</CardTitle>
            <CardDescription className="text-slate-500">Insights estratégicos e análise técnica personalizada</CardDescription>
          </div>
        </div>
        <Button 
          onClick={generateAnalysis} 
          disabled={loading}
          className="bg-brand hover:bg-green-600 text-white shadow-md transition-all hover:scale-105 active:scale-95 w-full sm:w-auto"
        >
          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Zap className="w-4 h-4 mr-2" />}
          {analysis ? "Atualizar Insights" : "Gerar Análise IA"}
        </Button>
      </CardHeader>
      <CardContent className="pt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-6">
            <div className="relative">
              <Loader2 className="w-16 h-16 animate-spin text-brand" />
              <Sparkles className="w-6 h-6 text-brand absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-slate-700">Interpretando Performance Térmica...</p>
              <p className="text-sm text-slate-400">O motor cognitivo está processando as variáveis do seu projeto.</p>
            </div>
          </div>
        ) : analysis ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="prose prose-slate prose-sm max-w-none">
                <ReactMarkdown
                  components={{
                    h3: ({ children }) => (
                      <div className="flex items-center gap-2 text-brand font-bold text-base mt-6 mb-3 border-b border-green-100 pb-2">
                        <CheckCircle2 className="w-5 h-5" />
                        <h3>{children}</h3>
                      </div>
                    ),
                    h4: ({ children }) => (
                      <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm mt-4 mb-2">
                        <Lightbulb className="w-4 h-4 text-brand" />
                        <h4>{children}</h4>
                      </div>
                    ),
                    p: ({ children }) => <p className="text-slate-600 leading-relaxed mb-4">{children}</p>,
                    ul: ({ children }) => <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 my-4 list-none p-0">{children}</ul>,
                    li: ({ children }) => (
                      <li className="bg-white border border-slate-100 p-3 rounded-lg shadow-sm flex items-start gap-3 hover:border-green-200 transition-colors">
                        <div className="h-1.5 w-1.5 rounded-full bg-brand mt-2 shrink-0" />
                        <span className="text-slate-600 text-xs">{children}</span>
                      </li>
                    ),
                    strong: ({ children }) => <strong className="text-brand font-semibold">{children}</strong>
                  }}
                >
                  {analysis}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 border-2 border-dashed border-green-100 rounded-2xl bg-green-50/10">
            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
              <Sparkles className="w-10 h-10 text-brand opacity-40" />
            </div>
            <p className="text-base font-medium text-slate-500">Pronto para analisar seu projeto</p>
            <p className="text-sm max-w-xs text-center mt-2">Clique no botão para receber recomendações de eficiência e dimensionamento.</p>
          </div>
        )}
        
        <div className="mt-8 flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <Info className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nota de Responsabilidade Técnica</p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Esta análise utiliza inteligência artificial para fornecer insights baseados em modelos simplificados. Os resultados são referenciais e não substituem o projeto de climatização realizado por engenheiro mecânico conforme a NBR 16401. Verifique sempre as condições reais de carga térmica e isolamento do local.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
