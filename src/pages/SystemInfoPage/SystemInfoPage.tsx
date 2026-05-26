import React from 'react';
import './SystemInfoPage.css';

const infoSections = [
  {
    title: 'Бронирование билетов',
    items: [
      'Выберите рейс в поиске или расписании и нажмите кнопку бронирования.',
      'Проверьте данные пассажира перед подтверждением заявки.',
      'Информация о билете появится в личном кабинете после оформления.',
    ],
  },
  {
    title: 'Документы пассажира',
    items: [
      'Для взрослых пассажиров используется паспорт РФ.',
      'Для детей используется свидетельство о рождении.',
      'Номер документа вводится без букв и дополнительных символов.',
    ],
  },
  {
    title: 'Регистрация на рейс',
    items: [
      'Регистрация отображается в статусе рейса в расписании.',
      'Бронирование закрывается после начала регистрации или при задержке рейса.',
      'При изменении статуса рейса проверьте расписание перед выездом в аэропорт.',
    ],
  },
  {
    title: 'Возврат и отмена',
    items: [
      'Отменить билет можно во вкладке "Мои билеты" в личном кабинете.',
      'После отмены билет удаляется из списка активных бронирований.',
      'Если действие выполнено ошибочно, обратитесь в техническую поддержку.',
    ],
  },
];

const SystemInfoPage: React.FC = () => {
  return (
    <main className="system-info-page">
      <div className="container">
        <section className="system-info-hero">
          <h1>Сведения о системе</h1>
          <p>
            Основные правила работы с расписанием, бронированием, пассажирами и билетами.
          </p>
        </section>

        <section className="system-info-grid" aria-label="Разделы справки">
          {infoSections.map((section) => (
            <article className="system-info-card" key={section.title}>
              <h2>{section.title}</h2>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="support-panel">
          <div>
            <h2>Техническая поддержка</h2>
            <p>Если вопрос не решён, напишите или позвоните в поддержку в рабочее время.</p>
          </div>
          <div className="support-actions">
            <a href="mailto:tech@primer.ru">tech@primer.ru</a>
            <a href="tel:+70000000000">+7 (000) 000-00-00</a>
          </div>
        </section>
      </div>
    </main>
  );
};

export default SystemInfoPage;