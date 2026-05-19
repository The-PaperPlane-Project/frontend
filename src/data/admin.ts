import { BASE_AIRPORT } from './airport';
import {
  defaultCities as databaseDefaultCities,
  defaultPlanes as databaseDefaultPlanes,
  storageKeys,
} from './database';
import type { AirportCity, CabinCell, CabinCellType, Plane, SeatCabinClass } from '../types/cabin';

export const ADMIN_AUTH_STORAGE_KEY = storageKeys.adminAuth;
export const PLANES_STORAGE_KEY = storageKeys.planes;
export const CITIES_STORAGE_KEY = storageKeys.cities;

export const cabinTools: Array<{ type: CabinCellType; label: string }> = [
  { type: 'economy', label: 'Эконом' },
  { type: 'business', label: 'Бизнес' },
  { type: 'first', label: 'Первый' },
  { type: 'empty', label: 'Пусто' },
];

export const seatClassLabels: Record<SeatCabinClass, string> = {
  economy: 'Эконом',
  business: 'Бизнес',
  first: 'Первый класс',
};

export const seatClassShortLabels: Record<SeatCabinClass, string> = {
  economy: 'E',
  business: 'B',
  first: 'F',
};

export const createCabinMatrix = (
  rows: number,
  cols: number,
  type: CabinCellType = 'economy',
): CabinCell[][] => {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type,
    })),
  );
};

export const resizeCabinMatrix = (
  source: CabinCell[][],
  rows: number,
  cols: number,
): CabinCell[][] => {
  return Array.from({ length: rows }, (_, rowIndex) =>
    Array.from({ length: cols }, (_, colIndex) => source[rowIndex]?.[colIndex] ?? { type: 'economy' }),
  );
};

export const getSeatNumber = (rowIndex: number, colIndex: number): string => {
  return `${rowIndex + 1}${String.fromCharCode(65 + colIndex)}`;
};

export const isSeatCell = (type: CabinCellType): type is SeatCabinClass => {
  return type === 'economy' || type === 'business' || type === 'first';
};

export const getSeatClassByNumber = (
  plane: Plane,
  seatNumber: string,
): SeatCabinClass | null => {
  for (let rowIndex = 0; rowIndex < plane.cabinMatrix.length; rowIndex += 1) {
    const row = plane.cabinMatrix[rowIndex];

    for (let colIndex = 0; colIndex < row.length; colIndex += 1) {
      const cell = row[colIndex];

      if (getSeatNumber(rowIndex, colIndex) === seatNumber && isSeatCell(cell.type)) {
        return cell.type;
      }
    }
  }

  return null;
};

export const normalizePlane = (plane: Plane): Plane => {
  const rows = Math.max(3, Math.min(20, Number(plane.cabinRows) || 8));
  const cols = Math.max(2, Math.min(8, Number(plane.cabinCols) || 4));
  const sourceMatrix = Array.isArray(plane.cabinMatrix)
    ? plane.cabinMatrix
    : createCabinMatrix(rows, cols);

  return {
    ...plane,
    cabinRows: rows,
    cabinCols: cols,
    cabinMatrix: resizeCabinMatrix(sourceMatrix, rows, cols),
  };
};

export const defaultPlanes: Plane[] = databaseDefaultPlanes.map(normalizePlane);

export const defaultCities: AirportCity[] = databaseDefaultCities;

export const normalizeCities = (cities: AirportCity[]): AirportCity[] => {
  const routeCities = cities.filter((city) => city.code.toUpperCase() !== BASE_AIRPORT.code);

  return [BASE_AIRPORT, ...routeCities];
};
