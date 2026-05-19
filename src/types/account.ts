import type { SeatCabinClass } from './cabin';

export type PassengerType = 'adult' | 'child';

export type DocumentType = 'birth' | 'passport';

export interface Passenger {
  id: string;
  userId?: number | null;
  surname: string;
  name: string;
  patronymic: string;
  type: PassengerType;
  docType: DocumentType;
  docNumber: string;
}

export interface Ticket {
  id: string;
  userId?: number | null;
  flightId: number;
  flightNumber: string;
  airline: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  origin: string;
  destination: string;
  passengerId: string;
  passengerName: string;
  seatNumber?: string;
  cabinClass?: SeatCabinClass;
  price?: number;
  createdAt: string;
  isUsed?: boolean;
}

export interface UserAccount {
  id: number;
  email: string;
  role: 'user' | 'admin' | string;
}
