import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BookingModal from '../BookingModal/BookingModal';
import Button from '../UI/Button';
import Notice from '../UI/Notice';
import type { Flight, FlightType } from '../../data/flights';
import { isUserLoggedIn } from '../../data/session';
import { useFlights } from '../../hooks/useAirportData';
import type { Ticket } from '../../types/account';
import { createDateTime, toIsoDate } from '../../utils/date';
import ScheduleDayPager from './ScheduleDayPager';
import ScheduleFilters from './ScheduleFilters';
import ScheduleFlightCard from './ScheduleFlightCard';
import './Schedule.css';

const BOOKING_AUTH_MESSAGE = 'Для бронирования необходимо войти в личный кабинет или зарегистрироваться';

interface ScheduleProps {
  compact?: boolean;
  title?: string;
}

const getTodayIsoDate = () => toIsoDate(new Date());

const getStartOfTodayTimestamp = () => createDateTime(getTodayIsoDate(), '00:00');

const getFlightDateByType = (flight: Flight, type: FlightType): string => {
  return type === 'departure' ? flight.departureDate : flight.arrivalDate;
};

const getFlightTimestampByType = (flight: Flight, type: FlightType): number => {
  return type === 'departure' ? flight.timestamp : flight.arrivalTimestamp;
};

const getCityOptions = (sourceFlights: Flight[], field: 'originCity' | 'destinationCity') => {
  return Array.from(new Set(sourceFlights.map((flight) => flight[field]))).sort((a, b) =>
    a.localeCompare(b, 'ru'),
  );
};

const Schedule: React.FC<ScheduleProps> = ({
  compact = false,
  title = 'Расписание рейсов',
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [flightType, setFlightType] = useState<FlightType>('departure');
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate);
  const [routeCity, setRouteCity] = useState('');
  const [bookingFlight, setBookingFlight] = useState<Flight | null>(null);
  const [bookingMessage, setBookingMessage] = useState('');
  const [scheduleFlights] = useFlights();
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    };
  }, []);

  const flightsByType = useMemo(
    () =>
      scheduleFlights.filter((flight) =>
        flightType === 'departure' ? flight.isDeparture : !flight.isDeparture,
      ),
    [flightType, scheduleFlights],
  );

  const routeCities = useMemo(
    () =>
      getCityOptions(
        flightsByType,
        flightType === 'departure' ? 'destinationCity' : 'originCity',
      ),
    [flightType, flightsByType],
  );

  const filteredFlights = useMemo(() => {
    if (compact) {
      const startOfTodayTimestamp = getStartOfTodayTimestamp();

      return [...scheduleFlights]
        .filter((flight) => flight.isDeparture && flight.timestamp >= startOfTodayTimestamp)
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(0, 4);
    }

    return scheduleFlights
      .filter((flight) => (flightType === 'departure' ? flight.isDeparture : !flight.isDeparture))
      .filter((flight) => getFlightDateByType(flight, flightType) === selectedDate)
      .filter((flight) =>
        routeCity
          ? flightType === 'departure'
            ? flight.destinationCity === routeCity
            : flight.originCity === routeCity
          : true,
      )
      .sort(
        (firstFlight, secondFlight) =>
          getFlightTimestampByType(firstFlight, flightType) -
          getFlightTimestampByType(secondFlight, flightType),
      );
  }, [compact, flightType, routeCity, scheduleFlights, selectedDate]);

  const handleFlightTypeChange = (type: FlightType) => {
    setFlightType(type);
    setRouteCity('');
  };

  const handleReset = () => {
    setFlightType('departure');
    setSelectedDate(getTodayIsoDate());
    setRouteCity('');
  };

  const handleBooked = (ticket: Ticket) => {
    const seatText = ticket.seatNumber ? `, место ${ticket.seatNumber}` : '';
    setBookingMessage(`Билет ${ticket.flightNumber}${seatText} оформлен на ${ticket.passengerName}`);
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    messageTimerRef.current = setTimeout(() => setBookingMessage(''), 5000);
  };

  const handleBookRequest = (flight: Flight) => {
    if (!isUserLoggedIn()) {
      navigate('/login', {
        state: {
          from: `${location.pathname}${location.search}`,
          message: BOOKING_AUTH_MESSAGE,
        },
      });
      return;
    }

    setBookingFlight(flight);
  };

  return (
    <section className={`schedule ${compact ? 'schedule-compact' : 'schedule-full'}`}>
      <div className="container">
        <div className="schedule-header">
          <div>
            <h2 className="section-title">{title}</h2>
            {!compact && (
              <p className="schedule-subtitle">
                Табло аэропорта Самары: вылеты из KUF и прилёты в KUF на выбранную дату.
              </p>
            )}
          </div>

          {compact && (
            <Link to="/schedule" className="schedule-link-btn">
              К расписанию
            </Link>
          )}
        </div>

        {!compact && (
          <>
            <ScheduleFilters
              flightType={flightType}
              selectedDate={selectedDate}
              routeCity={routeCity}
              routeCities={routeCities}
              routeLabel={flightType === 'departure' ? 'Куда' : 'Откуда'}
              onFlightTypeChange={handleFlightTypeChange}
              onDateChange={setSelectedDate}
              onRouteCityChange={setRouteCity}
              onReset={handleReset}
            />

            <ScheduleDayPager
              selectedDate={selectedDate}
              resultsCount={filteredFlights.length}
              onDateChange={setSelectedDate}
            />
          </>
        )}

        {bookingMessage && (
          <Notice
            variant="success"
            className="schedule-success"
            onClose={() => setBookingMessage('')}
          >
            {bookingMessage}
          </Notice>
        )}

        <div className="schedule-flight-list">
          {filteredFlights.length > 0 ? (
            filteredFlights.map((flight) => (
              <ScheduleFlightCard
                key={flight.id}
                flight={flight}
                compact={compact}
                onBook={handleBookRequest}
              />
            ))
          ) : (
            <div className="schedule-empty-state">
              <h3>Рейсов не найдено</h3>
              <p>Измените дату или направление, чтобы увидеть доступные рейсы.</p>
              <Button onClick={handleReset}>
                Сбросить фильтры
              </Button>
            </div>
          )}
        </div>

        {!compact && (
          <div className="status-legend">
            <p className="legend-title">Статусы рейсов</p>
            <div className="legend-items">
              <span className="legend-item status-registration">Регистрация</span>
              <span className="legend-item status-closed">Регистрация закончена</span>
              <span className="legend-item status-delayed">Задержан</span>
              <span className="legend-item status-arrived">Прибыл</span>
              <span className="legend-item status-in-flight">В полете</span>
              <span className="legend-item status-empty">Регистрация не началась</span>
            </div>
          </div>
        )}
      </div>

      <BookingModal
        flight={bookingFlight}
        onClose={() => setBookingFlight(null)}
        onBooked={handleBooked}
      />
    </section>
  );
};

export default Schedule;
