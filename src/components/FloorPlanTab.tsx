import { useState, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  FileImage, FileUp, Sparkles, Loader2, Info, FileText, Download, 
  Lightbulb, AlertTriangle, Maximize2, Thermometer, Sun, Wind, 
  Compass, MapPin, Database, Loader, Layout
} from "lucide-react";
import Papa from 'papaparse';
import { analyzeFloorPlan, quickAnalyzeFloorPlan } from '../services/geminiService';
import { safeNumber } from '../lib/thermal-logic';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'motion/react';
import { capitals } from '../data/brazil-capitals';

import { RoomData } from '../types';

interface Props {
  roomData: RoomData[];
  setRoomData: (data: RoomData[]) => void;
  analysis: string | null;
  setAnalysis: (analysis: string | null) => void;
  file: { url: string | null, base64: string | null, mime: string, name: string };
  setFile: (file: { url: string | null, base64: string | null, mime: string, name: string }) => void;
}

const COLORS = ['#0bc950', '#3b82f6', '#f97316', '#8b5cf6', '#ef4444', '#10b981', '#f59e0b', '#6366f1'];

const BRAZIL_STATES = [
  { label: 'Acre', value: 'AC', climate: 'Equatorial' },
  { label: 'Alagoas', value: 'AL', climate: 'Tropical' },
  { label: 'Amapá', value: 'AP', climate: 'Equatorial' },
  { label: 'Amazonas', value: 'AM', climate: 'Equatorial' },
  { label: 'Bahia', value: 'BA', climate: 'Semiárido/Tropical' },
  { label: 'Ceará', value: 'CE', climate: 'Semiárido' },
  { label: 'Distrito Federal', value: 'DF', climate: 'Tropical de Altitude' },
  { label: 'Espírito Santo', value: 'ES', climate: 'Tropical' },
  { label: 'Goiás', value: 'GO', climate: 'Tropical' },
  { label: 'Maranhão', value: 'MA', climate: 'Equatorial/Tropical' },
  { label: 'Mato Grosso', value: 'MT', climate: 'Tropical' },
  { label: 'Mato Grosso do Sul', value: 'MS', climate: 'Tropical' },
  { label: 'Minas Gerais', value: 'MG', climate: 'Tropical de Altitude' },
  { label: 'Pará', value: 'PA', climate: 'Equatorial' },
  { label: 'Paraíba', value: 'PB', climate: 'Semiárido' },
  { label: 'Paraná', value: 'PR', climate: 'Subtropical' },
  { label: 'Pernambuco', value: 'PE', climate: 'Tropical/Semiárido' },
  { label: 'Piauí', value: 'PI', climate: 'Semiárido' },
  { label: 'Rio de Janeiro', value: 'RJ', climate: 'Tropical' },
  { label: 'Rio Grande do Norte', value: 'RN', climate: 'Tropical' },
  { label: 'Rio Grande do Sul', value: 'RS', climate: 'Subtropical' },
  { label: 'Rondônia', value: 'RO', climate: 'Equatorial' },
  { label: 'Roraima', value: 'RR', climate: 'Equatorial' },
  { label: 'Santa Catarina', value: 'SC', climate: 'Subtropical' },
  { label: 'São Paulo', value: 'SP', climate: 'Tropical de Altitude/Subtropical' },
  { label: 'Sergipe', value: 'SE', climate: 'Tropical' },
  { label: 'Tocantins', value: 'TO', climate: 'Equatorial/Tropical' },
];

