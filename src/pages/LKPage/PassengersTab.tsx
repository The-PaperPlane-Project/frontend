import React, { useState, useRef, useEffect } from 'react';
import {
  findDuplicatePassenger,
  formatDocDisplay,
  formatDocInput,
} from '../../data/account';
import { usePassengers, useTickets } from '../../hooks/useAirportData';
import type { Passenger } from '../../types/account';
import { passengerApi, translateApiError } from '../../data/api';
import { refreshAirportDatabase } from '../../data/storage';
import { getCurrentUserId } from '../../data/session';

type NameField = 'surname' | 'name' | 'patronymic';

const keepLettersOnly = (value: string) => value.replace(/[^\p{L}]/gu, '');
const hasLettersOnly = (value: string) => /^\p{L}+$/u.test(value.trim());
const MAX_PASSENGERS = 5;
const PASSENGER_LIMIT_MESSAGE = 'Вы достигли лимита пассажиров';

const PassengersTab: React.FC = () => {
  const [passengers] = usePassengers();
  const [tickets] = useTickets();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const [formData, setFormData] = useState({
    surname: '',
    name: '',
    patronymic: '',
    type: 'adult' as 'adult' | 'child',
    docType: 'passport' as 'birth' | 'passport',
    docNumber: ''
  });

  const clearSuccess = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSuccessMessage('');
  };

  const validate = (): boolean => {
    const errors: Record<string, boolean> = {};

    if (!hasLettersOnly(formData.surname)) errors.surname = true;
    if (!hasLettersOnly(formData.name)) errors.name = true;
    if (!hasLettersOnly(formData.patronymic)) errors.patronymic = true;

    const docNumber = formData.docNumber;
    const docType = formData.docType;

    if (!docNumber) {
      errors.docNumber = true;
    } else if (docType === 'passport' && !/^\d{10}$/.test(docNumber)) {
      errors.docNumber = true;
    } else if (docType === 'birth' && !/^\d{6}$/.test(docNumber)) {
      errors.docNumber = true;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError('Пожалуйста, проверьте заполнение данных: ФИО должно содержать только буквы');
      return false;
    }

    if (findDuplicatePassenger(passengers, formData, editingId)) {
      setFieldErrors({
        surname: true,
        name: true,
        patronymic: true,
        docNumber: true,
      });
      setError('Пассажир с таким ФИО и документом уже есть. Измените ФИО или номер документа.');
      return false;
    }

    setError('');
    return true;
  };

  const handleSave = async () => {
    clearSuccess();
    if (!editingId && passengers.length >= MAX_PASSENGERS) {
      setError(PASSENGER_LIMIT_MESSAGE);
      return;
    }

    if (!validate() || isSaving) return;

    setIsSaving(true);
    try {
      const payload = { ...formData, userId: getCurrentUserId() };
      if (editingId) {
        await passengerApi.update(editingId, payload);
        setSuccessMessage('Изменения сохранены');
      } else {
        await passengerApi.create(payload);
        setSuccessMessage('Пассажир добавлен');
      }
      await refreshAirportDatabase();
      resetForm();
      timerRef.current = setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      const message = translateApiError(error);
      setError(
        message === 'Passenger with the same personal data already exists'
          ? 'Пассажир с таким ФИО и документом уже есть. Измените ФИО или номер документа.'
          : message,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddPassenger = () => {
    clearSuccess();
    if (passengers.length >= MAX_PASSENGERS) {
      setError(PASSENGER_LIMIT_MESSAGE);
      return;
    }

    setError('');
    setIsAdding(true);
  };

  const resetForm = () => {
    setFormData({
      surname: '',
      name: '',
      patronymic: '',
      type: 'adult',
      docType: 'passport',
      docNumber: ''
    });
    setIsAdding(false);
    setEditingId(null);
    setFieldErrors({});
    setError('');
  };

  const startEdit = (p: Passenger) => {
    clearSuccess();
    setFormData({
      surname: p.surname,
      name: p.name,
      patronymic: p.patronymic,
      type: p.type,
      docType: p.docType,
      docNumber: p.docNumber
    });
    setEditingId(p.id);
    setIsAdding(false);
    setFieldErrors({});
    setError('');
  };

  const cancelEdit = () => {
    resetForm();
  };

  const confirmDelete = async () => {
    if (deleteCandidate) {
      if (tickets.some((ticket) => ticket.passengerId === deleteCandidate)) {
        setDeleteCandidate(null);
        setError('Нельзя удалить пассажира, на которого забронирован билет');
        return;
      }

      try {
        await passengerApi.delete(deleteCandidate);
        await refreshAirportDatabase();
        if (editingId === deleteCandidate) resetForm();
        setSuccessMessage('Пассажир удалён');
        timerRef.current = setTimeout(() => setSuccessMessage(''), 5000);
      } catch (error) {
        const message = translateApiError(error);
        setError(message === 'Passenger has booked tickets' ? 'Нельзя удалить пассажира, на которого забронирован билет' : message);
      }
    }
    setDeleteCandidate(null);
  };

  const handleFieldFocus = (field: string) => {
    setFieldErrors(prev => {
      const updated = { ...prev };
      delete updated[field];
      if (Object.keys(updated).length === 0) {
        setError('');
      }
      return updated;
    });
  };

  const handleDocNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, '');
    const maxLen = formData.docType === 'passport' ? 10 : 6;
    setFormData({ ...formData, docNumber: digits.slice(0, maxLen) });
  };

  const handleNameChange = (field: NameField, value: string) => {
    setFormData({ ...formData, [field]: keepLettersOnly(value) });
  };

  const requestDeletePassenger = (passenger: Passenger) => {
    clearSuccess();

    if (tickets.some((ticket) => ticket.passengerId === passenger.id)) {
      setDeleteCandidate(null);
      setError('Нельзя удалить пассажира, на которого забронирован билет');
      return;
    }

    setError('');
    setDeleteCandidate(passenger.id);
  };

  return (
    <div className="passengers-section">
      {error && <div className="error-message">{error}</div>}
      {successMessage && <div className="success-message">{successMessage}</div>}

      {!isAdding && !editingId ? (
        <button className="lk-btn primary" onClick={handleAddPassenger}>
          Добавить пассажира
        </button>
      ) : (
        <div className="add-passenger-form">
          <h3>{editingId ? 'Редактирование' : 'Новый пассажир'}</h3>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Фамилия</label>
              <input
                className="lk-input"
                aria-invalid={fieldErrors.surname}
                value={formData.surname}
                onChange={e => handleNameChange('surname', e.target.value)}
                onFocus={() => handleFieldFocus('surname')}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Имя</label>
              <input
                className="lk-input"
                aria-invalid={fieldErrors.name}
                value={formData.name}
                onChange={e => handleNameChange('name', e.target.value)}
                onFocus={() => handleFieldFocus('name')}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Отчество</label>
              <input
                className="lk-input"
                aria-invalid={fieldErrors.patronymic}
                value={formData.patronymic}
                onChange={e => handleNameChange('patronymic', e.target.value)}
                onFocus={() => handleFieldFocus('patronymic')}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Тип пассажира</label>
              <select
                className="lk-select"
                value={formData.type}
                onChange={e => {
                  const val = e.target.value as 'adult' | 'child';
                  setFormData({
                    ...formData,
                    type: val,
                    docType: val === 'adult' ? 'passport' : 'birth',
                    docNumber: ''
                  });
                }}
              >
                <option value="adult">Взрослый</option>
                <option value="child">Ребёнок</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Тип документа</label>
              <select
                className="lk-select"
                value={formData.docType}
                disabled
              >
                <option value="birth">Свидетельство о рождении</option>
                <option value="passport">Паспорт РФ</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">
                {formData.docType === 'passport' ? 'Серия и номер' : 'Номер'}
              </label>
              <input
                className="lk-input"
                aria-invalid={fieldErrors.docNumber}
                value={formatDocInput(formData.docType, formData.docNumber)}
                onChange={handleDocNumberChange}
                onFocus={() => handleFieldFocus('docNumber')}
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="lk-btn primary" onClick={handleSave}>
              Сохранить
            </button>
            <button className="lk-btn secondary" onClick={cancelEdit}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {passengers.map(p => (
        <div key={p.id} className="passenger-card">
          <div className="passenger-info">
            <span className="passenger-name">
              {p.surname} {p.name} {p.patronymic}
            </span>
            <span className="passenger-badge">
              {p.type === 'adult' ? 'Взрослый' : 'Ребёнок'}
            </span>
            <span className="passenger-doc">
              {p.docType === 'passport' ? 'Паспорт' : 'Свид. о рожд.'}:{' '}
              {formatDocDisplay(p.docType, p.docNumber)}
            </span>
          </div>
          <div className="passenger-actions">
            <button className="lk-btn warning" onClick={() => startEdit(p)}>
              Изменить
            </button>
            <button className="lk-btn danger" onClick={() => requestDeletePassenger(p)}>
              Удалить
            </button>
          </div>
        </div>
      ))}

      {deleteCandidate && (
        <div className="modal-overlay" onClick={() => setDeleteCandidate(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Подтверждение удаления</h2>
            <p>Вы действительно хотите удалить пассажира?</p>
            <div className="modal-actions">
              <button className="lk-btn primary" onClick={confirmDelete}>
                Удалить
              </button>
              <button className="lk-btn secondary" onClick={() => setDeleteCandidate(null)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengersTab;
