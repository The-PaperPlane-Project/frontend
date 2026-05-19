import React from 'react';
import type { FlightType } from '../../data/flights';
import Button from '../UI/Button';

interface ScheduleFiltersProps {
  flightType: FlightType;
  selectedDate: string;
  routeCity: string;
  routeCities: string[];
  routeLabel: string;
  onFlightTypeChange: (type: FlightType) => void;
  onDateChange: (date: string) => void;
  onRouteCityChange: (city: string) => void;
  onReset: () => void;
}

const ScheduleFilters: React.FC<ScheduleFiltersProps> = ({
  flightType,
  selectedDate,
  routeCity,
  routeCities,
  routeLabel,
  onFlightTypeChange,
  onDateChange,
  onRouteCityChange,
  onReset,
}) => {
  return (
    <div className="schedule-filters">
      <div className="schedule-filter-type" aria-label="Тип рейса">
        <button
          type="button"
          className={flightType === 'departure' ? 'active' : ''}
          onClick={() => onFlightTypeChange('departure')}
        >
          Вылет
        </button>
        <button
          type="button"
          className={flightType === 'arrival' ? 'active' : ''}
          onClick={() => onFlightTypeChange('arrival')}
        >
          Прилёт
        </button>
      </div>

      <label className="schedule-filter-field">
        <span>Дата</span>
        <input
          type="date"
          value={selectedDate}
          onChange={(event) => onDateChange(event.target.value)}
        />
      </label>

      <label className="schedule-filter-field">
        <span>{routeLabel}</span>
        <select value={routeCity} onChange={(event) => onRouteCityChange(event.target.value)}>
          <option value="">Все города</option>
          {routeCities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </label>

      <Button variant="secondary" className="schedule-reset-btn" onClick={onReset}>
        Сбросить
      </Button>
    </div>
  );
};

export default ScheduleFilters;
