export interface ProjectData {
  name: string;
  city: string;
  state: string;
  region: string;
  area: number;
  height: number;
  occupants: number;
  hoursPerDay: number;
  numWindows: number;
  windowWidth: number;
  windowHeight: number;
  totalGlazedArea: number;
  constructionType: string;
  insolationLevel: 'Baixo' | 'Médio' | 'Alto';
  usageType: string;
}

export interface ThermalParameters {
  btuPerSqMeter: number;
  btuPerPerson: number;
  glazingFactor: number; // BTU por m2 de vidro
  heightFactor: number; // Adicional por metro acima de 2.7m
  insolationFactor: number; // Multiplicador (1.0, 1.1, 1.2)
  regionalFactor: number;
  safetyMargin: number; // Porcentagem (ex: 0.1 para 10%)
}

export const SCENARIOS: Record<string, ThermalParameters> = {
  conservador: {
    btuPerSqMeter: 800,
    btuPerPerson: 800,
    glazingFactor: 1200,
    heightFactor: 100,
    insolationFactor: 1.2,
    regionalFactor: 1.1,
    safetyMargin: 0.2,
  },
  padrao: {
    btuPerSqMeter: 600,
    btuPerPerson: 600,
    glazingFactor: 1000,
    heightFactor: 50,
    insolationFactor: 1.1,
    regionalFactor: 1.0,
    safetyMargin: 0.1,
  },
  quente: {
    btuPerSqMeter: 900,
    btuPerPerson: 900,
    glazingFactor: 1500,
    heightFactor: 150,
    insolationFactor: 1.3,
    regionalFactor: 1.2,
    safetyMargin: 0.15,
  },
  eficiente: {
    btuPerSqMeter: 400,
    btuPerPerson: 400,
    glazingFactor: 600,
    heightFactor: 30,
    insolationFactor: 1.0,
    regionalFactor: 0.9,
    safetyMargin: 0.05,
  },
  alta_ocupacao: {
    btuPerSqMeter: 700,
    btuPerPerson: 1000,
    glazingFactor: 1000,
    heightFactor: 50,
    insolationFactor: 1.1,
    regionalFactor: 1.0,
    safetyMargin: 0.1,
  },
};

export function safeNumber(val: any, fallback: number = 0): number {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'number') return val;
  
  let s = String(val).trim();
  if (!s) return fallback;

  // Handle Brazilian/European format: 1.234,56 or 25,5
  if (s.includes(',') && !s.includes('.')) {
    s = s.replace(',', '.');
  } else if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      // 1.234,56 -> 1234.56
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      // 1,234.56 -> 1234.56 (US format)
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }

  const num = Number(s);
  return isNaN(num) ? fallback : num;
}

export function calculateThermalLoad(project: ProjectData, params: ThermalParameters, climateFactor: number = 1.0) {
  const area = safeNumber(project.area);
  const occupants = safeNumber(project.occupants);
  const height = safeNumber(project.height);
  const glazedArea = safeNumber(project.totalGlazedArea);
  
  const btuPerMeter = safeNumber(params.btuPerSqMeter, 600);
  const btuPerPerson = safeNumber(params.btuPerPerson, 600);
  const glazingFactor = safeNumber(params.glazingFactor, 1000);
  const heightFactor = safeNumber(params.heightFactor, 50);
  const safetyMargin = safeNumber(params.safetyMargin, 0.1);
  const regionalFactor = safeNumber(params.regionalFactor, 1.0);
  const climate = safeNumber(climateFactor, 1.0);

  // Use the slider value as base, but adjust for sun exposure if it's 'Alto'
  const effectiveBtuPerMeter = project.insolationLevel === 'Alto' 
    ? Math.max(btuPerMeter, 800) 
    : btuPerMeter;
    
  const areaLoad = area * effectiveBtuPerMeter;
  
  // Additional people (the base usually includes 2 people)
  const additionalOccupants = Math.max(0, occupants - 2);
  const occupantsLoad = additionalOccupants * btuPerPerson;
  
  // Glazing load: additive impact of windows
  const glazingLoad = glazedArea * glazingFactor;
  
  // Adicional por pé-direito (base 2.7m)
  const heightDiff = Math.max(0, height - 2.7);
  const heightLoad = heightDiff * heightFactor * area;
  
  // Base load sum
  let baseLoad = (areaLoad + occupantsLoad + glazingLoad + heightLoad);
  
  // Apply regional and climate factors
  const totalLoad = baseLoad * regionalFactor * climate * (1 + safetyMargin);
  
  const tr = totalLoad / 12000;
  
  return {
    baseLoad: isNaN(baseLoad) ? 0 : baseLoad,
    totalLoad: isNaN(totalLoad) ? 0 : totalLoad,
    tr: isNaN(tr) ? 0 : tr,
    breakdown: {
      area: isNaN(areaLoad) ? 0 : areaLoad,
      occupants: isNaN(occupantsLoad) ? 0 : occupantsLoad,
      glazing: isNaN(glazingLoad) ? 0 : glazingLoad,
      height: isNaN(heightLoad) ? 0 : heightLoad
    }
  };
}
