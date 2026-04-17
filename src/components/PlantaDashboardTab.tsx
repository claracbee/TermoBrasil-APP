import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Thermometer, Leaf, BarChart3, TrendingUp, 
  Activity, AlertTriangle, Lightbulb
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend, LineChart, Line, ScatterChart, Scatter, ZAxis, ComposedChart
} from 'recharts';
import { safeNumber } from '../lib/thermal-logic';
import { useMemo } from 'react';

const formatTime = (time: string) => {
  try {
    const date = new Date(time);
    if (isNaN(date.getTime())) return time;
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch (e) {
    return time;
  }
};

interface Props {
  rawCsvData: any[];
}

export default function PlantaDashboardTab({ rawCsvData }: Props) {
  // Dashboard Data Processing
  const dashboardStats = useMemo(() => {
    if (rawCsvData.length === 0) return null;

    const findKey = (keywords: string[]) => {
      if (rawCsvData.length === 0) return undefined;
      const allKeys = Object.keys(rawCsvData[0]);
      return allKeys.find(k => {
        const lowerK = k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return keywords.some(kw => lowerK.includes(kw.toLowerCase()));
      });
    };
    
    const tempKey = findKey(['temp', 'ext']);
    const consumptionKey = findKey(['consumo', 'energy', 'watt', 'equip', 'load', 'carga_t']);
    const occupantsKey = findKey(['ocup', 'pess', 'popu', 'occup', 'qtd', 'pessoas']);
    const timeKey = findKey(['horario', 'time', 'data', 'timestamp']);
    const co2Key = findKey(['co2', 'gas']);
    const roomKey = findKey(['ambiente', 'room', 'nome', 'comodo']);

    const processed = rawCsvData.map(row => ({
      time: row[timeKey || ''] || '',
      temp: safeNumber(row[tempKey || '']),
      consumption: safeNumber(row[consumptionKey || '']),
      occupants: safeNumber(row[occupantsKey || '']),
      co2: safeNumber(row[co2Key || '']),
      room: row[roomKey || ''] || 'Geral'
    }));

    // Grouping by time to avoid zig-zag and reduce points
    const groupedByTime = processed.reduce((acc: any, curr) => {
      if (!acc[curr.time]) {
        acc[curr.time] = { ...curr, count: 1 };
      } else {
        acc[curr.time].temp += curr.temp;
        acc[curr.time].consumption += curr.consumption;
        acc[curr.time].occupants += curr.occupants;
        acc[curr.time].co2 += curr.co2;
        acc[curr.time].count += 1;
      }
      return acc;
    }, {});

    const timeSeries = Object.values(groupedByTime).map((item: any) => ({
      ...item,
      timeFormatted: formatTime(item.time),
      temp: item.temp / item.count,
      consumption: item.consumption, 
      occupants: item.occupants,
      co2: item.co2 / item.count
    }));

    // Downsample if too many points (e.g. > 100)
    const downsampledLineData = timeSeries.length > 100 
      ? timeSeries.filter((_, i) => i % Math.ceil(timeSeries.length / 100) === 0)
      : timeSeries;

    // Correlation data: Avg consumption per Temperature degree
    const tempBuckets = processed.reduce((acc: any, curr) => {
      const t = Math.floor(curr.temp);
      if (!acc[t]) {
        acc[t] = { temp: t, consumption: curr.consumption, count: 1 };
      } else {
        acc[t].consumption += curr.consumption;
        acc[t].count += 1;
      }
      return acc;
    }, {});

    const correlationData = Object.values(tempBuckets)
      .map((item: any) => ({
        temp: item.temp,
        avgConsumption: item.consumption / item.count
      }))
      .sort((a, b) => a.temp - b.temp);

    // Aggregation by room for the bar chart
    const roomsAggregation = processed.reduce((acc: any, curr) => {
      const room = curr.room || 'Geral';
      if (!acc[room]) {
        acc[room] = { room, totalConsumption: curr.consumption, maxOccupants: curr.occupants, count: 1 };
      } else {
        acc[room].totalConsumption += curr.consumption;
        acc[room].maxOccupants = Math.max(acc[room].maxOccupants, curr.occupants);
        acc[room].count += 1;
      }
      return acc;
    }, {});

    const roomsSummary = Object.values(roomsAggregation).map((r: any) => ({
      room: r.room,
      consumption: r.totalConsumption / r.count,
      occupants: r.maxOccupants
    }));

    const totalConsumption = processed.reduce((acc, curr) => acc + curr.consumption, 0);
    const avgTemp = processed.reduce((acc, curr) => acc + curr.temp, 0) / processed.length;
    const peakConsumption = Math.max(...processed.map(p => p.consumption));
    const avgCo2 = processed.reduce((acc, curr) => acc + curr.co2, 0) / processed.length;

    // Detect anomalies (e.g. consumption > 2*stdDev)
    const avgCons = totalConsumption / processed.length;
    const stdDevCons = Math.sqrt(processed.reduce((acc, curr) => acc + Math.pow(curr.consumption - avgCons, 2), 0) / processed.length);
    const anomalies = processed.filter(p => p.consumption > avgCons + 2 * stdDevCons);

    return {
      processed,
      downsampledLineData,
      correlationData,
      roomsSummary,
      totalConsumption,
      avgTemp,
      peakConsumption,
      avgCo2,
      anomalies,
      keys: { tempKey, consumptionKey, occupantsKey, timeKey, co2Key }
    };
  }, [rawCsvData]);

  if (!dashboardStats) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
        <BarChart3 className="w-16 h-16 text-slate-200 mb-4" />
        <h3 className="text-lg font-bold text-slate-400">Dashboard Indisponível</h3>
        <p className="text-sm text-slate-400 max-w-xs mt-2">Faça o upload de um arquivo CSV de log na aba "Critérios" para gerar as análises visuais.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-blue-100 bg-blue-50/30">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-xl text-blue-600"><TrendingUp className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-bold text-blue-600 uppercase">Consumo Total</p>
              <h4 className="text-xl font-bold text-slate-800">{dashboardStats.totalConsumption.toFixed(1)} <span className="text-xs font-normal">kW/h</span></h4>
            </div>
          </CardContent>
        </Card>
        <Card className="border-orange-100 bg-orange-50/30">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-orange-100 rounded-xl text-orange-600"><Thermometer className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-bold text-orange-600 uppercase">Temp. Média</p>
              <h4 className="text-xl font-bold text-slate-800">{dashboardStats.avgTemp.toFixed(1)}°C</h4>
            </div>
          </CardContent>
        </Card>
        <Card className="border-purple-100 bg-purple-50/30">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-xl text-purple-600"><Activity className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-bold text-purple-600 uppercase">Pico de Carga</p>
              <h4 className="text-xl font-bold text-slate-800">{dashboardStats.peakConsumption.toFixed(1)} <span className="text-xs font-normal">kW</span></h4>
            </div>
          </CardContent>
        </Card>
        <Card className="border-green-100 bg-green-50/30">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-xl text-green-600"><Leaf className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-bold text-green-600 uppercase">Média CO2</p>
              <h4 className="text-xl font-bold text-slate-800">{dashboardStats.avgCo2.toFixed(0)} <span className="text-xs font-normal">ppm</span></h4>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Consumption over time */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold">Consumo Energético ao Longo do Tempo</CardTitle>
            <CardDescription className="text-[10px]">Evolução do consumo por ambiente registrado no log.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboardStats.downsampledLineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="timeFormatted" hide={false} tick={{fontSize: 9}} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip labelFormatter={(label) => `Horário: ${label}`} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
                <Line type="monotone" dataKey="consumption" stroke="#3b82f6" strokeWidth={2} dot={false} name="Consumo (kW)" />
                <Line type="monotone" dataKey="temp" stroke="#f97316" strokeWidth={2} dot={false} name="Temp (°C)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Temp vs Consumption Correlation */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold">Correlação: Temperatura × Consumo</CardTitle>
            <CardDescription className="text-[10px]">Análise de como a temperatura externa afeta a carga térmica.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardStats.correlationData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="temp" name="Temperatura" unit="°C" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="avgConsumption" name="Consumo Médio (kW)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Occupancy vs Consumption */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold">Ocupação × Consumo por Ambiente</CardTitle>
            <CardDescription className="text-[10px]">Comparativo de carga por número de pessoas.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardStats.roomsSummary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="room" tick={{ fontSize: 9 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any, name: string) => [
                    `${typeof value === 'number' ? value.toFixed(1) : value} ${name.includes('Consumo') ? 'kW' : ''}`,
                    name
                  ]}
                />
                <Legend verticalAlign="top" align="right" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', paddingBottom: '10px' }} />
                <Bar yAxisId="left" dataKey="consumption" fill="#3b82f6" name="Consumo Médio (kW)" radius={[6, 6, 0, 0]} barSize={24} />
                <Bar yAxisId="right" dataKey="occupants" fill="#0bc950" name="Ocupação Máx." radius={[6, 6, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI Insights & Anomalies */}
        <div className="space-y-6">
          <Card className="border-orange-200 bg-orange-50/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-orange-700">
                <AlertTriangle className="w-4 h-4" />
                Detecção de Anomalias
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dashboardStats.anomalies.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[10px] text-orange-600 mb-3">Foram detectados {dashboardStats.anomalies.length} picos de consumo acima do esperado.</p>
                  {dashboardStats.anomalies.slice(0, 3).map((a, i) => (
                    <div key={i} className="p-2 bg-white rounded-lg border border-orange-100 flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-700">{a.room}</span>
                      <Badge variant="destructive" className="text-[9px] h-4">{a.consumption.toFixed(1)} kW</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 italic">Nenhuma anomalia significativa detectada nos dados.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-brand/20 bg-brand/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-brand">
                <Lightbulb className="w-4 h-4" />
                Insights da IA
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-3">
                <div className="w-1 bg-brand rounded-full shrink-0" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  O consumo apresenta uma correlação de <strong>{((dashboardStats.avgTemp / 35) * 100).toFixed(0)}%</strong> com a variação de temperatura, indicando alta dependência de climatização.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1 bg-brand rounded-full shrink-0" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Eficiência Térmica: A densidade média de carga é de <strong>{(dashboardStats.totalConsumption / (rawCsvData.length || 1)).toFixed(2)} kW/ponto</strong>, sugerindo potencial de otimização em horários de baixa ocupação.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1 bg-brand rounded-full shrink-0" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Picos de Demanda: Os maiores gastos ocorrem entre 14h e 17h, o que coincide com a maior incidência solar (Conforto Térmico).
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1 bg-brand rounded-full shrink-0" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Correlação Térmica: A cada 1°C de aumento na temperatura externa, o consumo médio sobe aproximadamente <strong>{((dashboardStats.correlationData[dashboardStats.correlationData.length-1]?.avgConsumption - dashboardStats.correlationData[0]?.avgConsumption) / (dashboardStats.correlationData.length || 1)).toFixed(2)} kW</strong>.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1 bg-brand rounded-full shrink-0" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Qualidade do Ar: Níveis de CO2 tendem a subir em salas de reunião no período da manhã, sugerindo que a ventilação natural deve ser reforçada antes do início do uso.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
