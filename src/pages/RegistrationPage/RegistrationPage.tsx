import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, translateApiError } from '../../data/api';
import './RegistrationPage.css';

const getLocationStateMessage = (state: unknown) => {
  if (typeof state !== 'object' || state === null || !('message' in state)) {
    return '';
  }

  const message = (state as Record<string, unknown>).message;
  return typeof message === 'string' ? message : '';
};

const RegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const authMessage = getLocationStateMessage(location.state);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: boolean; password?: boolean }>({});

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  const validate = (): boolean => {
    const errors: { email?: boolean; password?: boolean } = {};
    let message = '';

    const emailValid = email.trim() && /\S+@\S+\.\S+/.test(email);
    const passwordValid = password.length >= 8 && password.length <= 24;

    if (!emailValid) errors.email = true;
    if (!passwordValid) errors.password = true;

    setFieldErrors(errors);

    if (errors.email && errors.password) {
      message = 'Пожалуйста, проверьте заполнение данных';
    } else if (errors.email) {
      message = 'Пожалуйста, введите корректный email';
    } else if (errors.password) {
      message = 'Пароль должен содержать от 8 до 24 символов';
    }

    if (message) {
      setError(message);
      return false;
    }

    setError('');
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!validate()) return;

    setIsLoading(true);

    try {
      await authApi.register(email.trim(), password);
      setSuccessMessage('Регистрация прошла успешно! Сейчас вы будете перенаправлены на страницу входа.');

      redirectTimer.current = setTimeout(() => {
        navigate('/login', { state: location.state });
      }, 2000);
    } catch (err) {
      setError(translateApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFieldFocus = (field: 'email' | 'password') => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated[field];
      if (Object.keys(updated).length === 0) {
        setError('');
      }
      return updated;
    });
  };

  return (
    <section className="registration-page">
      <div className="registration-container">
        <h1 className="registration-title">Регистрация</h1>

        {authMessage && <div className="ui-notice ui-notice-info">{authMessage}</div>}
        {error && <div className="error-message">{error}</div>}
        {successMessage && <div className="success-message">{successMessage}</div>}

        <form className="registration-form" onSubmit={handleRegister} noValidate>
          <div className="form-group">
            <label className="form-label">
              Почта <span className="required">*</span>
            </label>
            <input
              type="email"
              className="form-input"
              aria-invalid={fieldErrors.email}
              placeholder="Почта"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => handleFieldFocus('email')}
              disabled={isLoading || !!successMessage}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Пароль <span className="required">*</span>
            </label>
            <input
              type="password"
              className="form-input"
              aria-invalid={fieldErrors.password}
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => handleFieldFocus('password')}
              disabled={isLoading || !!successMessage}
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="register-button"
            disabled={isLoading || !!successMessage}
          >
            {isLoading ? 'Регистрация...' : successMessage ? 'Перенаправление...' : 'Зарегистрироваться'}
          </button>

          <p className="login-link">
            Уже есть аккаунт?{' '}
            <button
              type="button"
              className="link-button"
              onClick={() => navigate('/login', { state: location.state })}
              disabled={isLoading || !!successMessage}
            >
              Войти
            </button>
          </p>
        </form>
      </div>
    </section>
  );
};

export default RegistrationPage;
