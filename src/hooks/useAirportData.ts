import { useEffect, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  CITIES_STORAGE_KEY,
  defaultCities,
  defaultPlanes,
  normalizeCities,
  normalizePlane,
  PLANES_STORAGE_KEY,
} from '../data/admin';
import {
  defaultPassengers,
  defaultTickets,
  PASSENGERS_STORAGE_KEY,
  TICKETS_STORAGE_KEY,
} from '../data/account';
import { getCurrentUserId, subscribeSessionChange } from '../data/session';
import { defaultFlights, FLIGHTS_STORAGE_KEY, normalizeFlights } from '../data/flights';
import { defaultUsers, storageKeys } from '../data/database';
import type { Passenger, Ticket, UserAccount } from '../types/account';
import type { AirportCity, Plane } from '../types/cabin';
import type { Flight } from '../data/flights';
import { useDataState } from './useDataState';

type StateSetter<T> = Dispatch<SetStateAction<T>>;

const useCurrentUserId = () => {
  const [userId, setUserId] = useState<number | null>(() => getCurrentUserId());

  useEffect(() => {
    return subscribeSessionChange(() => setUserId(getCurrentUserId()));
  }, []);

  return userId;
};

const belongsToUser = <T extends { userId?: number | null }>(item: T, userId: number | null) => {
  if (!userId) return !item.userId;
  return item.userId === userId;
};

const attachUserId = <T extends { userId?: number | null }>(items: T[], userId: number | null): T[] => {
  if (!userId) return items.map((item) => ({ ...item, userId: item.userId ?? null }));
  return items.map((item) => ({ ...item, userId }));
};

export const useFlights = () => {
  const [storedFlights, setFlights] = useDataState<Flight[]>(
    FLIGHTS_STORAGE_KEY,
    defaultFlights,
  );
  const flights = useMemo(() => normalizeFlights(storedFlights), [storedFlights]);

  return [flights, setFlights] as const;
};

export const usePlanes = () => {
  const [storedPlanes, setPlanes] = useDataState<Plane[]>(
    PLANES_STORAGE_KEY,
    defaultPlanes,
  );
  const planes = useMemo(() => storedPlanes.map(normalizePlane), [storedPlanes]);

  return [planes, setPlanes] as const;
};

export const useCities = () => {
  const [storedCities, setCities] = useDataState<AirportCity[]>(
    CITIES_STORAGE_KEY,
    defaultCities,
  );
  const cities = useMemo(() => normalizeCities(storedCities), [storedCities]);

  return [cities, setCities] as const;
};

export const useTickets = () => {
  const currentUserId = useCurrentUserId();
  const [storedTickets, setStoredTickets] = useDataState<Ticket[]>(
    TICKETS_STORAGE_KEY,
    defaultTickets,
  );

  const tickets = useMemo(
    () => storedTickets.filter((ticket) => belongsToUser(ticket, currentUserId)),
    [currentUserId, storedTickets],
  );

  const setTickets: StateSetter<Ticket[]> = (nextValue) => {
    setStoredTickets((allTickets) => {
      const currentUserTickets = allTickets.filter((ticket) => belongsToUser(ticket, currentUserId));
      const nextUserTickets = typeof nextValue === 'function'
        ? (nextValue as (currentValue: Ticket[]) => Ticket[])(currentUserTickets)
        : nextValue;
      const otherTickets = allTickets.filter((ticket) => !belongsToUser(ticket, currentUserId));

      return [...otherTickets, ...attachUserId(nextUserTickets, currentUserId)];
    });
  };

  return [tickets, setTickets] as const;
};

export const usePassengers = () => {
  const currentUserId = useCurrentUserId();
  const [storedPassengers, setStoredPassengers] = useDataState<Passenger[]>(
    PASSENGERS_STORAGE_KEY,
    defaultPassengers,
  );

  const passengers = useMemo(
    () => storedPassengers.filter((passenger) => belongsToUser(passenger, currentUserId)),
    [currentUserId, storedPassengers],
  );

  const setPassengers: StateSetter<Passenger[]> = (nextValue) => {
    setStoredPassengers((allPassengers) => {
      const currentUserPassengers = allPassengers.filter((passenger) =>
        belongsToUser(passenger, currentUserId),
      );
      const nextUserPassengers = typeof nextValue === 'function'
        ? (nextValue as (currentValue: Passenger[]) => Passenger[])(currentUserPassengers)
        : nextValue;
      const otherPassengers = allPassengers.filter((passenger) =>
        !belongsToUser(passenger, currentUserId),
      );

      return [...otherPassengers, ...attachUserId(nextUserPassengers, currentUserId)];
    });
  };

  return [passengers, setPassengers] as const;
};

export const useAllTickets = () => {
  const [storedTickets, setStoredTickets] = useDataState<Ticket[]>(
    TICKETS_STORAGE_KEY,
    defaultTickets,
  );

  return [storedTickets, setStoredTickets] as const;
};

export const useAllPassengers = () => {
  const [storedPassengers, setStoredPassengers] = useDataState<Passenger[]>(
    PASSENGERS_STORAGE_KEY,
    defaultPassengers,
  );

  return [storedPassengers, setStoredPassengers] as const;
};

export const useUsers = () => {
  const [storedUsers, setStoredUsers] = useDataState<UserAccount[]>(
    storageKeys.users,
    defaultUsers,
  );

  return [storedUsers, setStoredUsers] as const;
};

export const useAdminAuth = () => {
  // Админская авторизация больше не хранится в localStorage.
  // При каждом открытии /admin нужно вводить логин и пароль заново.
  return useState<boolean>(false);
};
