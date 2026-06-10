import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import arrowSearch from '../../assets/arrow_search.svg';
import BookingModal from '../BookingModal/BookingModal';
import Button from '../UI/Button';
import Notice from '../UI/Notice';
import type { Flight } from '../../data/flights';
import {
  getStatusClass,
  getStatusText,
} from '../../data/flights';
import { isUserLoggedIn } from '../../data/session';
import { useFlights } from '../../hooks/useAirportData';
import type { Ticket } from '../../types/account';
import { formatDateShort, isIsoDateBeforeToday } from '../../utils/date';
import './FlightSearch.css';

const BOOKING_AUTH_MESSAGE = 'Для бронирования необходимо войти в личный кабинет или зарегистрироваться';

const FlightSearch: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [bookingFlight, setBookingFlight] = useState<Flight | null>(null);
  const [bookingMessage, setBookingMessage] = useState('');
  const [availableFlights] = useFlights();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (normalizedQuery.length < 2) {
      return [];
    }

    return availableFlights
      .filter((flight) => {
        const searchText = [
          flight.flightNumber,
          flight.airline,
          flight.originCode,
          flight.destinationCode,
          flight.direction,
          flight.route,
          flight.originCity,
          flight.destinationCity,
          flight.departureDate,
        ]
          .join(' ')
          .toLowerCase();

        return searchText.includes(normalizedQuery);
      })
      .sort((firstFlight, secondFlight) => firstFlight.timestamp - secondFlight.timestamp)
      .slice(0, 8);
  }, [availableFlights, normalizedQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasQuery = normalizedQuery.length >= 2;
  const shouldShowResults = showResults && hasQuery;
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setShowResults(true);
  };

  const handleBooked = (ticket: Ticket) => {
    const seatText = ticket.seatNumber ? `, место ${ticket.seatNumber}` : '';
    setBookingMessage(`Билет ${ticket.flightNumber}${seatText} оформлен`);
    setBookingFlight(null);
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
    <section className="flight-search">
      <div className="container">
        <h2 className="section-title">
          Люди бронируют<br /> билеты <span>здесь</span>
          <img src={arrowSearch} alt="" aria-hidden="true" />
        </h2>

        <div className="search-wrapper" ref={wrapperRef}>
          {bookingMessage && (
            <Notice variant="success" onClose={() => setBookingMessage('')}>
              {bookingMessage}
            </Notice>
          )}

          <form className="search-box" onSubmit={handleSubmit}>
            <div className="search-input-wrapper">
              <Button type="submit" className="search-btn">
                Найти
              </Button>
              <div className="input-wrapper">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Введите номер рейса, город или авиакомпанию"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setShowResults(true);
                  }}
                  onFocus={() => setShowResults(true)}
                />
              </div>
            </div>
          </form>

          {shouldShowResults && searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map((flight) => (
                <article key={flight.id} className="flight-info">
                  <div className="flight-info-time">
                    <strong>{flight.departureTime}</strong>
                    <span>{formatDateShort(flight.departureDate)}</span>
                  </div>
                  <div className="flight-info-route">
                    <b>{flight.originCity} → {flight.destinationCity}</b>
                    <span>{flight.flightNumber} · {flight.airline}</span>
                  </div>
                  <span className={`status-badge ${getStatusClass(flight.status)}`}>
                    {getStatusText(flight.status)}
                  </span>
                  {flight.isDeparture && flight.status === null && !isIsoDateBeforeToday(flight.departureDate) ? (
                    <Button
                      size="sm"
                      className="booking-btn"
                      onClick={() => handleBookRequest(flight)}
                    >
                      Бронировать
                    </Button>
                  ) : (
                    <span className="search-booking-unavailable">
                      {flight.isDeparture ? 'недоступно' : 'Только информация'}
                    </span>
                  )}
                </article>
              ))}
            </div>
          )}

          {shouldShowResults && searchResults.length === 0 && (
            <div className="no-results">
              <p>По запросу "{searchQuery}" ничего не найдено</p>
            </div>
          )}
        </div>
      </div>
      <BookingModal
        flight={bookingFlight}
        onClose={() => setBookingFlight(null)}
        onBooked={handleBooked}
      />
    </section>
  );
};

export default FlightSearch;
