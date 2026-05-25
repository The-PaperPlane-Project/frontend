export const toIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const parseIsoDate = (isoDate: string): Date => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const createDateTime = (isoDate: string, time: string): number => {
  const [year, month, day] = isoDate.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);

  return new Date(year, month - 1, day, hours, minutes).getTime();
};

export const isIsoDateBeforeToday = (isoDate: string): boolean => {
  const date = parseIsoDate(isoDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return date.getTime() < today.getTime();
};

export const addDays = (isoDate: string, days: number): string => {
  const date = parseIsoDate(isoDate);
  date.setDate(date.getDate() + days);

  return toIsoDate(date);
};

export const formatDateShort = (isoDate: string): string => {
  return parseIsoDate(isoDate).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatDateLong = (isoDate: string): string => {
  return parseIsoDate(isoDate).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const formatWeekday = (isoDate: string): string => {
  return parseIsoDate(isoDate).toLocaleDateString('ru-RU', {
    weekday: 'long',
  });
};
