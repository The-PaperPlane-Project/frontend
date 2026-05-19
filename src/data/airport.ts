import type { AirportCity } from '../types/cabin';

export const BASE_AIRPORT: AirportCity = {
  id: 1,
  name: 'Самара',
  code: 'KUF',
};

export const getAirportLabel = (airport: AirportCity = BASE_AIRPORT): string => {
  return `${airport.name} ${airport.code}`;
};

export const isBaseAirport = (code: string): boolean => {
  return code.toUpperCase() === BASE_AIRPORT.code;
};
