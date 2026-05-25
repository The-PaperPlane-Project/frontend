import React, { useState } from 'react';
import './ReferenceInfoPage.css';

const ReferenceInfoPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'main' | 'about'>('main');

  return (
    <section className="reference-page">
      <div className="reference-container">
        <h1 className="reference-title">Справочная информация</h1>
        
        {/* Вкладки */}
        <div className="reference-tabs">
          <button 
            className={`reference-tab ${activeTab === 'main' ? 'active' : ''}`} 
            onClick={() => setActiveTab('main')}
          >
            О разработчиках
          </button>
          <button 
            className={`reference-tab ${activeTab === 'about' ? 'active' : ''}`} 
            onClick={() => setActiveTab('about')}
          >
            О системе
          </button>
        </div>

        {/* Контент вкладок */}
        <div className="reference-content">
          {activeTab === 'main' && (
            <div className="title-sheet">
              {/* Шапка титульного листа */}
              <header className="sheet-header">
                <h2 className="university-name">Самарский университет, факультет информатики</h2>
                <h3 className="project-type">
                  Курсовой проект по дисциплине «Программная инженерия»
                </h3>
                <h1 className="project-theme">
                  по теме «Автоматизированная система бронирования билетов в самолете»
                </h1>
              </header>

              {/* Разработчики */}
              <section className="developers-block">
                <h4 className="developers-title">Разработчики (студенты группы 6304-020302D):</h4>
                <ul className="developers-list">
                  <li>Бузин В.А.</li>
                  <li>Раньжин К.Э.</li>
                  <li>Жуков Н.А.</li>
                  <li>Тарашев К.А.</li>
                  <li>Маликов Н.Д.</li>
                </ul>
                <p className="year">2026 г.</p>
              </section>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="about-section">
              <section id="system-info-section" className="info-card">
                <h2>О системе</h2>
                <p className="info-text">
                  Система бронирования билетов в самолете — это веб-приложение, 
                  разработанное для автоматизации процессов бронирования мест внутри самолёта
                  и управления внутренними процессами аэропорта.
                </p>
                
                <h3>Основные функции:</h3>
                <ul className="feature-list">
                  <li>Поиск рейсов и бронирование билетов</li>
                  <li>Управление профилем пользователя</li>
                  <li>Управление данными пассажиров</li>
                  <li>Администрирование системы</li>
                </ul>

                <h3>Технологии:</h3>
                <div className="tech-stack">
                  <span className="tech-badge">React</span>
                  <span className="tech-badge">TypeScript</span>
                  <span className="tech-badge">Vite</span>
                  <span className="tech-badge">CSS Modules</span>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ReferenceInfoPage;