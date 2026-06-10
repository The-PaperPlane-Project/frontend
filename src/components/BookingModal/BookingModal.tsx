import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  defaultPlanes,
  getSeatClassByNumber,
  seatClassLabels,
} from '../../data/admin';
import {
  formatDocDisplay,
  getPassengerFullName,
  hasPassengerTicketForFlight,
} from '../../data/account';
import type { Flight } from '../../data/flights';
import { formatPrice, getCabinClassPrice } from '../../data/flights';
import { useAllTickets, usePassengers, usePlanes, useTickets } from '../../hooks/useAirportData';
import SeatMap from '../SeatMap/SeatMap';
import Button from '../UI/Button';
import type { Ticket } from '../../types/account';
import { formatDateShort } from '../../utils/date';
import { flightApi, ticketApi, translateApiError } from '../../data/api';
import { refreshAirportDatabase } from '../../data/storage';
import { getCurrentUserId, isUserLoggedIn } from '../../data/session';
import './BookingModal.css';

const MAX_ACTIVE_TICKETS = 15;
const ACTIVE_TICKET_LIMIT_MESSAGE = 'Вы достигли лимита активных бронирований (15). Отмените один из билетов, чтобы продолжить';

interface BookingModalProps {
  flight: Flight | null;
  onClose: () => void;
  onBooked?: (ticket: Ticket) => void;
}

