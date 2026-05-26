import React from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import { isUserLoggedIn } from './data/session';
import AdminPage from './pages/AdminPage/AdminPage';
import DataPage from './pages/DataPage/DataPage';
import HomePage from './pages/HomePage/HomePage';
import LKPage from './pages/LKPage';
import LoginPage from './pages/LoginPage/LoginPage';
import SystemInfoPage from './pages/SystemInfoPage/SystemInfoPage';
import DevelopersPage from './pages/DevelopersPage/DevelopersPage';
import RegistrationPage from './pages/RegistrationPage/RegistrationPage';
import SchedulePage from './pages/SchedulePage/SchedulePage';

const MainLayout: React.FC = () => (
  <>
    <Header />
    <Outlet />
    <Footer />
  </>
);

const NoFooterLayout: React.FC = () => (
  <>
    <Header />
    <Outlet />
  </>
);

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const location = useLocation();

  if (!isUserLoggedIn()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
};

const NotFoundPage: React.FC = () => (
  <main className="not-found-page">
    <div className="container">
      <h1>404</h1>
      <p>Страница не найдена</p>
    </div>
  </main>
);

const App: React.FC = () => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const isDataPageQuery =
    location.search === '?/data' || queryParams.has('/data') || queryParams.has('data');

  if (isDataPageQuery) {
    return (
      <>
        <Header />
        <DataPage />
        <Footer />
      </>
    );
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/system" element={<SystemInfoPage />} />
        <Route path="/developers" element={<DevelopersPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/data" element={<DataPage />} />
      </Route>

      <Route element={<NoFooterLayout />}>
        <Route path="/lk" element={<ProtectedRoute><LKPage /></ProtectedRoute>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegistrationPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
