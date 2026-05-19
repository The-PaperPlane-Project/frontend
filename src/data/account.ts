import {
  defaultPassengers as databaseDefaultPassengers,
  defaultTickets as databaseDefaultTickets,
  storageKeys,
} from './database';
import type { Passenger, Ticket } from '../types/account';

export const PASSENGERS_STORAGE_KEY = storageKeys.passengers;
export const TICKETS_STORAGE_KEY = storageKeys.tickets;

export const defaultPassengers: Passenger[] = databaseDefaultPassengers;

export const defaultTickets: Ticket[] = databaseDefaultTickets;

export const normalizeLookupValue = (value: string): string => {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU');
};

export const getPassengerFullName = (passenger: Passenger): string => {
  return `${passenger.surname} ${passenger.name} ${passenger.patronymic}`.trim();
};

export const getPassengerIdentityKey = (passenger: Pick<
  Passenger,
  'surname' | 'name' | 'patronymic' | 'docType' | 'docNumber'
>): string => {
  return [
    normalizeLookupValue(passenger.surname),
    normalizeLookupValue(passenger.name),
    normalizeLookupValue(passenger.patronymic),
    passenger.docType,
    passenger.docNumber.replace(/\D/g, ''),
  ].join('|');
};

export const findDuplicatePassenger = (
  passengers: Passenger[],
  candidate: Pick<Passenger, 'surname' | 'name' | 'patronymic' | 'docType' | 'docNumber'>,
  excludedId?: string | null,
): Passenger | undefined => {
  const candidateKey = getPassengerIdentityKey(candidate);

  return passengers.find(
    (passenger) =>
      passenger.id !== excludedId && getPassengerIdentityKey(passenger) === candidateKey,
  );
};

export const hasPassengerTicketForFlight = (
  tickets: Ticket[],
  passengers: Passenger[],
  passenger: Passenger,
  flightId: number,
): boolean => {
  const identityKey = getPassengerIdentityKey(passenger);

  return tickets.some((ticket) => {
    if (ticket.flightId !== flightId) return false;

    const ticketPassenger = passengers.find((item) => item.id === ticket.passengerId);
    return ticketPassenger
      ? getPassengerIdentityKey(ticketPassenger) === identityKey
      : ticket.passengerId === passenger.id;
  });
};

export const formatDocInput = (type: Passenger['docType'], value: string): string => {
  const digits = value.replace(/\D/g, '');

  if (type === 'passport') {
    const passportNumber = digits.slice(0, 10);
    if (passportNumber.length <= 4) return passportNumber;
    return `${passportNumber.slice(0, 4)} ${passportNumber.slice(4)}`;
  }

  return digits.slice(0, 6);
};

export const formatDocDisplay = (type: Passenger['docType'], value: string): string => {
  if (type === 'passport' && value.length === 10) {
    return `${value.slice(0, 4)} ${value.slice(4)}`;
  }

  return value;
};
