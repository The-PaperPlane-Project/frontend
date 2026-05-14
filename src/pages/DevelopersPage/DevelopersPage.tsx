import React from 'react';
import './DevelopersPage.css';

const DevelopersPage: React.FC = () => {
  return (
    <main className="developers-page">
      <div className="developers-container">
        <div className="developers-content">
          <header className="developers-header">
            <h1 className="university-title">Сведения о разработчиках</h1>
            
            <div className="project-info">
              <h2 className="university">
                Самарский университет
              </h2>
              <h2 className="department">
                Кафедра программных систем
              </h2>
              <h2 className="project-discipline">
                Курсовой проект по дисциплине «Программная инженерия»
              </h2>
              <h3 className="project-theme">
                Тема проекта: «Автоматизированная система бронирования билетов в самолете»
              </h3>
            </div>

            <div className="developers-section">
              <h4 className="developers-label">Разработчики (студенты группы 6304-020302D):</h4>
              <ul className="developers-list">
                <li>Бузин В.А.</li>
                <li>Раньжин К.Э.</li>
                <li>Жуков Н.А.</li>
                <li>Тарашев К.А.</li>
                <li>Маликов Н.Д.</li>
              </ul>
            </div>

            <p className="year">2026 г.</p>
          </header>

        </div>
      </div>
    </main>
  );
};

export default DevelopersPage;