const BookingModal: React.FC<BookingModalProps> = ({ flight, onClose, onBooked }) => {
  const [passengers] = usePassengers();
  const [tickets] = useTickets();
  const [allTickets] = useAllTickets();
  const [planes] = usePlanes();
  const [selectedPassengerId, setSelectedPassengerId] = useState('');
  const [seatSelection, setSeatSelection] = useState<{ flightId: number | null; seat: string }>({
    flightId: null,
    seat: '',
  });
  const [bookingError, setBookingError] = useState('');
  const [liveBookedSeats, setLiveBookedSeats] = useState<string[]>([]);
  const [isBooking, setIsBooking] = useState(false);

  const flightId = flight?.id;
  const selectedSeat = seatSelection.flightId === flightId ? seatSelection.seat : '';

  const selectedPlane = useMemo(() => {
    if (!flight) return defaultPlanes[0];

    return planes.find((plane) => plane.id === flight.planeId) ?? defaultPlanes[0];
  }, [flight, planes]);

  useEffect(() => {
    if (!flight) return;

    let isActive = true;
    const loadSeats = async () => {
      try {
        await refreshAirportDatabase();
        const seats = await flightApi.seats(flight.id);
        if (!isActive) return;
        setLiveBookedSeats(
          seats
            .filter((seat) => seat.isBooked)
            .map((seat) => seat.seatNumber.trim().toUpperCase()),
        );
      } catch {
        if (isActive) setLiveBookedSeats([]);
      }
    };

    void loadSeats();

    return () => {
      isActive = false;
    };
  }, [flight]);

  const bookedSeats = useMemo(() => {
    if (!flight) return [];

    const ticketsBookedSeats = allTickets
      .filter((ticket) => ticket.flightId === flight.id)
      .map((ticket) => ticket.seatNumber?.trim().toUpperCase())
      .filter((seatNumber): seatNumber is string => Boolean(seatNumber));

    return Array.from(new Set([...ticketsBookedSeats, ...liveBookedSeats]));
  }, [allTickets, flight, liveBookedSeats]);

  if (!flight) {
    return null;
  }

  const selectedPassenger = passengers.find((passenger) => passenger.id === selectedPassengerId);
  const activePassengerId = selectedPassenger?.id ?? '';
  const selectedCabinClass = selectedSeat
    ? getSeatClassByNumber(selectedPlane, selectedSeat)
    : null;
  const selectedSeatPrice = getCabinClassPrice(flight.basePrice, selectedCabinClass);
  const hasValidSeat = Boolean(selectedSeat) && !bookedSeats.includes(selectedSeat);
  const hasPassengerTicket = selectedPassenger
    ? hasPassengerTicketForFlight(tickets, passengers, selectedPassenger, flight.id)
    : false;

  const handlePassengerChange = (passengerId: string) => {
    setSelectedPassengerId(passengerId);
    setSeatSelection({ flightId: flight.id, seat: '' });
  };

  const handleSeatSelect = (seat: string) => {
    setSeatSelection({ flightId: flight.id, seat });
  };

  const handleConfirm = async () => {
    if (!selectedPassenger || !hasValidSeat || hasPassengerTicket || isBooking) return;

    setBookingError('');

    if (!isUserLoggedIn()) {
      setBookingError('Войдите в личный кабинет, чтобы забронировать билет.');
      return;
    }

    if (tickets.filter((ticket) => !ticket.isUsed).length >= MAX_ACTIVE_TICKETS) {
      setBookingError(ACTIVE_TICKET_LIMIT_MESSAGE);
      return;
    }

    setIsBooking(true);

    try {
      const currentUserId = getCurrentUserId();
      await ticketApi.book({
        userId: currentUserId,
        passengerId: selectedPassenger.id,
        flightId: flight.id,
        seatNumber: selectedSeat,
        cabinClass: selectedCabinClass ?? undefined,
        price: selectedSeatPrice,
      });

      await refreshAirportDatabase();
      const seats = await flightApi.seats(flight.id);
      setLiveBookedSeats(
        seats
          .filter((seat) => seat.isBooked)
          .map((seat) => seat.seatNumber.trim().toUpperCase()),
      );

      const ticket: Ticket = {
        id: `${flight.id}-${selectedPassenger.id}-${selectedSeat}`,
        userId: currentUserId,
        flightId: flight.id,
        flightNumber: flight.flightNumber,
        airline: flight.airline,
        departureDate: flight.departureDate,
        departureTime: flight.departureTime,
        arrivalDate: flight.arrivalDate,
        arrivalTime: flight.arrivalTime,
        origin: `${flight.originCity} ${flight.originCode}`,
        destination: `${flight.destinationCity} ${flight.destinationCode}`,
        passengerId: selectedPassenger.id,
        passengerName: getPassengerFullName(selectedPassenger),
        seatNumber: selectedSeat,
        cabinClass: selectedCabinClass ?? undefined,
        price: selectedSeatPrice,
        createdAt: new Date().toISOString(),
      };
      onBooked?.(ticket);
      onClose();
    } catch (error) {
      const message = translateApiError(error);
      setBookingError(
        message === 'Seat already booked for this flight'
          ? 'Это место уже занято. Обновите страницу и выберите другое место.'
          : message === 'Passenger already has a ticket for this flight'
            ? 'На этого пассажира уже оформлен билет на выбранный рейс.'
            : message,
      );
      await refreshAirportDatabase().catch(() => undefined);
      const seats = await flightApi.seats(flight.id).catch(() => []);
      setLiveBookedSeats(
        seats
          .filter((seat) => seat.isBooked)
          .map((seat) => seat.seatNumber.trim().toUpperCase()),
      );
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div className="booking-modal" onClick={(event) => event.stopPropagation()}>
        <div className="booking-modal-header">
          <div>
            <p className="booking-modal-kicker">Бронирование</p>
            <h2>{flight.flightNumber}</h2>
          </div>
          <button
            type="button"
            className="booking-modal-close"
            aria-label="Закрыть"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="booking-flight-summary">
          <div>
            <span>{flight.departureTime}</span>
            <strong>{flight.originCity}</strong>
            <small>{formatDateShort(flight.departureDate)}</small>
          </div>
          <div className="booking-route-separator" aria-hidden="true">→</div>
          <div>
            <span>{flight.arrivalTime}</span>
            <strong>{flight.destinationCity}</strong>
            <small>{formatDateShort(flight.arrivalDate)}</small>
          </div>
        </div>

        <div className="booking-steps">
          <span className="active">1. Пассажир</span>
          <span className={selectedPassenger ? 'active' : ''}>2. Место</span>
        </div>

        <div className="booking-modal-section">
          <h3>Пассажир</h3>

          {passengers.length > 0 ? (
            <div className="booking-passenger-list">
              {passengers.map((passenger) => (
                <label
                  key={passenger.id}
                  className={`booking-passenger ${activePassengerId === passenger.id ? 'active' : ''}`}
                >
                  <input
                    type="radio"
                    name="passenger"
                    value={passenger.id}
                    checked={activePassengerId === passenger.id}
                    onChange={() => handlePassengerChange(passenger.id)}
                  />
                  <span>
                    <strong>{getPassengerFullName(passenger)}</strong>
                    <small>
                      {passenger.type === 'adult' ? 'Взрослый' : 'Ребёнок'} ·{' '}
                      {passenger.docType === 'passport' ? 'Паспорт' : 'Свидетельство'}{' '}
                      {formatDocDisplay(passenger.docType, passenger.docNumber)}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="booking-empty-passengers">
              <p>В личном кабинете пока нет пассажиров для бронирования.</p>
              <Link to="/lk">Добавить пассажира</Link>
            </div>
          )}
        </div>

        <div className="booking-modal-section booking-seat-section">
          <div className="booking-seat-header">
            <div>
              <h3>Место в самолёте</h3>
              <p>{selectedPlane.name} · {selectedPlane.model}</p>
            </div>
            {selectedSeat && selectedCabinClass && (
              <strong>
                {selectedSeat} · {seatClassLabels[selectedCabinClass]} · {formatPrice(selectedSeatPrice)}
              </strong>
            )}
          </div>

          {selectedPassenger ? (
            <>
              <SeatMap
                plane={selectedPlane}
                bookedSeats={bookedSeats}
                selectedSeat={selectedSeat}
                onSeatSelect={handleSeatSelect}
              />
              <div className="booking-seat-legend">
                <span>
                  <i className="legend-economy" /> Эконом {formatPrice(getCabinClassPrice(flight.basePrice, 'economy'))}
                </span>
                <span>
                  <i className="legend-business" /> Бизнес {formatPrice(getCabinClassPrice(flight.basePrice, 'business'))}
                </span>
                <span>
                  <i className="legend-first" /> Первый {formatPrice(getCabinClassPrice(flight.basePrice, 'first'))}
                </span>
                <span><i className="legend-booked" /> Занято</span>
              </div>
              {hasPassengerTicket && (
                <p className="booking-validation-message">
                  На этого пассажира уже оформлен билет на выбранный рейс.
                </p>
              )}
              {bookingError && (
                <p className="booking-validation-message">{bookingError}</p>
              )}
            </>
          ) : (
            <div className="booking-empty-passengers">
              <p>Выберите пассажира, чтобы открыть схему мест.</p>
            </div>
          )}
        </div>

        <div className="booking-modal-actions">
          <Button variant="secondary" className="booking-secondary-btn" onClick={onClose}>
            Отмена
          </Button>
          <Button
            className="booking-primary-btn"
            disabled={!selectedPassenger || !hasValidSeat || hasPassengerTicket || isBooking}
            onClick={handleConfirm}
          >
            {isBooking ? 'Бронируем...' : 'Подтвердить бронирование'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
