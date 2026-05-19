import React, { useEffect, useRef, useState } from 'react';
import { getCurrentUserEmail } from '../../data/session';

const ProfileTab: React.FC = () => {
  const [savedEmail, setSavedEmail] = useState(() => getCurrentUserEmail() || 'user@example.com');
  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: boolean; password?: boolean }>({});

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasChanges = email !== savedEmail || password.trim() !== '';

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const clearSuccess = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSuccessMessage('');
  };

  const showSuccess = (message: string) => {
    clearSuccess();
    setSuccessMessage(message);
    timerRef.current = setTimeout(() => {
      setSuccessMessage('');
    }, 5000);
  };

  const handleApply = () => {
    if (!hasChanges) return;

    setError('');
    setFieldErrors({});
    clearSuccess();

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setFieldErrors({ email: true });
      setError('Пожалуйста, введите корректный email');
      return;
    }

    if (password.trim() !== '' && (password.length < 8 || password.length > 24)) {
      setFieldErrors({ password: true });
      setError('Пароль должен содержать от 8 до 24 символов');
      return;
    }

    setShowConfirmModal(true);
  };

  const confirm = () => {
    setSavedEmail(email);
    setPassword('');
    setError('');
    setFieldErrors({});
    setShowConfirmModal(false);
    showSuccess('Изменения успешно сохранены!');
  };

  const handleFieldFocus = (field: 'email' | 'password') => {
    setFieldErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      if (Object.keys(nextErrors).length === 0) setError('');
      return nextErrors;
    });
  };

  return (
    <div className="profile-form">
      {error && <div className="error-message">{error}</div>}
      {successMessage && <div className="success-message">{successMessage}</div>}

      <div className="form-group">
        <label className="form-label">Почта</label>
        <input
          type="email"
          className="lk-input"
          aria-invalid={fieldErrors.email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onFocus={() => handleFieldFocus('email')}
          placeholder="Введите новый email"
        />
      </div>

      <div className="form-group">
        <label className="form-label">Пароль</label>
        <div className="password-input-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            className="lk-input password-input"
            aria-invalid={fieldErrors.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onFocus={() => handleFieldFocus('password')}
            placeholder="Введите новый пароль"
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? 'Скрыть' : 'Показать'}
          </button>
        </div>
      </div>

      <button
        type="button"
        className="lk-btn primary"
        onClick={handleApply}
        disabled={!hasChanges}
      >
        Применить изменения
      </button>

      {showConfirmModal && (
        <div className="modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <h2 className="modal-title">Подтвердить изменения</h2>
            <div className="modal-changes">
              <div className="change-item">
                <span className="change-label">Почта:</span>
                <span className="change-value">{email}</span>
              </div>
              {password && (
                <div className="change-item">
                  <span className="change-label">Новый пароль:</span>
                  <span className="change-value">••••••••</span>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="lk-btn primary" onClick={confirm}>
                Подтвердить
              </button>
              <button
                type="button"
                className="lk-btn secondary"
                onClick={() => setShowConfirmModal(false)}
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileTab;
