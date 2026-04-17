import { useState, useEffect, useMemo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProjectData, ThermalParameters, SCENARIOS, calculateThermalLoad } from './lib/thermal-logic';
import { capitals } from './data/brazil-capitals';
import ProjectDataForm from './components/ProjectDataForm';
import ParametersForm from './components/ParametersForm';
import SimulationsTab from './components/SimulationsTab';
import DashboardTab from './components/DashboardTab';
import FloorPlanTab from './components/FloorPlanTab';
import FloorPlanParamsTab from './components/FloorPlanParamsTab';
import PlantaDashboardTab from './components/PlantaDashboardTab';
import PlantaReportTab from './components/PlantaReportTab';
import ChatPopup from './components/ChatPopup';
import { Badge } from "@/components/ui/badge";
import { Thermometer, Settings, Map, BarChart3, Info, Layout, Activity, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RoomData, PlantaParams } from './types';

const initialProject: ProjectData = {
  name: 'Novo Projeto',
  city: 'São Paulo',
  state: 'SP',
  region: 'Sudeste',
  area: 50,
  height: 2.7,
  occupants: 3,
  hoursPerDay: 8,
  numWindows: 2,
  windowWidth: 1.2,
  windowHeight: 1.0,
  totalGlazedArea: 2.4,
  constructionType: 'Alvenaria Convencional',
  insolationLevel: 'Médio',
  usageType: 'Residencial',
};

const initialParams = SCENARIOS.padrao;

const initialPlantaParams: PlantaParams = {
  targetTemp: 23,
  safetyFactor: 1.1,
  insolationWeight: 1.2,
  occupancyWeight: 1.0
};

