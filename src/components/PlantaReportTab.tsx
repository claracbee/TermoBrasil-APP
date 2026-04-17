import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, FileText, Download, Lightbulb, CheckCircle2, AlertCircle, TrendingUp } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { generateUnifiedReport } from '../services/geminiService';
import { RoomData } from '../types';

interface Props {
  roomData: RoomData[];
  rawCsvData: any[];
  floorPlanAnalysis: string | null;
  unifiedReport: string | null;
  setUnifiedReport: (report: string | null) => void;
}

export default function PlantaReportTab({ 
  roomData, 
  rawCsvData, 
  floorPlanAnalysis, 
  unifiedReport, 
  setUnifiedReport 
}: Props) {
  const [loading, setLoading] = useState(false);

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const report = await generateUnifiedReport(roomData, rawCsvData, floorPlanAnalysis);
      setUnifiedReport(report);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-brand/20 shadow-xl bg-white overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-brand to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <FileText className="w-6 h-6" />
                Relatório Técnico Conjunto
              </CardTitle>
              <CardDescription className="text-white/80">
                Cruzamento de dados da planta baixa e registros ambientais.
              </CardDescription>
            </div>
            {!unifiedReport && (
              <Button 
                onClick={handleGenerateReport} 
                className="bg-white text-brand hover:bg-slate-100"
                disabled={loading}
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Gerar Relatório Completo
              </Button>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="p-6">
          {!unifiedReport ? (
            <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-600">Relatório Geográfico-Térmico</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                Clique no botão acima para consolidar todos os dados e gerar recomendações personalizadas por ambiente.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="prose prose-slate prose-sm max-w-none bg-slate-50 p-8 rounded-3xl border border-slate-200 shadow-inner">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ children }) => <h1 className="text-brand font-black text-2xl mb-8 pb-4 border-b-2 border-brand/10">{children}</h1>,
                    h2: ({ children }) => {
                      const title = String(children);
                      if (title.includes('Análise detalhada por ambiente')) {
                        return <h2 className="text-slate-800 font-bold text-xl mt-12 mb-6 flex items-center gap-3"><CheckCircle2 className="w-6 h-6 text-brand" /> Análise Detalhada de Pontos Críticos</h2>;
                      }
                      return <h2 className="text-slate-800 font-bold text-xl mt-12 mb-6 flex items-center gap-3"><CheckCircle2 className="w-6 h-6 text-brand" /> {children}</h2>;
                    },
                    h3: ({ children }) => {
                       const title = String(children);
                       const isRoom = !title.includes('Análise') && !title.includes('Conclusão') && !title.includes('Recomendações');
                       const isSummary = title.includes('Resumo') || title.includes('Eficiência');
                       
                       if (isSummary) {
                         return (
                           <h3 className="text-xl font-black text-slate-800 mt-16 mb-8 flex items-center gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-100 uppercase tracking-widest text-center justify-center">
                             <TrendingUp className="w-6 h-6 text-orange-500" />
                             {children}
                           </h3>
                         );
                       }
                       
                       return (
                         <h3 className={`font-bold text-lg mt-10 mb-5 flex items-center gap-2 ${isRoom ? 'text-brand p-4 bg-brand/5 rounded-2xl border-l-8 border-brand shadow-sm' : 'text-slate-800 border-b pb-2'}`}>
                           {isRoom && <Layout className="w-5 h-5" />} {children}
                         </h3>
                       );
                    },
                    p: ({ children }) => <p className="text-slate-600 leading-relaxed text-base mb-6">{children}</p>,
                    li: ({ children }) => (
                      <div className="flex gap-3 mb-4 items-start group">
                        <div className="mt-1.5 w-2 h-2 rounded-full bg-brand/40 shrink-0 group-hover:bg-brand transition-colors" />
                        <li className="text-slate-600 leading-relaxed text-sm list-none">{children}</li>
                      </div>
                    ),
                    strong: ({ children }) => <strong className="text-brand font-bold">{children}</strong>,
                    blockquote: ({ children }) => (
                      <div className="bg-orange-50 border-l-4 border-orange-400 p-4 my-6 rounded-r-xl italic flex gap-3 text-orange-800 text-sm">
                        <Lightbulb className="w-5 h-5 shrink-0" />
                        <div>{children}</div>
                      </div>
                    ),
                    table: ({ children }) => (
                      <div className="my-8 overflow-hidden rounded-2xl border border-slate-200 shadow-sm bg-white">
                        <table className="w-full text-xs text-left border-collapse">{children}</table>
                      </div>
                    ),
                    thead: ({ children }) => <thead className="bg-slate-50 border-b-2 border-slate-200">{children}</thead>,
                    th: ({ children }) => <th className="p-4 font-bold text-slate-700 uppercase tracking-wider text-[10px]">{children}</th>,
                    td: ({ children }) => <td className="p-4 border-b border-slate-100 text-slate-600 leading-relaxed font-medium">{children}</td>
                  }}
                >
                  {unifiedReport}
                </ReactMarkdown>
              </div>

              <div className="flex justify-end gap-3 no-print">
                <Button variant="ghost" onClick={() => setUnifiedReport(null)} className="text-slate-400 hover:text-red-500">
                  Gerar Novamente
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const Layout = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="9" x2="9" y1="21" y2="9"/></svg>
);
