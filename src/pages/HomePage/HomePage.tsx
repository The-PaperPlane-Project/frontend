import React from 'react';
import FlightSearch from '../../components/FlightSearch/FlightSearch';
import Schedule from '../../components/Schedule/Schedule';
import Advantages from '../../components/Advantages/Advantages';

const HomePage: React.FC = () => {
  return (
    <>
      <FlightSearch />
      <Schedule compact title="Расписание ближайших рейсов" />
      <Advantages />
    </>
  );
};

export default HomePage;
