export interface RoomData {
  room_name: string;
  area_m2: number;
  occupants: number;
  window_area_m2: number;
  insolation_level: string;
  equipment_load_W: number;
  thermal_load_BTUh: number;
}

export interface PlantaParams {
  targetTemp: number;
  safetyFactor: number;
  insolationWeight: number;
  occupancyWeight: number;
}
