import React from 'react';
import './ReferenceInfoPage.css';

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
      'Отменить билет можно во вкладке “Мои билеты” в личном кабинете.',
      'После отмены билет удаляется из списка активных бронирований.',
      'Если действие выполнено ошибочно, обратитесь в техническую поддержку.',
    ],
  },
];

const ReferenceInfoPage: React.FC = () => {
  return (
    <main className="reference-page">
      <div className="container">
        <section className="reference-hero">
          <h1>Справочная информация</h1>
          <p>
            Основные правила работы с расписанием, бронированием, пассажирами и билетами.
          </p>
        </section>

        <section className="reference-grid" aria-label="Разделы справки">
          {infoSections.map((section) => (
            <article className="reference-card" key={section.title}>
              <h2>{section.title}</h2>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        {/* Новый блок – Сведения о разработчиках */}
        <section style={{ marginTop: '24px' }}>
          <article className="reference-card">
            <h2>Сведения о разработчиках</h2>

            <p style={{ marginBottom: '8px' }}>
              <strong>Разработчики (студенты группы 6304-020302D):</strong>
            </p>
            <ul>
              <li>В.А. Бузин</li>
              <li>К.Э. Раньжин</li>
              <li>Н.А. Жуков</li>
              <li>К.А. Тарашев</li>
              <li>Н.Д. Маликов</li>
            </ul>

            <p style={{ marginTop: '12px', marginBottom: '12px' }}>
              <strong>Руководитель:</strong> Л.С. Зеленко
            </p>

            <p>
              Проект создан студентами при поддержке Самарского национального
              исследовательского университета имени академика С. П. Королёва
            </p>
          </article>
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

export default ReferenceInfoPage;