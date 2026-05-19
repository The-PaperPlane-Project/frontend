import React from "react";
import "./Advantages.css";

interface Advantage {
  id: number;
  icon: string;
  title: string;
  description: string;
}

const advantagesData: Advantage[] = [
  {
    id: 1,
    icon: "📞",
    title: "Поддержка 24/7",
    description: "поможем с любым вопросом в любой точке мира.",
  },
  {
    id: 2,
    icon: "🎫",
    title: "Моментальное бронирование",
    description: "билет приходит на почту за 2 минуты.",
  },
  {
    id: 3,
    icon: "🔄",
    title: "Легкий возврат билетов",
    description: "верните билет за 2 минуты без комиссии.",
  },
];

const Advantages: React.FC = () => {
  return (
    <section className="advantages">
      <div className="container">
        <h2 className="section-title">Наши преимущества</h2>
        <div className="advantages-grid">
          {advantagesData.map((advantage) => (
            <div key={advantage.id} className="advantage-card">
              <div className="advantage-icon">{advantage.icon}</div>
              <h3 className="advantage-title">{advantage.title}</h3>
              <p className="advantage-description">{advantage.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Advantages;
