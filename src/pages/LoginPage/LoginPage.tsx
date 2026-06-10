import React, { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, translateApiError } from '../../data/api';
import { saveUserSession } from '../../data/session';
import { refreshAirportDatabase } from '../../data/storage';
import './LoginPage.css';

const getLocationStateValue = (state: unknown, key: 'from' | 'message') => {
  if (typeof state !== 'object' || state === null || !(key in state)) {
    return '';
  }

  const value = (state as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : '';
};

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const authMessage = getLocationStateValue(location.state, 'message');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: boolean; password?: boolean }>({});
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  const validate = (): boolean => {
    const errors: { email?: boolean; password?: boolean } = {};

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      errors.email = true;
    }
    if (!password || password.length < 5) {
      errors.password = true;
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError('Пожалуйста, проверьте заполнение данных');
      return false;
    }

    setError('');
    return true;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!validate()) return;

    setIsLoading(true);

    try {
      const token = await authApi.login(email.trim(), password);
      const user = await authApi.me(token.access_token);
      saveUserSession(user.email, token.access_token, user.id);
      await refreshAirportDatabase().catch(() => undefined);
      setSuccessMessage('Вход выполнен успешно! Перенаправление...');

      redirectTimer.current = setTimeout(() => {
        const redirectTo = getLocationStateValue(location.state, 'from') || '/lk';

        navigate(redirectTo);
      }, 1500);
    } catch (err) {
      setError(translateApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = () => {
    navigate('/register', { state: location.state });
  };

  const handleFieldFocus = (field: 'email' | 'password') => {
    setFieldErrors(prev => {
      const updated = { ...prev };
      delete updated[field];
      if (Object.keys(updated).length === 0) {
        setError('');
      }
      return updated;
    });
  };

  return (
    <section className="login-page">
      <div className="login-container">
        <h1 className="login-title">Вход в личный кабинет</h1>

        {authMessage && <div className="ui-notice ui-notice-info">{authMessage}</div>}
        {error && <div className="error-message">{error}</div>}
        {successMessage && <div className="success-message">{successMessage}</div>}

        <form className="login-form" onSubmit={handleLogin}>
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
              onChange={e => setEmail(e.target.value)}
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
              onChange={e => setPassword(e.target.value)}
              onFocus={() => handleFieldFocus('password')}
              disabled={isLoading || !!successMessage}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isLoading || !!successMessage}
          >
            {isLoading ? 'Вход...' : successMessage ? 'Выполняется...' : 'Войти'}
          </button>

          <p className="register-link">
            Нет аккаунта?{' '}
            <button
              type="button"
              className="link-button"
              onClick={handleRegister}
              disabled={isLoading || !!successMessage}
            >
              Зарегистрироваться
            </button>
          </p>
        </form>
      </div>
    </section>
  );
};

export default LoginPage;
