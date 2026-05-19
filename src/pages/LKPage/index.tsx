import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isUserLoggedIn } from '../../data/session';
import ProfileTab from './ProfileTab';
import PassengersTab from './PassengersTab';
import TicketsTab from './TicketsTab';
import './LKPage.css';

const LKPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'profile' | 'passengers' | 'tickets'>('profile');

  useEffect(() => {
    if (!isUserLoggedIn()) {
      navigate('/login', {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
    }
  }, [location.pathname, location.search, navigate]);

  if (!isUserLoggedIn()) return null;

  return (
    <section className="lk-page">
      <div className="lk-container">
        <h1 className="lk-title">Личный кабинет</h1>

        <div className="lk-tabs">
          <button 
            className={`lk-tab ${activeTab === 'profile' ? 'active' : ''}`} 
            onClick={() => setActiveTab('profile')}
          >
            Профиль
          </button>
          <button 
            className={`lk-tab ${activeTab === 'passengers' ? 'active' : ''}`} 
            onClick={() => setActiveTab('passengers')}
          >
            Пассажиры
          </button>
          <button 
            className={`lk-tab ${activeTab === 'tickets' ? 'active' : ''}`} 
            onClick={() => setActiveTab('tickets')}
          >
            Мои билеты
          </button>
        </div>

        <div className="lk-content">
          {activeTab === 'profile' && <ProfileTab />}
          {activeTab === 'passengers' && <PassengersTab />}
          {activeTab === 'tickets' && <TicketsTab />}
        </div>
      </div>
    </section>
  );
};

export default LKPage;
