import React from 'react';
import { Link } from 'react-router-dom';
import ssauLogo from '../../assets/ssau-logo.svg';
import './Footer.css';

const Footer: React.FC = () => {
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div className="footer-section">
          <h3 className="footer-title">Навигация</h3>
          <ul className="footer-links">
            <li>
              <Link to="/">Главная</Link>
            </li>
            <li>
              <Link to="/schedule">Расписание</Link>
            </li>
            <li>
              <Link to="/lk">Личный кабинет</Link>
            </li>
            <li>
              <Link to="/system">Сведения о системе</Link>
            </li>
            <li>
              <Link to="/developers">Сведения о разработчиках</Link>
            </li>
          </ul>
        </div>

        <div className="footer-section">
          <div className="tech-support">
            <h3 className="footer-title">Техническая поддержка</h3>
            <ul className="support-contacts">
              <li>
                Почта: <a href="mailto:tech@primer.ru">tech@primer.ru</a>
              </li>
              <li>
                Телефон: <a href="tel:+70000000000">+7 (000) 000-00-00</a>
              </li>
              <li>
                График работы: <span className="work-hours">пн-пт 9:00 - 18:00</span>
              </li>
            </ul>
          </div>

          <div className="project-info">
            <div className="project-text">
              <p>
                Проект создан студентами при поддержке <br />
                <b>
                  Самарского национального исследовательского <br />
                  университета имени академика С. П. Королёва
                </b>
              </p>
            </div>
            <div className="project-logo">
              <img src={ssauLogo} alt="Самарский университет" />
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-logo">
          <span className="footer-bottom-icon">✈</span>
          <span className="footer-bottom-text">PAPER PLANE</span>
        </div>
        <p>&copy; {new Date().getFullYear()} PAPER PLANE. Все права защищены.</p>
      </div>
    </footer>
  );
};

export default Footer;
