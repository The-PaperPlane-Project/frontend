import React from 'react';
import { addDays, formatDateLong, formatWeekday } from '../../utils/date';

interface ScheduleDayPagerProps {
  selectedDate: string;
  resultsCount: number;
  onDateChange: (date: string) => void;
}

const ScheduleDayPager: React.FC<ScheduleDayPagerProps> = ({
  selectedDate,
  resultsCount,
  onDateChange,
}) => {
  return (
    <div className="schedule-day-pager">
      <button type="button" onClick={() => onDateChange(addDays(selectedDate, -1))}>
        Предыдущий день
      </button>

      <div className="schedule-day-current">
        <span>{formatWeekday(selectedDate)}</span>
        <strong>{formatDateLong(selectedDate)}</strong>
        <small>{resultsCount} рейсов</small>
      </div>

      <button type="button" onClick={() => onDateChange(addDays(selectedDate, 1))}>
        Следующий день
      </button>
    </div>
  );
};

export default ScheduleDayPager;
