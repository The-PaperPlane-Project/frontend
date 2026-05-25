import React, { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../../data/flights';
import { useFlights, useTickets } from '../../hooks/useAirportData';
import { ticketApi, translateApiError } from '../../data/api';
import { getCurrentUserEmail, getUserToken } from '../../data/session';
import { refreshAirportDatabase } from '../../data/storage';
import { formatDateShort } from '../../utils/date';

const TicketsTab: React.FC = () => {
  const [tickets] = useTickets();
  const [flights] = useFlights();
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [emailCandidate, setEmailCandidate] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setErrorMessage('');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSuccessMessage(''), 5000);
  };

  const showError = (message: string) => {
    setSuccessMessage('');
    setErrorMessage(message);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setErrorMessage(''), 5000);
  };

  const handleCancelRequest = (id: string) => {
    const ticket = tickets.find((item) => item.id === id);
    const flight = ticket ? flights.find((item) => item.id === ticket.flightId) : null;

    setErrorMessage('');
    setSuccessMessage('');
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!ticket) {
      showError('Билет не найден.');
      return;
    }

    if (ticket.isUsed) {
      showError('Нельзя отменить билет: он уже использован.');
      return;
    }

    if (!flight || flight.status !== null) {
      showError('Нельзя отменить билет: регистрация на рейс уже началась или рейс недоступен для отмены.');
      return;
    }

    setDeleteCandidate(id);
  };

  const handleEmailRequest = (id: string) => {
    const ticket = tickets.find((item) => item.id === id);

    setErrorMessage('');
    setSuccessMessage('');
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!ticket) {
      showError('Билет не найден.');
      return;
    }

    setEmailCandidate(id);
  };

  const confirmCancel = async () => {
    if (!deleteCandidate || isCancelling) return;

    setIsCancelling(true);
    setErrorMessage('');
    try {
      await ticketApi.cancel(deleteCandidate);
      await refreshAirportDatabase();
      showSuccess('Билет успешно отменён');
    } catch (error) {
      showError(translateApiError(error));
    } finally {
      setIsCancelling(false);
      setDeleteCandidate(null);
    }
  };

  const closeModal = () => {
    setDeleteCandidate(null);
    setEmailCandidate(null);
  };

  const confirmEmailSend = async () => {
    if (!emailCandidate || isSendingEmail) return;

    const token = getUserToken();
    const email = getCurrentUserEmail();
    if (!token) {
      showError('Авторизуйтесь, чтобы отправить билет на почту.');
      setEmailCandidate(null);
      return;
    }

    setIsSendingEmail(true);
    setErrorMessage('');
    try {
      await ticketApi.sendEmail(emailCandidate, token);
      showSuccess(email ? `Билет отправлен на ${email}` : 'Билет отправлен на почту');
    } catch (error) {
      showError(translateApiError(error));
    } finally {
      setIsSendingEmail(false);
      setEmailCandidate(null);
    }
  };

  return (
    <div className="tickets-section">
      {successMessage && <div className="success-message">{successMessage}</div>}
      {errorMessage && <div className="error-message">{errorMessage}</div>}

      {tickets.length > 0 ? (
        <div className="ticket-card">
          <div className="ticket-row header">
            <span>Дата</span>
            <span>Время</span>
            <span>Маршрут</span>
            <span>Рейс</span>
            <span>Место</span>
            <span>Цена</span>
            <span>Пассажир</span>
            <span>Действия</span>
          </div>
          {tickets.map((ticket) => (
            <div key={ticket.id} className="ticket-row">
              <span>{formatDateShort(ticket.departureDate)}</span>
              <span>
                {ticket.departureTime} - {ticket.arrivalTime}
              </span>
              <span className="ticket-route">
                {ticket.origin} → {ticket.destination}
              </span>
              <span>
                <b className="airline-logo">{ticket.flightNumber}</b>
                <small>{ticket.airline}</small>
              </span>
              <span>{ticket.seatNumber ?? '—'}</span>
              <span>{ticket.price ? formatPrice(ticket.price) : '—'}</span>
              <span>{ticket.passengerName}</span>
              <div className="ticket-actions">
                <button
                  type="button"
                  className="lk-btn secondary"
                  onClick={() => handleEmailRequest(ticket.id)}
                >
                  Отправить на почту
                </button>
                <button
                  type="button"
                  className="lk-btn danger"
                  onClick={() => handleCancelRequest(ticket.id)}
                >
                  Отменить
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty-state">У вас пока нет забронированных билетов.</p>
      )}

      {deleteCandidate && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <h2 className="modal-title">Подтверждение отмены</h2>
            <p>Вы уверены, что хотите отменить этот билет?</p>
            <div className="modal-actions">
              <button type="button" className="lk-btn primary" onClick={confirmCancel} disabled={isCancelling}>
                {isCancelling ? 'Отменяем...' : 'Отменить билет'}
              </button>
              <button type="button" className="lk-btn secondary" onClick={closeModal}>
                Назад
              </button>
            </div>
          </div>
        </div>
      )}

      {emailCandidate && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <h2 className="modal-title">Отправка билета</h2>
            <p>Вы точно хотите отправить билет на почту?</p>
            <div className="modal-actions">
              <button type="button" className="lk-btn primary" onClick={confirmEmailSend} disabled={isSendingEmail}>
                {isSendingEmail ? 'Отправляем...' : 'Да'}
              </button>
              <button type="button" className="lk-btn secondary" onClick={closeModal}>
                Нет
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketsTab;