export default function App() {
  const [project, setProject] = useState<ProjectData>(initialProject);
  const [params, setParams] = useState<ThermalParameters>(initialParams);
  const [activeTab, setActiveTab] = useState('projeto');
  const [plantaSubTab, setPlantaSubTab] = useState('upload');
  const [inputMethod, setInputMethod] = useState<'manual' | 'planta' | null>(null);

  // Planta State
  const [roomData, setRoomData] = useState<RoomData[]>([]);
  const [rawCsvData, setRawCsvData] = useState<any[]>([]);
  const [plantaAnalysis, setPlantaAnalysis] = useState<string | null>(null);
  const [unifiedAnalysis, setUnifiedAnalysis] = useState<string | null>(null);
  const [plantaParams, setPlantaParams] = useState<PlantaParams>(initialPlantaParams);
  const [plantaFile, setPlantaFile] = useState<{url: string | null, base64: string | null, mime: string, name: string}>({
    url: null,
    base64: null,
    mime: '',
    name: ''
  });

  const simulationResults = useMemo(() => {
    return capitals.map(cap => {
      const result = calculateThermalLoad(project, params, cap.climateFactor);
      return {
        ...cap,
        ...result
      };
    }).sort((a, b) => b.totalLoad - a.totalLoad);
  }, [project, params]);

  const currentCityResult = useMemo(() => {
    const cap = capitals.find(c => c.name === project.city) || capitals[0];
    return calculateThermalLoad(project, params, cap.climateFactor);
  }, [project, params]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-brand p-2 rounded-lg">
              <Thermometer className="text-white w-6 h-6" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-slate-800">
              Termo<span className="text-brand">Brasil</span>
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-500">
            <span className="flex items-center gap-1"><Badge variant="outline" className="bg-green-50 text-brand border-green-200">v1.0 Beta</Badge></span>
            <span>Assistente de Carga Térmica</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {!inputMethod ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold text-slate-800">Bem-vindo ao TermoBrasil</h2>
              <p className="text-slate-500">Como você deseja iniciar sua análise de carga térmica?</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
              <Card 
                className="cursor-pointer hover:border-brand hover:shadow-md transition-all group"
                onClick={() => {
                  setInputMethod('manual');
                  setActiveTab('projeto');
                }}
              >
                <CardHeader className="text-center">
                  <div className="mx-auto bg-green-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mb-4 group-hover:bg-brand group-hover:text-white transition-colors">
                    <Settings className="w-8 h-8 text-brand group-hover:text-white" />
                  </div>
                  <CardTitle>Entrada Manual</CardTitle>
                  <CardDescription>Recomendado para análises de ambientes isolados. Configure os dados passo a passo.</CardDescription>
                </CardHeader>
              </Card>

              <Card 
                className="cursor-pointer hover:border-purple-400 hover:shadow-md transition-all group"
                onClick={() => {
                  setInputMethod('planta');
                  setActiveTab('planta-data');
                }}
              >
                <CardHeader className="text-center">
                  <div className="mx-auto bg-purple-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                    <Layout className="w-8 h-8 text-purple-600 group-hover:text-white" />
                  </div>
                  <CardTitle>Análise de Planta</CardTitle>
                  <CardDescription>Recomendado para projetos completos. Upload da planta baixa para análise cognitiva.</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
              <div className="flex justify-center flex-1">
                <TabsList className="flex flex-wrap justify-center w-full max-w-4xl bg-white border border-slate-200 shadow-sm p-1 h-auto min-h-12">
                  {inputMethod === 'manual' && (
                    <>
                      <TabsTrigger value="projeto" className="data-[state=active]:bg-green-50 data-[state=active]:text-brand">
                        <Settings className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Projeto</span>
                      </TabsTrigger>
                      <TabsTrigger value="parametros" className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                        <Info className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Parâmetros</span>
                      </TabsTrigger>
                      <TabsTrigger value="simulacoes" className="data-[state=active]:bg-coral-50 data-[state=active]:text-orange-700">
                        <Map className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Simulações</span>
                      </TabsTrigger>
                      <TabsTrigger value="dashboard" className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Dashboard</span>
                      </TabsTrigger>
                    </>
                  )}
                  
                  {inputMethod === 'planta' && (
                    <>
                      <TabsTrigger value="planta-data" className="data-[state=active]:bg-brand/10 data-[state=active]:text-brand">
                        <Layout className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Análise</span>
                      </TabsTrigger>
                      <TabsTrigger value="planta-params" className="data-[state=active]:bg-brand/10 data-[state=active]:text-brand">
                        <Activity className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Critérios</span>
                      </TabsTrigger>
                      <TabsTrigger value="planta-dashboard" className="data-[state=active]:bg-brand/10 data-[state=active]:text-brand">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Dashboard</span>
                      </TabsTrigger>
                      <TabsTrigger value="planta-report" className="data-[state=active]:bg-brand/10 data-[state=active]:text-brand">
                        <FileText className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Relatório</span>
                      </TabsTrigger>
                    </>
                  )}
                </TabsList>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setInputMethod(null);
                  setActiveTab('projeto'); // Reset to default tab
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                Alterar Modo
              </Button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <TabsContent value="projeto">
                  <ProjectDataForm project={project} setProject={setProject} />
                </TabsContent>

                <TabsContent value="parametros">
                  <ParametersForm params={params} setParams={setParams} />
                </TabsContent>

                <TabsContent value="simulacoes">
                  <SimulationsTab 
                    project={project} 
                    params={params} 
                    results={simulationResults} 
                  />
                </TabsContent>

                <TabsContent value="dashboard">
                  <DashboardTab 
                    project={project} 
                    params={params} 
                    results={simulationResults}
                    currentResult={currentCityResult}
                  />
                </TabsContent>

                <TabsContent value="planta-data">
                  <FloorPlanTab 
                    roomData={roomData} 
                    setRoomData={setRoomData} 
                    analysis={plantaAnalysis} 
                    setAnalysis={setPlantaAnalysis}
                    file={plantaFile}
                    setFile={setPlantaFile}
                  />
                </TabsContent>

                <TabsContent value="planta-params">
                  <FloorPlanParamsTab 
                    params={plantaParams} 
                    setParams={setPlantaParams} 
                    roomData={roomData}
                    setRoomData={setRoomData}
                    rawCsvData={rawCsvData}
                    setRawCsvData={setRawCsvData}
                    activeSubTab={plantaSubTab}
                    setActiveSubTab={setPlantaSubTab}
                  />
                </TabsContent>

                <TabsContent value="planta-dashboard">
                  <PlantaDashboardTab 
                    rawCsvData={rawCsvData}
                  />
                </TabsContent>

                <TabsContent value="planta-report">
                  <PlantaReportTab 
                    roomData={roomData}
                    rawCsvData={rawCsvData}
                    floorPlanAnalysis={plantaAnalysis}
                    unifiedReport={unifiedAnalysis}
                    setUnifiedReport={setUnifiedAnalysis}
                  />
                </TabsContent>
              </motion.div>
            </AnimatePresence>
          </Tabs>
        )}
      </main>

      <ChatPopup 
        project={project} 
        currentResult={currentCityResult} 
        inputMethod={inputMethod}
      />

      <footer className="bg-white border-t border-slate-200 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© 2026 TermoBrasil - Ferramenta de Apoio à Decisão</p>
          <p className="mt-2 text-xs opacity-70">
            Aviso: Estimativa preliminar baseada em fatores simplificados. Não substitui projeto executivo por engenheiro qualificado.
          </p>
        </div>
      </footer>
    </div>
  );
}

