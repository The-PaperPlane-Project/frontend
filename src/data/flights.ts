import { BASE_AIRPORT } from './airport';
import {
  DEFAULT_BASE_PRICE,
  DEFAULT_PLANE_ID as DATABASE_DEFAULT_PLANE_ID,
  defaultFlightSeeds,
  storageKeys,
} from './database';
import type { SeatCabinClass } from '../types/cabin';
import { createDateTime } from '../utils/date';

export const FLIGHTS_STORAGE_KEY = storageKeys.flights;
export const DEFAULT_PLANE_ID = DATABASE_DEFAULT_PLANE_ID;
export const DEFAULT_FLIGHT_BASE_PRICE = DEFAULT_BASE_PRICE;

export const cabinClassPriceMultipliers: Record<SeatCabinClass, number> = {
  economy: 1,
  business: 2.5,
  first: 5,
};

export type FlightStatus =
  | 'registration'
  | 'registration_closed'
  | 'delayed'
  | 'arrived'
  | 'in_flight'
  | null;

export const flightStatusOptions: Array<{
  value: Exclude<FlightStatus, null>;
  label: string;
}> = [
  { value: 'registration', label: 'Регистрация' },
  { value: 'registration_closed', label: 'Регистрация закончена' },
  { value: 'delayed', label: 'Задержан' },
  { value: 'arrived', label: 'Прибыл' },
  { value: 'in_flight', label: 'В полете' },
];

export type FlightType = 'departure' | 'arrival';

export interface Flight {
  id: number;
  timeDeparture: string;
  timeArrival: string;
  flightNumber: string;
  airline: string;
  direction: string;
  route: string;
  originCity: string;
  originCode: string;
  destinationCity: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  status: FlightStatus;
  isDeparture: boolean;
  planeId: number;
  basePrice: number;
  timestamp: number;
  arrivalTimestamp: number;
}

type FlightDraft = Omit<
  Flight,
  | 'timeDeparture'
  | 'timeArrival'
  | 'direction'
  | 'route'
  | 'planeId'
  | 'basePrice'
  | 'timestamp'
  | 'arrivalTimestamp'
> & {
  planeId?: number;
  basePrice?: number;
};

const normalizePrice = (price: number | undefined): number => {
  const normalizedPrice = Math.round(Number(price));

  return Number.isFinite(normalizedPrice) && normalizedPrice > 0
    ? normalizedPrice
    : DEFAULT_FLIGHT_BASE_PRICE;
};

const formatScheduleDate = (date: string, time: string): string => {
  const [, month, day] = date.split('-');
  return `${time} ${day}.${month}`;
};

export const createFlight = (flight: FlightDraft): Flight => {
  const originCity = flight.isDeparture ? BASE_AIRPORT.name : flight.originCity;
  const originCode = flight.isDeparture ? BASE_AIRPORT.code : flight.originCode;
  const destinationCity = flight.isDeparture ? flight.destinationCity : BASE_AIRPORT.name;
  const destinationCode = flight.isDeparture ? flight.destinationCode : BASE_AIRPORT.code;

  return {
    ...flight,
    originCity,
    originCode,
    destinationCity,
    destinationCode,
    planeId: flight.planeId ?? DEFAULT_PLANE_ID,
    basePrice: normalizePrice(flight.basePrice),
    timeDeparture: formatScheduleDate(flight.departureDate, flight.departureTime),
    timeArrival: formatScheduleDate(flight.arrivalDate, flight.arrivalTime),
    route: `${originCity} - ${destinationCity}`,
    direction: flight.isDeparture
      ? `${destinationCity} ${destinationCode}`
      : `${originCity} ${originCode}`,
    timestamp: createDateTime(flight.departureDate, flight.departureTime),
    arrivalTimestamp: createDateTime(flight.arrivalDate, flight.arrivalTime),
  };
};

export const normalizeFlight = (flight: Flight): Flight => {
  return createFlight({
    id: flight.id,
    departureDate: flight.departureDate,
    departureTime: flight.departureTime,
    arrivalDate: flight.arrivalDate,
    arrivalTime: flight.arrivalTime,
    flightNumber: flight.flightNumber,
    airline: flight.airline,
    originCity: flight.originCity,
    originCode: flight.originCode,
    destinationCity: flight.destinationCity,
    destinationCode: flight.destinationCode,
    status: flight.status,
    isDeparture: flight.isDeparture,
    planeId: flight.planeId,
    basePrice: flight.basePrice,
  });
};

export const normalizeFlights = (source: Flight[]): Flight[] => {
  return source.map(normalizeFlight);
};

export const defaultFlights: Flight[] = defaultFlightSeeds.map(createFlight);

export const flights = defaultFlights;

export const getStatusText = (status: FlightStatus): string => {
  if (!status) return 'Регистрация не началась';

  return flightStatusOptions.find((option) => option.value === status)?.label ?? status;
};

export const getStatusClass = (status: FlightStatus): string => {
  switch (status) {
    case 'registration':
      return 'status-registration';
    case 'registration_closed':
      return 'status-closed';
    case 'delayed':
      return 'status-delayed';
    case 'arrived':
      return 'status-arrived';
    case 'in_flight':
      return 'status-in-flight';
    default:
      return 'status-empty';
  }
};

export const getCabinClassPrice = (
  basePrice: number,
  cabinClass: SeatCabinClass | null | undefined,
): number => {
  const multiplier = cabinClass ? cabinClassPriceMultipliers[cabinClass] : 1;

  return Math.round(normalizePrice(basePrice) * multiplier);
};

export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(price);
};
