export type CabinCellType = 'economy' | 'business' | 'first' | 'empty' | 'toilet';

export type SeatCabinClass = Exclude<CabinCellType, 'empty' | 'toilet'>;

export interface CabinCell {
  type: CabinCellType;
}

export interface Plane {
  id: number;
  name: string;
  model: string;
  typeLabel: string;
  cabinRows: number;
  cabinCols: number;
  cabinMatrix: CabinCell[][];
}

export interface AirportCity {
  id: number;
  name: string;
  code: string;
}
