import { ProjectData, ThermalParameters } from "../lib/thermal-logic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LatLngExpression } from 'leaflet';

interface Props {
  project: ProjectData;
  params: ThermalParameters;
  results: any[];
}

export default function SimulationsTab({ project, params, results }: Props) {
  if (!results || results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
        <CardTitle className="text-slate-400">Dados de Simulação não carregados</CardTitle>
      </div>
    );
  }

  const maxLoad = results[0]?.totalLoad || 1;
  const minLoad = results[results.length - 1]?.totalLoad || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-slate-200 shadow-sm overflow-hidden h-[500px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Mapa de Calor Regional</CardTitle>
            <CardDescription>Distribuição da carga térmica estimada nas capitais brasileiras.</CardDescription>
          </CardHeader>
          <CardContent className="p-0 h-full">
            <MapContainer 
              center={[-15.78, -47.93] as LatLngExpression} 
              zoom={4} 
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {results.map((res) => {
                const intensity = (res.totalLoad - minLoad) / (maxLoad - minLoad || 1);
                const color = intensity > 0.7 ? '#ef4444' : intensity > 0.4 ? '#f97316' : '#22c55e';
                
                return (
                  <CircleMarker
                    key={res.name}
                    center={[res.lat, res.lng] as LatLngExpression}
                    radius={8 + intensity * 12}
                    pathOptions={{ color, fillColor: color, fillOpacity: 0.6 }}
                  >
                    <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                      <div className="font-sans">
                        <p className="font-bold">{res.name}</p>
                        <p className="text-xs">{(res.totalLoad || 0).toLocaleString()} BTU/h</p>
                        <p className="text-xs text-slate-500">{res.tr.toFixed(2)} TR</p>
                      </div>
                    </Tooltip>
                    <Popup>
                      <div className="space-y-1">
                        <h4 className="font-bold border-b pb-1">{res.name} - {res.state}</h4>
                        <p className="text-sm">Carga Total: <strong>{(res.totalLoad || 0).toLocaleString()} BTU/h</strong></p>
                        <p className="text-sm">Capacidade: <strong>{res.tr.toFixed(2)} TR</strong></p>
                        <p className="text-xs text-slate-500">Fator Climático: {res.climateFactor}x</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
          <CardHeader>
            <CardTitle className="text-lg">Ranking de Carga</CardTitle>
            <CardDescription>Capitais com maior demanda térmica para este projeto.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto p-0">
            <Table>
              <TableHeader className="bg-slate-50 sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead className="text-right">BTU/h</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((res, idx) => (
                  <TableRow key={res.name} className={res.name === project.city ? "bg-blue-50" : ""}>
                    <TableCell className="font-medium text-slate-400">{idx + 1}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{res.name}</span>
                        <span className="text-[10px] text-slate-500">{res.region}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {(res.totalLoad || 0).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Análise Comparativa Regional</CardTitle>
          <CardDescription>Diferenças percentuais em relação à média nacional.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'].map(region => {
              const regionResults = results.filter(r => r.region === region);
              const avg = regionResults.reduce((acc, r) => acc + r.totalLoad, 0) / regionResults.length;
              const nationalAvg = results.reduce((acc, r) => acc + r.totalLoad, 0) / results.length;
              const diff = ((avg / nationalAvg) - 1) * 100;
              
              return (
                <div key={region} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col items-center text-center">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">{region}</span>
                  <span className="text-lg font-bold text-slate-800">{(avg || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  <span className="text-[10px] text-slate-500 mb-2">BTU/h (Média)</span>
                  <Badge variant={diff > 0 ? "destructive" : "default"} className={diff <= 0 ? "bg-green-100 text-green-700 hover:bg-green-100 border-green-200" : ""}>
                    {diff > 0 ? '+' : ''}{diff.toFixed(1)}%
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