export default function FloorPlanTab({ roomData, setRoomData, analysis, setAnalysis, file, setFile }: Props) {
  const [loading, setLoading] = useState(false);
  const [quickAnalysis, setQuickAnalysis] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [complianceDivisor, setComplianceDivisor] = useState(6);
  const [isGeneratingCSV, setIsGeneratingCSV] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [selectedState, setSelectedState] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    // Check if it's a valid type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(f.type)) {
      alert('Formato de arquivo não suportado. Por favor, use JPG, PNG, WEBP ou PDF.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const result = reader.result as string;
      // For some PDFs, result might be ready differently or mime detection could be tricky
      const base64 = result.split(',')[1];
      setFile({
        url: result,
        base64: base64,
        mime: f.type,
        name: f.name
      });
      
      // Trigger quick analysis
      setQuickLoading(true);
      try {
        const qa = await quickAnalyzeFloorPlan(base64, f.type);
        setQuickAnalysis(qa);
      } catch (err) {
        console.error(err);
      } finally {
        setQuickLoading(false);
      }
    };
    reader.readAsDataURL(f);
  };

  const runAnalysis = async () => {
    if (!file.base64) {
      setAnalysis("Por favor, carregue uma imagem ou PDF da planta primeiro.");
      return;
    }
    
    setLoading(true);
    setAnalysis(null); // Clear previous analysis
    
    try {
      const result = await analyzeFloorPlan(file.base64, file.mime, roomData);
      
      // Extract JSON data if present
      const jsonMatch = result.match(/<ROOM_DATA_JSON>([\s\S]*?)<\/ROOM_DATA_JSON>/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const parsedData = JSON.parse(jsonMatch[1].trim());
          if (Array.isArray(parsedData)) {
            setRoomData(parsedData);
          }
        } catch (e) {
          console.error("Erro ao parsear JSON de ambientes:", e);
        }
      }
      
      // Clean up the markdown by removing the JSON block tags
      const cleanMarkdown = result.replace(/<ROOM_DATA_JSON>[\s\S]*?<\/ROOM_DATA_JSON>/, "").trim();
      setAnalysis(cleanMarkdown);
    } catch (error: any) {
      console.error("Erro no componente FloorPlanTab:", error);
      setAnalysis(`Erro ao processar análise: ${error.message || 'Erro interno'}`);
    } finally {
      setLoading(false);
    }
  };

  const generateSyntheticCSV = () => {
    if (!selectedState || roomData.length === 0) return;
    
    setIsGeneratingCSV(true);
    const stateInfo = BRAZIL_STATES.find(s => s.value === selectedState);
    const capitalInfo = capitals.find(c => c.state === selectedState);
    const climateFactor = capitalInfo?.climateFactor || 1.0;
    
    const rows: any[] = [];
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);

    // Heuristics for state-based temperature curves
    const baseTemp = selectedState === 'RS' || selectedState === 'SC' ? 18 : 25;
    const tempAmplitude = selectedState === 'MT' || selectedState === 'GO' ? 12 : 6;

    for (let day = 0; day < 30; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const timestamp = new Date(startDate.getTime() + (day * 24 + hour) * 3600000);
        
        roomData.forEach(room => {
          // Temperature fluctuates by hour
          const hourSin = Math.sin((hour - 6) * Math.PI / 12); // peak at 15h
          const temp_c = baseTemp + (hourSin * tempAmplitude) + (Math.random() * 2);
          const humidity = 60 - (hourSin * 20) + (Math.random() * 10);
          
          // Occupancy heuristic based on room type and time
          let occupancy = 0;
          const rName = (room.room_name || '').toLowerCase();
          const baseOccupants = room.occupants || 1;
          
          if (rName.includes('master') || rName.includes('casal')) {
            // Master bedroom usually 2 people at night
            occupancy = (hour >= 22 || hour <= 7) ? 2 : (Math.random() > 0.8 ? 1 : 0);
          } else if (rName.includes('quarto') || rName.includes('suite') || rName.includes('dormitorio')) {
            // Other bedrooms usually 1 person at night
            occupancy = (hour >= 22 || hour <= 7) ? 1 : (Math.random() > 0.9 ? 1 : 0);
          } else if (rName.includes('sala') || rName.includes('living') || rName.includes('jantar')) {
            // Social areas occupied during day/evening
            if (hour >= 18 && hour <= 22) occupancy = Math.max(2, baseOccupants + 1);
            else if (hour >= 7 && hour <= 9) occupancy = baseOccupants;
            else if (hour >= 12 && hour <= 14) occupancy = baseOccupants;
            else occupancy = Math.random() > 0.7 ? 1 : 0;
          } else if (rName.includes('cozinha')) {
            occupancy = (hour === 7 || hour === 8 || hour === 12 || hour === 13 || hour === 19 || hour === 20) ? baseOccupants : 0;
          } else if (rName.includes('escritorio') || rName.includes('office')) {
            occupancy = (hour >= 9 && hour <= 18) ? 1 : 0;
          } else {
            occupancy = Math.random() > 0.8 ? 1 : 0;
          }

          // Consumption/Load heuristic
          const equipment_w = (occupancy > 0 ? 300 : 50) + (Math.random() * 100);
          const btu_load = (room.thermal_load_BTUh || 12000) * (temp_c / 25) * (occupancy / 2 + 0.5);

          rows.push({
            timestamp: timestamp.toLocaleString('pt-BR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true }),
            room_name: room.room_name,
            area_m2: room.area_m2,
            window_area_m2: room.window_area_m2,
            occupancy: occupancy,
            temp_c: temp_c.toFixed(1),
            humidity: humidity.toFixed(0),
            equipment_load_w: equipment_w.toFixed(0),
            thermal_load_btuh: Math.round(btu_load),
            insolation_level: room.insolation_level || 'Médio',
            state: selectedState
          });
        });
      }
    }

    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const roomPrefix = roomData[0]?.room_name ? roomData[0].room_name.toLowerCase().replace(/\s/g, '_') : 'projeto';
    const fileName = `historico_30d_${roomPrefix}_${selectedState}.csv`;
    link.download = fileName;
    link.click();
    
    setIsGeneratingCSV(false);
    setShowStateModal(false);
  };

  const isPDF = file.mime === 'application/pdf';

  // Calculate Window Compliance
  const windowCompliance = useMemo(() => {
    return roomData.map(room => {
      const area = safeNumber(room.area_m2);
      const windowArea = safeNumber(room.window_area_m2);
      const ratio = area > 0 ? windowArea / area : 0;
      const requiredRatio = 1 / complianceDivisor;
      const isCompliant = ratio >= requiredRatio;
      const deficit = Math.max(0, (area * requiredRatio) - windowArea);
      
      return {
        name: room.room_name,
        area,
        windowArea,
        ratio: ratio * 100,
        requiredRatio: requiredRatio * 100,
        isCompliant,
        deficit
      };
    });
  }, [roomData, complianceDivisor]);

  // Heatmap Data Calculation
  const heatmapData = useMemo(() => {
    if (roomData.length === 0) return [];
    
    return roomData.map(room => {
      const load = safeNumber(room.thermal_load_BTUh);
      const area = safeNumber(room.area_m2);
      const loadPerM2 = area > 0 ? load / area : 0;
      
      // Normalize heat index (0 to 1)
      // Assuming 600 BTU/m2 is baseline, 1200 is very hot
      const heatIndex = Math.min(1, Math.max(0, (loadPerM2 - 400) / 800));
      
      return {
        name: room.room_name,
        heatIndex,
        loadPerM2
      };
    }).sort((a, b) => b.heatIndex - a.heatIndex);
  }, [roomData]);

  return (
    <div className="space-y-6">
      {/* Guiding Section: Instructions for Floor Plan */}
      <Card className="border-blue-100 bg-blue-50/30">
        <CardHeader className="py-4">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-blue-700">
            <Info className="w-5 h-5" />
            Orientações para a Planta Baixa
          </CardTitle>
          <CardDescription className="text-blue-600/80 text-[11px]">
            Para uma análise assertiva, certifique-se de que sua planta contenha as seguintes informações:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <div className="p-1.5 bg-blue-100 rounded-lg"><Layout className="w-4 h-4 text-blue-600" /></div>
              Nomes dos Ambientes
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <div className="p-1.5 bg-blue-100 rounded-lg"><Maximize2 className="w-4 h-4 text-blue-600" /></div>
              Áreas (m²)
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <div className="p-1.5 bg-blue-100 rounded-lg"><Wind className="w-4 h-4 text-blue-600" /></div>
              Tamanho das Janelas
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <div className="p-1.5 bg-blue-100 rounded-lg"><Compass className="w-4 h-4 text-blue-600" /></div>
              Orientação do Norte
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload and Preview Section */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-green-200 shadow-sm overflow-hidden">
            <CardHeader className="bg-white border-b border-green-50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Upload da Planta Baixa</CardTitle>
                  <CardDescription>Imagem ou PDF da planta para processamento cognitivo.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <input 
                    type="file" 
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/*" 
                    onChange={handleFileUpload}
                    className="hidden"
                    ref={fileInputRef}
                  />
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-slate-600 border-slate-300 hover:bg-slate-50"
                  >
                    <FileUp className="w-4 h-4 mr-2" />
                    Selecionar Planta (Imagem/PDF)
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 bg-slate-100 min-h-[400px] flex items-center justify-center relative">
              {file.url ? (
                isPDF ? (
                  <div className="w-full h-[600px] flex flex-col bg-white">
                    <div className="p-2 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                      <div className="flex items-center gap-2">
                        <div className="p-1 bg-red-100 rounded text-red-600">
                          <FileText className="w-3 h-3" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-700 truncate max-w-[200px]">{file.name || 'Documento PDF'}</span>
                      </div>
                      <Badge variant="outline" className="text-[9px] font-bold text-slate-400 bg-white">PDF</Badge>
                    </div>
                    <iframe 
                      src={file.url} 
                      className="w-full flex-1 border-none"
                      title="Visualização PDF"
                    />
                  </div>
                ) : (
                  <img 
                    src={file.url} 
                    alt="Planta Baixa" 
                    className="max-w-full max-h-[600px] object-contain"
                    referrerPolicy="no-referrer"
                  />
                )
              ) : (
                <div className="text-center p-12">
                  <FileImage className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-400 font-medium">Nenhuma planta carregada</p>
                  <p className="text-xs text-slate-400 mt-1">Formatos suportados: JPG, PNG, WEBP, PDF</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Window Compliance Table */}
          {roomData.length > 0 && (
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Maximize2 className="w-4 h-4 text-brand" />
                    Análise de Esquadrias vs. Legislação
                  </CardTitle>
                  <CardDescription className="text-[10px]">
                    Verificação de conformidade com requisitos mínimos de ventilação/iluminação.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-lg border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Taxa Min: 1/</span>
                  <Input 
                    type="number" 
                    value={complianceDivisor} 
                    onChange={(e) => setComplianceDivisor(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-12 h-6 text-[11px] px-1 py-0 border-brand/20 bg-white"
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold">
                      <tr>
                        <th className="p-2">Ambiente</th>
                        <th className="p-2">Área (m²)</th>
                        <th className="p-2">Janela (m²)</th>
                        <th className="p-2">Proporção (%)</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Déficit (m²)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {windowCompliance.map((row, i) => (
                        <tr key={i} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                          <td className="p-2 font-medium text-slate-700">{row.name}</td>
                          <td className="p-2">{row.area.toFixed(2)}</td>
                          <td className="p-2">{row.windowArea.toFixed(2)}</td>
                          <td className="p-2">
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full ${row.isCompliant ? 'bg-brand' : 'bg-orange-500'}`} 
                                  style={{ width: `${Math.min(100, (row.ratio / row.requiredRatio) * 100)}%` }}
                                />
                              </div>
                              {row.ratio.toFixed(1)}%
                            </div>
                          </td>
                          <td className="p-2">
                            {row.isCompliant ? (
                              <Badge className="bg-green-100 text-brand border-green-200 text-[9px] px-1.5 py-0">Atende</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Não Atende</Badge>
                            )}
                          </td>
                          <td className="p-2 text-orange-600 font-bold">
                            {row.deficit > 0 ? `+${row.deficit.toFixed(2)}` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Analysis and Controls Section */}
        <div className="space-y-6">
          <Card className="border-green-200 shadow-md bg-white">
            <CardHeader>
              <CardTitle className="text-md flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand" />
                Análise Cognitiva
              </CardTitle>
              <CardDescription>Extraia informações técnicas da planta e gere simulação.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {file.base64 && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-brand" />
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Análise Rápida</span>
                  </div>
                  {quickLoading ? (
                    <div className="flex items-center gap-2 py-2">
                      <Loader2 className="w-3 h-3 animate-spin text-brand" />
                      <span className="text-[10px] text-slate-500 italic">Processando...</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-600 leading-relaxed italic">
                      "{quickAnalysis || "Nenhuma observação imediata disponível."}"
                    </p>
                  )}
                </div>
              )}

              <Button 
                className={`w-full ${!file.base64 ? 'bg-slate-200 text-slate-400' : 'bg-brand hover:bg-green-600 text-white'} shadow-sm h-12 transition-all`}
                disabled={!file.base64 || loading}
                onClick={runAnalysis}
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                1. Extrair Dados da Planta
              </Button>

              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                <p className="text-[10px] text-slate-400 uppercase font-bold text-center mb-1">2. Simulação de Uso (Consumo)</p>
                <Button 
                  variant="outline" 
                  className={`w-full h-10 transition-all ${roomData.length > 0 ? 'border-blue-200 text-blue-700 hover:bg-blue-50' : 'border-slate-200 text-slate-300 opacity-50 cursor-not-allowed'}`}
                  onClick={() => roomData.length > 0 && setShowStateModal(true)}
                  disabled={roomData.length === 0}
                >
                  <Database className="w-4 h-4 mr-2" />
                  Gerar Histórico Sintético (30d)
                </Button>
                {roomData.length === 0 && (
                  <p className="text-[9px] text-center text-slate-400 italic">
                    * Extraia os dados da planta primeiro para habilitar o gerador.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Heatmap Schematic Visualization */}
          {roomData.length > 0 && (
            <Card className="border-slate-200 shadow-md bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b border-slate-100 py-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-orange-500" />
                  Mapa de Calor Esquemático
                </CardTitle>
                <CardDescription className="text-[10px]">Zonas críticas por orientação solar e esquadrias.</CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-2">
                  {heatmapData.map((room, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                      className="relative p-3 rounded-lg border flex flex-col items-center justify-center text-center min-h-[80px]"
                      style={{ 
                        backgroundColor: `rgba(239, 68, 68, ${room.heatIndex * 0.8 + 0.05})`,
                        borderColor: room.heatIndex > 0.7 ? '#ef4444' : '#e2e8f0'
                      }}
                    >
                      <div className="absolute top-1 right-1">
                        {room.heatIndex > 0.7 ? (
                          <AlertTriangle className="w-3 h-3 text-red-600" />
                        ) : room.heatIndex > 0.4 ? (
                          <Sun className="w-3 h-3 text-orange-500" />
                        ) : (
                          <Wind className="w-3 h-3 text-blue-500" />
                        )}
                      </div>
                      <span className={`text-[10px] font-bold uppercase ${room.heatIndex > 0.5 ? 'text-white' : 'text-slate-700'}`}>
                        {room.name}
                      </span>
                      <span className={`text-[9px] mt-1 ${room.heatIndex > 0.5 ? 'text-white/80' : 'text-slate-500'}`}>
                        {room.loadPerM2.toFixed(0)} BTU/m²
                      </span>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modal de Seleção de Estado para CSV (Simples) */}
      {showStateModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-slate-800 mb-2 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand" />
              Localização do Projeto
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              Selecione o estado para que a estimativa técnica de consumo e temperatura seja mais assertiva.
            </p>
            
            <div className="space-y-4">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado de Origem</label>
              <select 
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-brand/20 transition-all"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                <option value="">Selecione o Estado</option>
                {BRAZIL_STATES.map((state) => (
                  <option key={state.value} value={state.value}>
                    {state.label} ({state.climate})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <Button variant="outline" onClick={() => setShowStateModal(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={generateSyntheticCSV} 
                disabled={!selectedState || isGeneratingCSV}
                className="bg-brand hover:bg-brand/90 text-white"
              >
                {isGeneratingCSV ? <Loader className="w-4 h-4 mr-2 animate-spin" /> : <Database className="w-4 h-4 mr-2" />}
                Gerar Relatório CSV
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* AI Analysis Report */}
      {analysis && (
        <Card className="border-green-200 shadow-lg bg-gradient-to-br from-white to-green-50/30 overflow-hidden">
          <CardHeader className="border-b border-green-100 bg-white/50 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-md font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand" />
                Insights Cognitivos e Recomendações
              </CardTitle>
              <Badge variant="outline" className="bg-white/80 text-brand border-brand/20">
                IA Analítica
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="prose prose-slate prose-xs max-w-none bg-white/40 p-6 rounded-2xl border border-white/60 shadow-inner">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h3: ({ children }) => <h3 className="text-brand font-bold text-sm mt-6 mb-3 flex items-center gap-2 border-b border-green-100 pb-2"><Sparkles className="w-4 h-4" /> {children}</h3>,
                  h4: ({ children }) => <h4 className="text-slate-800 font-semibold text-xs mt-4 mb-2 flex items-center gap-2"><Info className="w-3 h-3 text-brand" /> {children}</h4>,
                  p: ({ children }) => <p className="text-slate-600 text-[11px] leading-relaxed mb-3">{children}</p>,
                  li: ({ children }) => <li className="text-slate-600 text-[11px] mb-2 list-disc ml-4">{children}</li>,
                  strong: ({ children }) => <strong className="text-brand font-bold">{children}</strong>,
                  table: ({ children }) => (
                    <div className="my-4 overflow-hidden rounded-lg border border-slate-200">
                      <table className="w-full text-[10px] text-left border-collapse">{children}</table>
                    </div>
                  ),
                  thead: ({ children }) => <thead className="bg-slate-50 border-b border-slate-200">{children}</thead>,
                  th: ({ children }) => <th className="p-2 font-bold text-slate-700">{children}</th>,
                  td: ({ children }) => <td className="p-2 border-b border-slate-100 text-slate-600">{children}</td>
                }}
              >
                {analysis}
              </ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
