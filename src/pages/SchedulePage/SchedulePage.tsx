import React from 'react';
import { useLocation } from 'react-router-dom';
import Schedule from '../../components/Schedule/Schedule';

const SchedulePage: React.FC = () => {
  const location = useLocation();

  return <Schedule key={location.key} title="Расписание" />;
};

export default SchedulePage;
