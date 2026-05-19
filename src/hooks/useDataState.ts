import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useState } from 'react';
import { airportDataSource } from '../data/storage';

type StateSetter<T> = Dispatch<SetStateAction<T>>;

export const useDataState = <T,>(key: string, initialValue: T): [T, StateSetter<T>] => {
  const [value, setValue] = useState<T>(() => airportDataSource.read(key, initialValue));

  useEffect(() => {
    const syncValue = () => setValue(airportDataSource.read(key, initialValue));
    return airportDataSource.subscribe(key, syncValue);
  }, [initialValue, key]);

  const setStoredValue: StateSetter<T> = (nextValue) => {
    setValue((currentValue) => {
      const resolvedValue =
        typeof nextValue === 'function'
          ? (nextValue as (currentValue: T) => T)(currentValue)
          : nextValue;

      airportDataSource.write(key, resolvedValue);
      return resolvedValue;
    });
  };

  return [value, setStoredValue];
};
