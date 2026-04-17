import { ProjectData, safeNumber } from "../lib/thermal-logic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { capitals } from "../data/brazil-capitals";

interface Props {
  project: ProjectData;
  setProject: (p: ProjectData) => void;
}

export default function ProjectDataForm({ project, setProject }: Props) {
  const handleChange = (field: keyof ProjectData, value: any) => {
    const sanitizedValue = (field === 'name' || field === 'city' || field === 'state' || field === 'region' || field === 'constructionType' || field === 'insolationLevel' || field === 'usageType') 
      ? value 
      : safeNumber(value);

    const newProject = { ...project, [field]: sanitizedValue };
    
    // Auto-calculate glazed area if dimensions change
    if (field === 'windowWidth' || field === 'windowHeight' || field === 'numWindows') {
      newProject.totalGlazedArea = safeNumber(newProject.numWindows) * safeNumber(newProject.windowWidth) * safeNumber(newProject.windowHeight);
    }
    
    setProject(newProject);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Identificação e Localização</CardTitle>
          <CardDescription>Dados básicos do projeto e sua localização geográfica.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Projeto</Label>
            <Input 
              id="name" 
              value={project.name} 
              onChange={(e) => handleChange('name', e.target.value)} 
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Select 
                value={project.city} 
                onValueChange={(v) => {
                  const cap = capitals.find(c => c.name === v);
                  if (cap) {
                    setProject({ ...project, city: v, state: cap.state, region: cap.region });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a cidade" />
                </SelectTrigger>
                <SelectContent>
                  {capitals.map(c => (
                    <SelectItem key={c.name} value={c.name}>{c.name} - {c.state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Uso do Ambiente</Label>
              <Select value={project.usageType} onValueChange={(v) => handleChange('usageType', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Residencial">Residencial</SelectItem>
                  <SelectItem value="Escritório">Escritório</SelectItem>
                  <SelectItem value="Comercial">Comercial</SelectItem>
                  <SelectItem value="Data Center">Data Center</SelectItem>
                  <SelectItem value="Industrial">Industrial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo Construtivo</Label>
              <Select value={project.constructionType} onValueChange={(v) => handleChange('constructionType', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Alvenaria Convencional">Alvenaria Convencional</SelectItem>
                  <SelectItem value="Drywall / Light Steel Frame">Drywall / LSF</SelectItem>
                  <SelectItem value="Concreto Moldado">Concreto Moldado</SelectItem>
                  <SelectItem value="Madeira / Container">Madeira / Container</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Nível de Insolação</Label>
              <Select value={project.insolationLevel} onValueChange={(v) => handleChange('insolationLevel', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Baixo">Baixo (Sombra/Sul)</SelectItem>
                  <SelectItem value="Médio">Médio (Leste/Oeste)</SelectItem>
                  <SelectItem value="Alto">Alto (Norte/Topo)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Dimensões e Ocupação</CardTitle>
          <CardDescription>Parâmetros físicos e de utilização do espaço.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="area">Área (m²)</Label>
              <Input 
                id="area" 
                type="number" 
                value={project.area} 
                onChange={(e) => handleChange('area', Number(e.target.value))} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Pé-direito (m)</Label>
              <Input 
                id="height" 
                type="number" 
                step="0.1"
                value={project.height} 
                onChange={(e) => handleChange('height', Number(e.target.value))} 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="occupants">Ocupantes (pessoas)</Label>
              <Input 
                id="occupants" 
                type="number" 
                value={project.occupants} 
                onChange={(e) => handleChange('occupants', Number(e.target.value))} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hours">Uso Diário (horas)</Label>
              <Input 
                id="hours" 
                type="number" 
                value={project.hoursPerDay} 
                onChange={(e) => handleChange('hoursPerDay', Number(e.target.value))} 
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold mb-3">Aberturas e Vidros</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="numWindows">Qtd Janelas</Label>
                <Input 
                  id="numWindows" 
                  type="number" 
                  value={project.numWindows} 
                  onChange={(e) => handleChange('numWindows', Number(e.target.value))} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="winW">Largura (m)</Label>
                <Input 
                  id="winW" 
                  type="number" 
                  step="0.1"
                  value={project.windowWidth} 
                  onChange={(e) => handleChange('windowWidth', Number(e.target.value))} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="winH">Altura (m)</Label>
                <Input 
                  id="winH" 
                  type="number" 
                  step="0.1"
                  value={project.windowHeight} 
                  onChange={(e) => handleChange('windowHeight', Number(e.target.value))} 
                />
              </div>
            </div>
            <div className="mt-3 p-2 bg-slate-50 rounded text-xs text-slate-600 flex justify-between items-center">
              <span>Área Envidraçada Total:</span>
              <span className="font-bold text-slate-900">{project.totalGlazedArea.toFixed(2)} m²</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
