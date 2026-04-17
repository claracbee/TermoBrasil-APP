import { ProjectData, ThermalParameters, safeNumber } from "../lib/thermal-logic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Maximize, Sun, Wind } from "lucide-react";
import AIAssistantSection from "./AIAssistantSection";

interface Props {
  project: ProjectData;
  params: ThermalParameters;
  results: any[];
  currentResult: any;
}

const COLORS = ['#0bc950', '#10b981', '#f97316', '#8b5cf6', '#ef4444'];

export default function DashboardTab({ project, params, results, currentResult }: Props) {
  const pieData = [
    { name: 'Área', value: safeNumber(currentResult?.breakdown?.area) },
    { name: 'Ocupantes', value: safeNumber(currentResult?.breakdown?.occupants) },
    { name: 'Vidros', value: safeNumber(currentResult?.breakdown?.glazing) },
    { name: 'Pé-direito', value: safeNumber(currentResult?.breakdown?.height) },
  ];

  const radarData = [
    { subject: 'Área', A: (safeNumber(params?.btuPerSqMeter) / 1200) * 100 },
    { subject: 'Ocupação', A: (safeNumber(params?.btuPerPerson) / 1200) * 100 },
    { subject: 'Vidros', A: (safeNumber(params?.glazingFactor) / 2000) * 100 },
    { subject: 'Altura', A: (safeNumber(params?.heightFactor) / 300) * 100 },
    { subject: 'Insolação', A: (safeNumber(currentResult?.totalLoad) / 50000) * 100 },
  ].map(item => ({ ...item, A: isNaN(item.A) ? 0 : item.A }));

  const topCities = (results || []).slice(0, 8);

  const density = project?.area > 0 ? (safeNumber(currentResult?.totalLoad) / project.area) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm bg-green-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg text-brand">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Carga Total</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{(currentResult?.totalLoad || 0).toLocaleString()} <span className="text-sm font-normal text-slate-500">BTU/h</span></div>
            <div className="text-xs text-brand mt-1 font-medium">Estimativa para {project.city}</div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-blue-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                <Wind className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Capacidade</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{safeNumber(currentResult?.tr).toFixed(2)} <span className="text-sm font-normal text-slate-500">TR</span></div>
            <div className="text-xs text-blue-600 mt-1 font-medium">Toneladas de Refrigeração</div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-orange-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
                <Maximize className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Densidade</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{density.toFixed(0)} <span className="text-sm font-normal text-slate-500">BTU/m²</span></div>
            <div className="text-xs text-orange-600 mt-1 font-medium">Carga por área útil</div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-purple-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                <Sun className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fator Solar</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{project.insolationLevel}</div>
            <div className="text-xs text-purple-600 mt-1 font-medium">Nível de exposição</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Composição da Carga</CardTitle>
            <CardDescription>Distribuição proporcional das fontes de calor.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Perfil de Influência</CardTitle>
            <CardDescription>Análise de sensibilidade dos parâmetros configurados.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                <Radar
                  name="Influência"
                  dataKey="A"
                  stroke="#0bc950"
                  fill="#0bc950"
                  fillOpacity={0.6}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Comparativo de Capitais (Top 8)</CardTitle>
          <CardDescription>Carga térmica total em BTU/h para diferentes localidades.</CardDescription>
        </CardHeader>
        <CardContent className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topCities} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                angle={-45} 
                textAnchor="end" 
                interval={0} 
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                cursor={{ fill: '#f8fafc' }}
              />
              <Bar dataKey="totalLoad" fill="#0bc950" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <AIAssistantSection project={project} currentResult={currentResult} results={results} />
    </div>
  );
}
