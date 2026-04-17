import { ThermalParameters, SCENARIOS } from "../lib/thermal-logic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Info } from "lucide-react";

interface Props {
  params: ThermalParameters;
  setParams: (p: ThermalParameters) => void;
}

export default function ParametersForm({ params, setParams }: Props) {
  const handleScenarioChange = (scenarioKey: string) => {
    setParams(SCENARIOS[scenarioKey]);
  };

  const updateParam = (field: keyof ThermalParameters, value: number) => {
    setParams({ ...params, [field]: isNaN(value) ? 0 : value });
  };

  return (
    <div className="space-y-6">
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-lg">Cenários Pré-definidos</CardTitle>
            <CardDescription>Escolha um perfil de premissas para agilizar o cálculo.</CardDescription>
          </div>
          <div className="flex gap-2">
            {Object.keys(SCENARIOS).map(key => (
              <button
                key={key}
                onClick={() => handleScenarioChange(key)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  JSON.stringify(SCENARIOS[key]) === JSON.stringify(params)
                    ? 'bg-brand text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {key.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-md">Fatores de Carga</CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-sm font-medium">BTU por m²</Label>
                <Badge variant="secondary">{params.btuPerSqMeter} BTU</Badge>
              </div>
              <Slider 
                value={[params.btuPerSqMeter]} 
                min={300} max={1200} step={50}
                onValueChange={(v: number[]) => updateParam('btuPerSqMeter', v[0])}
              />
              <p className="text-[10px] text-slate-400">Carga base por área de piso.</p>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-sm font-medium">BTU por Pessoa</Label>
                <Badge variant="secondary">{params.btuPerPerson} BTU</Badge>
              </div>
              <Slider 
                value={[params.btuPerPerson]} 
                min={300} max={1200} step={50}
                onValueChange={(v: number[]) => updateParam('btuPerPerson', v[0])}
              />
              <p className="text-[10px] text-slate-400">Calor sensível e latente por ocupante.</p>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-sm font-medium">Influência Envidraçada (BTU/m²)</Label>
                <Badge variant="secondary">{params.glazingFactor} BTU</Badge>
              </div>
              <Slider 
                value={[params.glazingFactor]} 
                min={400} max={2000} step={100}
                onValueChange={(v: number[]) => updateParam('glazingFactor', v[0])}
              />
              <p className="text-[10px] text-slate-400">Impacto da radiação solar através de vidros.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-md">Ajustes e Margens</CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-sm font-medium">Adicional Pé-direito (BTU/m/m²)</Label>
                <Badge variant="secondary">{params.heightFactor} BTU</Badge>
              </div>
              <Slider 
                value={[params.heightFactor]} 
                min={0} max={300} step={10}
                onValueChange={(v: number[]) => updateParam('heightFactor', v[0])}
              />
              <p className="text-[10px] text-slate-400">Acréscimo por metro acima de 2.7m.</p>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-sm font-medium">Margem de Segurança (%)</Label>
                <Badge variant="secondary">{(params.safetyMargin * 100).toFixed(0)}%</Badge>
              </div>
              <Slider 
                value={[params.safetyMargin * 100]} 
                min={0} max={40} step={5}
                onValueChange={(v: number[]) => updateParam('safetyMargin', v[0] / 100)}
              />
              <p className="text-[10px] text-slate-400">Fator de reserva para picos e incertezas.</p>
            </div>

            <div className="p-4 bg-green-50 rounded-lg border border-green-100 flex gap-3">
              <Info className="w-5 h-5 text-brand shrink-0" />
              <div className="text-xs text-green-700 leading-relaxed">
                <strong>Dica Técnica:</strong> Para ambientes com muitos equipamentos eletrônicos, considere aumentar o BTU/m² ou adicionar uma carga manual de 300-500 BTU por computador/servidor.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
