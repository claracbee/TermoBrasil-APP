import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RoomData, PlantaParams } from '../types';
import { 
  ShieldCheck, Sun, Settings2, Leaf, Zap, 
  Layout, FileUp, Download, Info, CheckCircle2, 
  ArrowDownCircle, Table as TableIcon, Search
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer
} from 'recharts';
import Papa from 'papaparse';
import { safeNumber } from '../lib/thermal-logic';
import { useState, useEffect, useMemo } from 'react';

interface Props {
  params: PlantaParams;
  setParams: (params: PlantaParams) => void;
  roomData: RoomData[];
  setRoomData: (data: RoomData[]) => void;
  rawCsvData: any[];
  setRawCsvData: (data: any[]) => void;
  activeSubTab: string;
  setActiveSubTab: (tab: string) => void;
}

const PASSIVE_STRATEGIES = [
  { id: 'brise', name: 'Brise-soleil / Toldos', reduction: 0.18, icon: Sun, description: 'Reduz a incidência solar direta nas janelas.' },
  { id: 'vidro', name: 'Vidro de Alta Performance', reduction: 0.12, icon: Layout, description: 'Melhora o isolamento térmico das esquadrias.' },
  { id: 'teto', name: 'Isolamento de Cobertura', reduction: 0.08, icon: ArrowDownCircle, description: 'Reduz o ganho de calor pelo teto/laje.' },
  { id: 'vent', name: 'Ventilação Cruzada', reduction: 0.05, icon: Leaf, description: 'Aproveita correntes de ar naturais.' },
];

const SCENARIOS = {
  padrao: {
    label: "Padrão",
    description: "Configuração equilibrada para ambientes residenciais comuns.",
    icon: Settings2,
    values: {
      targetTemp: 23,
      safetyFactor: 1.1,
      insolationWeight: 1.0,
      occupancyWeight: 1.0
    }
  },
  conservador: {
    label: "Conservador",
    description: "Foco em resfriamento rápido e garantia de conforto em dias extremos.",
    icon: ShieldCheck,
    values: {
      targetTemp: 21,
      safetyFactor: 1.25,
      insolationWeight: 1.3,
      occupancyWeight: 1.2
    }
  },
  economico: {
    label: "Econômico",
    description: "Foco em eficiência energética e dimensionamento otimizado.",
    icon: Leaf,
    values: {
      targetTemp: 25,
      safetyFactor: 1.05,
      insolationWeight: 0.8,
      occupancyWeight: 0.9
    }
  }
};

