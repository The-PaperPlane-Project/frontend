import React from 'react';
import type { Flight } from '../../data/flights';
import { formatPrice, getStatusClass, getStatusText } from '../../data/flights';
import { formatDateShort, isIsoDateBeforeToday } from '../../utils/date';
import Button from '../UI/Button';

interface ScheduleFlightCardProps {
  flight: Flight;
  compact?: boolean;
  onBook: (flight: Flight) => void;
}

const ScheduleFlightCard: React.FC<ScheduleFlightCardProps> = ({
  flight,
  compact = false,
  onBook,
}) => {
  const statusClass = getStatusClass(flight.status);
  const isPastDepartureDate = isIsoDateBeforeToday(flight.departureDate);
  const canBook = flight.isDeparture && flight.status === null && !isPastDepartureDate;

  return (
    <article className={`schedule-flight-card ${compact ? 'schedule-flight-card-compact' : ''}`}>
      <div className="schedule-flight-main">
        <div className="schedule-flight-time">
          <strong>{flight.departureTime}</strong>
          <span>{formatDateShort(flight.departureDate)}</span>
        </div>

        <div className="schedule-flight-route">
          <div className="schedule-route-point">
            <b>{flight.originCity}</b>
            <span>{flight.originCode}</span>
          </div>
          <span className="schedule-route-separator" aria-hidden="true">→</span>
          <div className="schedule-route-point">
            <b>{flight.destinationCity}</b>
            <span>{flight.destinationCode}</span>
          </div>
        </div>

        <div className="schedule-flight-time arrival">
          <strong>{flight.arrivalTime}</strong>
          <span>{formatDateShort(flight.arrivalDate)}</span>
        </div>
      </div>

      <div className="schedule-flight-meta">
        <span className="flight-number">
          <small>Рейс</small>
          {flight.flightNumber}
        </span>
        {!compact && (
          <span>
            <small>Авиакомпания</small>
            {flight.airline}
          </span>
        )}
        <span className={`status-badge ${statusClass}`}>
          <small>Статус</small>
          {getStatusText(flight.status)}
        </span>
        <span className="price-badge">
          <small>Цена</small>
          от {formatPrice(flight.basePrice)}
        </span>
      </div>

      <div className="schedule-flight-actions">
        {canBook ? (
          <Button className="table-booking-btn" size={compact ? 'sm' : 'md'} onClick={() => onBook(flight)}>
            Бронировать
          </Button>
        ) : (
          <span className="booking-unavailable">
            {flight.isDeparture ? 'недоступно' : 'Только информация'}
          </span>
        )}
      </div>
    </article>
  );
};

export default ScheduleFlightCard;
