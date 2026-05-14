import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearUserSession } from '../../data/session';
import './Header.css';

const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isOnAccountPage = location.pathname.startsWith('/lk');

  const getNavLinkClass = (path: string) => {
    return location.pathname === path ? 'nav-link active' : 'nav-link';
  };

  const handleLogout = () => {
    clearUserSession();
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="container header-container">
        <Link to="/" className="logo" aria-label="PAPER PLANE">
          <span className="logo-icon">✈</span>
          <span className="logo-text">
            PAPER <span>PLANE</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Основная навигация">
          <Link to="/schedule" className={getNavLinkClass('/schedule')}>
            Расписание
          </Link>
          <Link to="/system" className={getNavLinkClass('/system')}>
            Справочная информация
          </Link>

          {isOnAccountPage ? (
            <button type="button" className="nav-link logout-btn" onClick={handleLogout}>
              Выход
            </button>
          ) : (
            <Link to="/lk" className={`${getNavLinkClass('/lk')} login-btn`}>
              Личный кабинет
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