export default function FloorPlanParamsTab({ 
  params, 
  setParams, 
  roomData, 
  setRoomData, 
  rawCsvData, 
  setRawCsvData,
  activeSubTab,
  setActiveSubTab
}: Props) {
  const [selectedRoomIndex, setSelectedRoomIndex] = useState<string | null>(null);

  // Ensure selected index is valid if data changes
  useEffect(() => {
    if (roomData.length > 0 && (selectedRoomIndex === null || parseInt(selectedRoomIndex) >= roomData.length)) {
      setSelectedRoomIndex("0");
    }
  }, [roomData, selectedRoomIndex]);

  const currentScenario = Object.entries(SCENARIOS).find(([_, s]) => 
    s.values.targetTemp === params.targetTemp && 
    s.values.safetyFactor === params.safetyFactor
  )?.[0] || 'custom';

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    Papa.parse(f, {
      header: true,
      dynamicTyping: false,
      skipEmptyLines: 'greedy',
      delimiter: "", // Auto-detect delimiter (comma, semicolon, etc.)
      transformHeader: (header) => (header || '').trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      complete: (results) => {
        const roomMap: Record<string, RoomData> = {};
        const data = results.data as any[];
        if (data.length === 0) return;

        setRawCsvData(data);

        // Detect if it's a log/time-series file (presence of time-related columns)
        const firstRowKeys = Object.keys(data[0]);
        const isLogFile = firstRowKeys.some(k => 
          ['horario', 'time', 'data', 'timestamp', 'tempo'].some(kw => k.includes(kw))
        );

        data.forEach(row => {
          // Normalize keys to lowercase and strip accents for searching
          const keys = Object.keys(row);
          const findValue = (keywords: string[]) => {
            const key = keys.find(k => keywords.some(kw => k.includes(kw)));
            return key ? row[key] : undefined;
          };

          const name = (row.room_name ?? row.nome_ambiente ?? row.ambiente ?? row.nome ?? row.espaco ?? findValue(['ambiente', 'room', 'nome']) ?? "").toString().trim();
          if (!name) return;

          const area = safeNumber(row.area_m2 ?? row.area ?? row.m2 ?? row.metragem ?? row.area_total ?? row.m2_total ?? row.dimensao ?? findValue(['area', 'm2', 'm²', 'metragem', 'dimensao']));
          const occupants = safeNumber(row.occupants ?? row.ocupacao ?? row.pessoas ?? row.qtd_pessoas ?? row.ocupantes ?? row.populacao ?? findValue(['pess', 'ocup', 'popu', 'pess']));
          const windowArea = safeNumber(row.window_area_m2 ?? row.area_vidro ?? row.janelas ?? row.vidro ?? row.esquadrias ?? findValue(['janela', 'vidro', 'esquadria']));
          
          // Equipment load aliases expanded to include energy consumption
          let equipmentLoad = safeNumber(row.equipment_load_w ?? row.carga_equipamentos ?? row.equipamentos ?? row.watts ?? row.potencia ?? row.consumo_energetico ?? findValue(['equip', 'watt', 'poten', 'carga_e', 'consumo']));
          
          // Heuristic: if values are very small (e.g. < 50) and it's a log, they are likely in kW
          if (isLogFile && equipmentLoad > 0 && equipmentLoad < 50) {
            equipmentLoad *= 1000; 
          }

          const csvLoad = safeNumber(row.thermal_load_btuh ?? row.carga_termica_btu ?? row.carga_termica ?? row.btu ?? row.carga ?? row.btus ?? row.btu_h ?? findValue(['btu', 'termic', 'carga_t']));
          const insolation = (row.insolation_level ?? row.insolacao ?? row.sol ?? findValue(['insol', 'sol']) ?? "Médio").toString();

          if (roomMap[name]) {
            roomMap[name].area_m2 = Math.max(roomMap[name].area_m2, area);
            roomMap[name].occupants = Math.max(roomMap[name].occupants, occupants);
            roomMap[name].window_area_m2 = Math.max(roomMap[name].window_area_m2, windowArea);
            
            // If it's a log file, we want the PEAK load (max), not the sum of all hours
            if (isLogFile) {
              roomMap[name].equipment_load_W = Math.max(roomMap[name].equipment_load_W, equipmentLoad);
              roomMap[name].thermal_load_BTUh = Math.max(roomMap[name].thermal_load_BTUh, csvLoad);
            } else {
              // If it's a list of items, we sum them
              roomMap[name].equipment_load_W += equipmentLoad;
              roomMap[name].thermal_load_BTUh += csvLoad;
            }
            
            // Keep the "highest" insolation level found
            const currentInsolation = (roomMap[name].insolation_level || '').toLowerCase();
            const newInsolation = (insolation || '').toLowerCase();
            if (newInsolation.includes("alto") || newInsolation.includes("high")) {
              roomMap[name].insolation_level = insolation;
            } else if ((newInsolation.includes("médio") || newInsolation.includes("medium")) && 
                       !(currentInsolation.includes("alto") || currentInsolation.includes("high"))) {
              roomMap[name].insolation_level = insolation;
            }
          } else {
            roomMap[name] = {
              room_name: name,
              area_m2: area,
              occupants: occupants,
              window_area_m2: windowArea,
              insolation_level: insolation,
              equipment_load_W: equipmentLoad,
              thermal_load_BTUh: csvLoad
            };
          }
        });

        const aggregatedData = Object.values(roomMap).map(room => {
          const insolation = (room.insolation_level || '').toLowerCase();
          let insolationFactor = 1.0;
          if (insolation.includes("alto") || insolation.includes("high")) insolationFactor = 1.2;
          else if (insolation.includes("médio") || insolation.includes("medium")) insolationFactor = 1.1;

          // Refined Formula: 
          const areaToUse = room.area_m2 > 0 ? room.area_m2 : 15;
          const baseAreaLoad = areaToUse * 600 * insolationFactor;
          const occupantsLoad = Math.max(0, room.occupants - 2) * 600;
          const equipmentLoadBTU = room.equipment_load_W * 3.41;
          
          const calculatedLoad = baseAreaLoad + occupantsLoad + equipmentLoadBTU;
          
          // Use CSV load if it's significantly higher or if calculation is 0
          const finalBaseLoad = (room.thermal_load_BTUh > calculatedLoad) ? room.thermal_load_BTUh : (calculatedLoad || room.thermal_load_BTUh);

          return {
            ...room,
            thermal_load_BTUh: Math.round(finalBaseLoad)
          };
        });

        setRoomData(aggregatedData);
        if (aggregatedData.length > 0) {
          setSelectedRoomIndex("0");
          setActiveSubTab("btu"); // Switch to BTU tab after upload
        }
      }
    });
  };

  const downloadRoomTemplate = () => {
    const template = [
      ["room_name", "area_m2", "occupants", "window_area_m2", "insolation_level", "equipment_load_W"],
      ["Sala de Estar", 25, 4, 3.5, "Médio", 500],
      ["Quarto Master", 15, 2, 1.2, "Baixo", 200]
    ];
    const csv = Papa.unparse(template);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "template_ambientes.csv";
    link.click();
  };

  // Calculate dynamic load based on scenario weights
  const calculateRecommendedLoad = (room: RoomData) => {
    const insolation = (room.insolation_level || '').toLowerCase();
    let insolationFactor = 1.0;
    if (insolation.includes("alto") || insolation.includes("high")) insolationFactor = 1.2;
    else if (insolation.includes("médio") || insolation.includes("medium")) insolationFactor = 1.1;

    const areaToUse = room.area_m2 > 0 ? room.area_m2 : 15;
    const baseAreaLoad = areaToUse * 600 * insolationFactor * (params.insolationWeight || 1);
    const occupantsLoad = Math.max(0, room.occupants - 2) * 600 * (params.occupancyWeight || 1);
    const equipmentLoadBTU = room.equipment_load_W * 3.41;
    
    const calculated = baseAreaLoad + occupantsLoad + equipmentLoadBTU;
    // Fallback to the pre-calculated/imported load if the current calculation is 0
    const baseToUse = (calculated === 0 && room.thermal_load_BTUh > 0) ? room.thermal_load_BTUh : calculated;
    
    return Math.round(baseToUse * params.safetyFactor);
  };

  const currentRoom = selectedRoomIndex !== null ? roomData[parseInt(selectedRoomIndex)] : null;
  const recommendedLoad = currentRoom ? calculateRecommendedLoad(currentRoom) : 0;
  const hasData = roomData.length > 0;

  return (
    <div className="space-y-6">
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="upload" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <FileUp className="w-4 h-4 mr-2" />
            Upload & Preview
          </TabsTrigger>
          <TabsTrigger value="btu" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <Zap className="w-4 h-4 mr-2" />
            BTU por Ambiente
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6 animate-in fade-in slide-in-from-left-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 border-brand/20 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileUp className="w-5 h-5 text-brand" />
                  Importar Dados
                </CardTitle>
                <CardDescription>Carregue logs de sensores ou listas de ambientes.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-6 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center hover:border-brand/50 transition-colors bg-slate-50/50 group">
                  <FileUp className="w-10 h-10 text-slate-300 mb-4 group-hover:text-brand transition-colors" />
                  <Input 
                    type="file" 
                    accept=".csv" 
                    onChange={handleCSVUpload}
                    className="text-xs mb-2 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-400">Arraste seu CSV aqui ou clique para selecionar</p>
                </div>
                
                <Button variant="outline" size="sm" onClick={downloadRoomTemplate} className="w-full text-[11px] text-slate-500">
                  <Download className="w-3 h-3 mr-2" />
                  Baixar Template de Exemplo
                </Button>

                {hasData && (
                  <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
                    <CheckCircle2 className="w-5 h-5 text-brand" />
                    <span className="text-xs font-medium text-green-700">{roomData.length} ambientes identificados.</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 border-slate-200 shadow-sm overflow-hidden">
              <CardHeader className="bg-slate-50 border-b border-slate-100">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <TableIcon className="w-4 h-4 text-slate-400" />
                  Pré-visualização dos Dados
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {rawCsvData.length > 0 ? (
                  <div className="max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader className="bg-white sticky top-0 z-10 shadow-sm">
                        <TableRow>
                          {Object.keys(rawCsvData[0]).map(key => (
                            <TableHead key={key} className="text-[10px] font-bold uppercase text-slate-500">{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rawCsvData.slice(0, 10).map((row, i) => (
                          <TableRow key={i}>
                            {Object.values(row).map((val: any, j) => (
                              <TableCell key={j} className="text-[11px] text-slate-600 py-2">{val}</TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {rawCsvData.length > 10 && (
                      <div className="p-3 text-center text-[10px] text-slate-400 bg-slate-50 border-t">
                        Mostrando 10 de {rawCsvData.length} linhas.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 text-center">
                    <Search className="w-12 h-12 text-slate-200 mb-4" />
                    <p className="text-slate-400 text-sm">Nenhum dado carregado para visualizar.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="btu" className="space-y-6 animate-in fade-in slide-in-from-right-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-brand/20 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-brand" />
                    Cenários de Projeto
                  </CardTitle>
                  <CardDescription>Ajuste os critérios de dimensionamento.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(SCENARIOS).map(([key, scenario]) => {
                      const Icon = scenario.icon;
                      const isActive = currentScenario === key;
                      return (
                        <Button
                          key={key}
                          variant="outline"
                          className={cn(
                            "h-auto flex flex-col items-start p-4 gap-2 text-left transition-all",
                            isActive ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-slate-200"
                          )}
                          onClick={() => setParams(scenario.values)}
                        >
                          <div className="flex items-center gap-2 w-full">
                            <div className={cn("p-2 rounded-lg", isActive ? "bg-brand text-white" : "bg-slate-100 text-slate-500")}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="font-bold text-xs">{scenario.label}</span>
                          </div>
                          <p className="text-[9px] text-slate-500 leading-relaxed">{scenario.description}</p>
                        </Button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {currentRoom && (
                <Card className="border-brand/20 shadow-lg overflow-hidden">
                  <CardHeader className="bg-slate-50 border-b border-slate-100">
                    <CardTitle className="text-md flex items-center gap-2">
                      <Leaf className="w-5 h-5 text-brand" />
                      Estratégias Passivas: {currentRoom.room_name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {PASSIVE_STRATEGIES.map(strategy => {
                        const reductionAmount = recommendedLoad * strategy.reduction;
                        const newLoad = recommendedLoad - reductionAmount;
                        return (
                          <div key={strategy.id} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:border-brand/30 transition-all">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="p-2 bg-brand/10 rounded-lg text-brand"><strategy.icon className="w-4 h-4" /></div>
                              <h4 className="text-xs font-bold text-slate-800">{strategy.name}</h4>
                            </div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-[10px] text-slate-400">Redução: -{Math.round(strategy.reduction * 100)}%</span>
                              <span className="text-xs font-bold text-brand">{Math.round(newLoad).toLocaleString()} BTU/h</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-brand h-full" style={{ width: `${(1 - strategy.reduction) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="space-y-6">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Layout className="w-4 h-4 text-brand" />
                    Ambiente Selecionado
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={selectedRoomIndex || ""} onValueChange={setSelectedRoomIndex}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione um cômodo" />
                    </SelectTrigger>
                    <SelectContent>
                      {roomData.map((room, idx) => (
                        <SelectItem key={`${room.room_name}-${idx}`} value={idx.toString()}>{room.room_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {currentRoom ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-brand/5 rounded-2xl border border-brand/10 text-center">
                        <p className="text-[10px] font-bold text-brand uppercase mb-1">Carga Recomendada</p>
                        <h3 className="text-3xl font-bold text-slate-800">{recommendedLoad.toLocaleString()} <span className="text-xs font-normal text-slate-400">BTU/h</span></h3>
                      </div>
                      <div className="h-[150px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[{ name: 'Base', value: currentRoom.thermal_load_BTUh }, { name: 'Cenário', value: recommendedLoad }]}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Bar dataKey="value" fill="#0bc950" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Info className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-[10px] text-slate-400">Selecione um ambiente.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {hasData && (
                <Card className="border-slate-200 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase text-slate-400 tracking-wider">Resumo Geral</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {roomData.map((room, index) => (
                      <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-medium text-slate-600 truncate max-w-[100px]">{room.room_name}</span>
                        <span className="text-[10px] font-bold text-slate-800">{calculateRecommendedLoad(room).toLocaleString()} BTU/h</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}


