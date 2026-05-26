import React from 'react';
import './DevelopersPage.css';

const DevelopersPage: React.FC = () => {
  return (
    <main className="developers-page">
      <div className="container">
        <section className="developers-hero">
          <h1>Сведения о разработчиках</h1>
          <p>Информация о команде и научном руководителе проекта.</p>
        </section>

        <div className="developers-content">
          <section className="developers-card">
            <h2>Разработчики</h2>
            <p className="subtitle">Студенты группы 6304-020302D</p>
            <ul className="developers-list">
              <li>Бузин В.А.</li>
              <li>Раньжин К.Э.</li>
              <li>Жуков Н.А.</li>
              <li>Тарашев К.А.</li>
              <li>Маликов Н.Д.</li>
            </ul>
          </section>

          <section className="developers-card">
            <h2>Научный руководитель</h2>
            <p className="leader-name">Зеленко Л.С.</p>
            <p className="leader-title">Доцент, кандидат технических наук</p>
          </section>

          <section className="developers-card">
            <h2>Учебное заведение</h2>
            <p>
              <strong>Самарский национальный исследовательский университет имени академика С.П. Королёва</strong><br />
              Факультет информатики<br />
              Дисциплина: Программная инженерия<br />
              2026 г.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
};

export default DevelopersPage;