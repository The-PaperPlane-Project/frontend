import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BASE_AIRPORT, getAirportLabel, isBaseAirport } from '../../data/airport';
import {
  cabinTools,
  createCabinMatrix,
  defaultCities,
  defaultPlanes,
  normalizePlane,
  resizeCabinMatrix,
} from '../../data/admin';
import {
  DEFAULT_FLIGHT_BASE_PRICE,
  defaultFlights,
  flightStatusOptions,
  formatPrice,
  getCabinClassPrice,
  getStatusClass,
  getStatusText,
} from '../../data/flights';
import type { Flight, FlightStatus, FlightType } from '../../data/flights';
import { normalizeLookupValue } from '../../data/account';
import {
  useAdminAuth,
  useCities,
  useFlights,
  usePlanes,
  useAllTickets,
  useUsers,
} from '../../hooks/useAirportData';
import type { Ticket, UserAccount } from '../../types/account';
import type { AirportCity, CabinCellType, Plane } from '../../types/cabin';
import { createDateTime, formatDateShort, toIsoDate } from '../../utils/date';
import SeatMap from '../../components/SeatMap/SeatMap';
import Button from '../../components/UI/Button';
import Notice from '../../components/UI/Notice';
import { adminApi, authApi, ticketApi, translateApiError } from '../../data/api';
import { refreshAirportDatabase } from '../../data/storage';
import './AdminPage.css';

type AdminTab = 'planes' | 'flights' | 'tickets' | 'admins';
type StatusFormValue = Exclude<FlightStatus, null> | 'none';
type NoticeVariant = 'success' | 'error' | 'info';
type FieldErrors<T extends string> = Partial<Record<T, boolean>>;
type LoginFormField = 'username' | 'password';
type AdminFormField = 'email' | 'password';
type PlaneFormField = 'name' | 'model';
type CityFormField = 'name' | 'code';
type FlightFormField = keyof FlightFormState;

interface FlightFormState {
  flightNumber: string;
  airline: string;
  flightType: FlightType;
  planeId: string;
  originCode: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  basePrice: string;
  status: StatusFormValue;
}

interface PendingAction {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
}

interface AlertDialog {
  title: string;
  text: string;
  actionLabel?: string;
}

const clamp = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, value));
};

const DEFAULT_CABIN_ROWS = 8;
const DEFAULT_CABIN_COLS = 4;

const getNextId = (ids: number[], fallback: number) => {
  return ids.length > 0 ? Math.max(...ids) + 1 : fallback;
};

const getCityLabel = (city: AirportCity) => `${city.name} ${city.code}`;

const getRouteCities = (cities: AirportCity[]) => {
  return cities.filter((city) => !isBaseAirport(city.code));
};

const formatTimeInput = (date: Date) => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${hours}:${minutes}`;
};

const getDefaultFlightSchedule = () => {
  const departure = new Date();
  departure.setMinutes(departure.getMinutes() + 60);
  departure.setSeconds(0, 0);

  const arrival = new Date(departure);
  arrival.setMinutes(arrival.getMinutes() + 100);

  return {
    departureDate: toIsoDate(departure),
    departureTime: formatTimeInput(departure),
    arrivalDate: toIsoDate(arrival),
    arrivalTime: formatTimeInput(arrival),
  };
};

const getCurrentMinuteTimestamp = () => {
  const currentMinute = new Date();
  currentMinute.setSeconds(0, 0);

  return currentMinute.getTime();
};

const copyCabinMatrix = (matrix: Plane['cabinMatrix']) => {
  return matrix.map((row) => row.map((cell) => ({ ...cell })));
};

const statusFormOptions: Array<{ value: StatusFormValue; label: string }> = [
  { value: 'none', label: getStatusText(null) },
  ...flightStatusOptions,
];

const getBlankFlightForm = (
  planes: Plane[],
  cities: AirportCity[],
  flights: Flight[],
): FlightFormState => {
  const destination = getRouteCities(cities)[0] ?? cities[0];
  const nextFlightId = getNextId(flights.map((flight) => flight.id), 501);
  const schedule = getDefaultFlightSchedule();

  return {
    flightNumber: `PP-${String(nextFlightId).padStart(3, '0')}`,
    airline: 'Paper Plane',
    flightType: 'departure',
    planeId: String(planes[0]?.id ?? ''),
    originCode: BASE_AIRPORT.code,
    destinationCode: destination?.code ?? '',
    departureDate: schedule.departureDate,
    departureTime: schedule.departureTime,
    arrivalDate: schedule.arrivalDate,
    arrivalTime: schedule.arrivalTime,
    basePrice: String(DEFAULT_FLIGHT_BASE_PRICE),
    status: 'none',
  };
};

const AdminPage: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useAdminAuth();
  const [normalizedPlanes] = usePlanes();
  const [cities] = useCities();
  const [flights] = useFlights();
  const [tickets] = useAllTickets();
  const [users] = useUsers();
  const routeCities = useMemo(() => getRouteCities(cities), [cities]);

  const [activeTab, setActiveTab] = useState<AdminTab>('planes');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [adminToken, setAdminToken] = useState('');
  const [currentAdminId, setCurrentAdminId] = useState<number | null>(null);
  const [loginError, setLoginError] = useState('');
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [loginFieldErrors, setLoginFieldErrors] = useState<FieldErrors<LoginFormField>>({});
  const [notice, setNotice] = useState<{ message: string; variant: NoticeVariant } | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [adminForm, setAdminForm] = useState({ email: '', password: '' });
  const [adminFieldErrors, setAdminFieldErrors] = useState<FieldErrors<AdminFormField>>({});
  const [isAdminSaving, setIsAdminSaving] = useState(false);
  const [planeForm, setPlaneForm] = useState({ name: '', model: '' });
  const [planeFieldErrors, setPlaneFieldErrors] = useState<FieldErrors<PlaneFormField>>({});
  const [draftCabinRows, setDraftCabinRows] = useState(String(DEFAULT_CABIN_ROWS));
  const [draftCabinCols, setDraftCabinCols] = useState(String(DEFAULT_CABIN_COLS));
  const [draftCabinMatrix, setDraftCabinMatrix] = useState(() =>
    createCabinMatrix(DEFAULT_CABIN_ROWS, DEFAULT_CABIN_COLS),
  );
  const [newCity, setNewCity] = useState({ name: '', code: '' });
  const [cityFieldErrors, setCityFieldErrors] = useState<FieldErrors<CityFormField>>({});
  const [flightForm, setFlightForm] = useState(() =>
    getBlankFlightForm(defaultPlanes, defaultCities, defaultFlights),
  );
  const [flightFieldErrors, setFlightFieldErrors] = useState<FieldErrors<FlightFormField>>({});
  const [isPlaneModalOpen, setIsPlaneModalOpen] = useState(false);
  const [editingPlaneId, setEditingPlaneId] = useState<number | null>(null);
  const [activeTool, setActiveTool] = useState<CabinCellType>('economy');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [alertDialog, setAlertDialog] = useState<AlertDialog | null>(null);

  const admins = useMemo(
    () => users.filter((user): user is UserAccount => user.role === 'admin'),
    [users],
  );
  const editingPlane = normalizedPlanes.find((plane) => plane.id === editingPlaneId) ?? null;
  const draftPlane = useMemo<Plane>(
    () => ({
      id: editingPlaneId ?? 0,
      name: planeForm.name.trim() || 'Новый самолёт',
      model: planeForm.model.trim() || 'Модель / номер',
      typeLabel: 'Пассажирский',
      cabinRows: draftCabinMatrix.length,
      cabinCols: draftCabinMatrix[0]?.length ?? DEFAULT_CABIN_COLS,
      cabinMatrix: draftCabinMatrix,
    }),
    [draftCabinMatrix, editingPlaneId, planeForm.model, planeForm.name],
  );
  const todayIso = toIsoDate(new Date());
  const minArrivalDate = [todayIso, flightForm.departureDate].sort().at(-1) ?? todayIso;

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const showNotice = (message: string, variant: NoticeVariant = 'success') => {
    setNotice({ message, variant });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 5000);
  };

  const showAlert = (title: string, text: string, actionLabel = 'Понятно') => {
    setAlertDialog({ title, text, actionLabel });
  };

  const clearFieldError = <T extends string>(
    setErrors: React.Dispatch<React.SetStateAction<FieldErrors<T>>>,
    field: T,
  ) => {
    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError('');
    setLoginFieldErrors({});

    const email = login.username.trim() === 'admin' ? 'admin@paperplane.ru' : login.username.trim();

    if (!email || !login.password) {
      setLoginFieldErrors({ username: !email, password: !login.password });
      setLoginError('Введите логин и пароль');
      return;
    }

    setIsLoginLoading(true);

    try {
      const token = await authApi.login(email, login.password);
      const user = await authApi.me(token.access_token);

      if (user.role !== 'admin') {
        setLoginFieldErrors({ username: true, password: true });
        setLoginError('У пользователя нет прав администратора');
        return;
      }

      setAdminToken(token.access_token);
      setCurrentAdminId(user.id);
      setIsAuthenticated(true);
      await refreshAirportDatabase().catch(() => undefined);
      setLogin({ username: '', password: '' });
    } catch (error) {
      setLoginFieldErrors({ username: true, password: true });
      setLoginError(translateApiError(error));
    } finally {
      setIsLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAdminToken('');
    setCurrentAdminId(null);
    setNotice(null);
  };

  const handleCreateAdmin = async () => {
    const email = adminForm.email.trim().toLowerCase();
    const password = adminForm.password;
    const nextErrors: FieldErrors<AdminFormField> = {};

    setAdminFieldErrors({});

    if (!email || !/\S+@\S+\.\S+/.test(email)) nextErrors.email = true;
    if (password.length < 5 || password.length > 24) nextErrors.password = true;

    if (Object.keys(nextErrors).length > 0) {
      setAdminFieldErrors(nextErrors);
      showNotice('Введите корректный email и пароль от 5 до 24 символов', 'error');
      return;
    }

    if (users.some((user) => normalizeLookupValue(user.email) === normalizeLookupValue(email))) {
      setAdminFieldErrors({ email: true });
      showNotice('Пользователь с таким email уже зарегистрирован', 'error');
      return;
    }

    try {
      if (!adminToken) {
        showNotice('Сессия администратора истекла. Войдите заново.', 'error');
        setIsAuthenticated(false);
        return;
      }

      setIsAdminSaving(true);
      await adminApi.createAdmin(adminToken, email, password);
      await refreshAirportDatabase();
      setAdminForm({ email: '', password: '' });
      setAdminFieldErrors({});
      showNotice('Администратор добавлен');
    } catch (error) {
      showNotice(translateApiError(error), 'error');
    } finally {
      setIsAdminSaving(false);
    }
  };

  const requestDeleteAdmin = (admin: UserAccount) => {
    if (admin.id === currentAdminId) {
      showNotice('Нельзя удалить текущий аккаунт администратора', 'error');
      return;
    }

    if (admins.length <= 1) {
      showNotice('Нельзя удалить последнего администратора', 'error');
      return;
    }

    setPendingAction({
      title: 'Удаление администратора',
      text: `Удалить администратора ${admin.email}?`,
      confirmLabel: 'Удалить',
      onConfirm: async () => {
        try {
          if (!adminToken) throw new Error('Сессия администратора истекла. Войдите заново.');
          await adminApi.deleteAdmin(adminToken, admin.id);
          await refreshAirportDatabase();
          showNotice('Администратор удалён');
        } catch (error) {
          showNotice(translateApiError(error), 'error');
        }
      },
    });
  };

  const resetFlightForm = (nextFlights = flights) => {
    setFlightForm(getBlankFlightForm(normalizedPlanes, cities, nextFlights));
    setFlightFieldErrors({});
  };

  const resetPlaneDraft = () => {
    setPlaneForm({ name: '', model: '' });
    setPlaneFieldErrors({});
    setDraftCabinRows(String(DEFAULT_CABIN_ROWS));
    setDraftCabinCols(String(DEFAULT_CABIN_COLS));
    setDraftCabinMatrix(createCabinMatrix(DEFAULT_CABIN_ROWS, DEFAULT_CABIN_COLS));
  };

  const handleFlightTypeChange = (type: FlightType) => {
    const counterpartCode = routeCities[0]?.code ?? '';

    setFlightFieldErrors({});
    setFlightForm((currentForm) => ({
      ...currentForm,
      flightType: type,
      originCode: type === 'departure' ? BASE_AIRPORT.code : counterpartCode,
      destinationCode: type === 'departure' ? counterpartCode : BASE_AIRPORT.code,
    }));
  };

  const closePlaneModal = () => {
    setIsPlaneModalOpen(false);
    setEditingPlaneId(null);
    resetPlaneDraft();
  };

  const openCreatePlaneModal = () => {
    resetPlaneDraft();
    setEditingPlaneId(null);
    setIsPlaneModalOpen(true);
  };

  const openEditPlaneModal = (plane: Plane) => {
    const normalizedPlane = normalizePlane(plane);

    setPlaneFieldErrors({});
    setPlaneForm({
      name: normalizedPlane.name,
      model: normalizedPlane.model,
    });
    setDraftCabinRows(String(normalizedPlane.cabinRows));
    setDraftCabinCols(String(normalizedPlane.cabinCols));
    setDraftCabinMatrix(copyCabinMatrix(normalizedPlane.cabinMatrix));
    setEditingPlaneId(normalizedPlane.id);
    setIsPlaneModalOpen(true);
  };

  const handleSavePlane = async () => {
    const name = planeForm.name.trim();
    const model = planeForm.model.trim();
    setPlaneFieldErrors({});

    if (!name || !model) {
      setPlaneFieldErrors({
        name: !name,
        model: !model,
      });
      showNotice('Введите название и модель / номер самолёта', 'error');
      return;
    }

    if (
      normalizedPlanes.some(
        (plane) =>
          plane.id !== editingPlaneId &&
          normalizeLookupValue(plane.name) === normalizeLookupValue(name),
      )
    ) {
      setPlaneFieldErrors({ name: true });
      showAlert(
        'Дубликат самолёта',
        `Самолёт с названием «${name}» уже есть. Измените название, чтобы сохранить карточку.`,
      );
      return;
    }

    if (
      normalizedPlanes.some(
        (plane) =>
          plane.id !== editingPlaneId &&
          normalizeLookupValue(plane.model) === normalizeLookupValue(model),
      )
    ) {
      setPlaneFieldErrors({ model: true });
      showAlert(
        'Дубликат самолёта',
        `Самолёт с моделью / номером «${model}» уже есть. Укажите отличающееся значение.`,
      );
      return;
    }

    const payload = {
      name,
      model,
      typeLabel: editingPlane?.typeLabel ?? 'Пассажирский',
      cabinRows: draftPlane.cabinRows,
      cabinCols: draftPlane.cabinCols,
      cabinMatrix: copyCabinMatrix(draftCabinMatrix),
    };

    const isEditingPlane = Boolean(editingPlaneId);

    try {
      if (!adminToken) {
        showNotice('Сессия администратора истекла. Войдите заново.', 'error');
        setIsAuthenticated(false);
        return;
      }
      if (editingPlaneId) {
        await adminApi.updateAirplane(adminToken, editingPlaneId, payload);
      } else {
        await adminApi.createAirplane(adminToken, payload);
      }
      await refreshAirportDatabase();
      closePlaneModal();
      showNotice(isEditingPlane ? 'Самолёт обновлён' : 'Самолёт добавлен');
    } catch (error) {
      showNotice(translateApiError(error), 'error');
    }
  };

  const updateDraftCabinCell = (rowIndex: number, colIndex: number) => {
    setDraftCabinMatrix((currentMatrix) =>
      currentMatrix.map((row, currentRowIndex) =>
        row.map((cell, currentColIndex) =>
          currentRowIndex === rowIndex && currentColIndex === colIndex
            ? { type: activeTool }
            : { ...cell },
        ),
      ),
    );
  };

  const applyDraftCabinSize = () => {
    const rows = clamp(Number(draftCabinRows) || DEFAULT_CABIN_ROWS, 3, 20);
    const cols = clamp(Number(draftCabinCols) || DEFAULT_CABIN_COLS, 2, 8);

    setDraftCabinRows(String(rows));
    setDraftCabinCols(String(cols));
    setDraftCabinMatrix((currentMatrix) => resizeCabinMatrix(currentMatrix, rows, cols));
  };

  const resetDraftCabin = () => {
    const rows = clamp(Number(draftCabinRows) || DEFAULT_CABIN_ROWS, 3, 20);
    const cols = clamp(Number(draftCabinCols) || DEFAULT_CABIN_COLS, 2, 8);

    setDraftCabinRows(String(rows));
    setDraftCabinCols(String(cols));
    setDraftCabinMatrix(createCabinMatrix(rows, cols));
  };

  const requestDeletePlane = (plane: Plane) => {
    if (flights.some((flight) => flight.planeId === plane.id)) {
      showNotice('Нельзя удалить самолёт, который используется в рейсах', 'error');
      return;
    }

    setPendingAction({
      title: 'Удаление самолёта',
      text: `Удалить ${plane.name}?`,
      confirmLabel: 'Удалить',
      onConfirm: async () => {
        try {
          if (!adminToken) throw new Error('Сессия администратора истекла. Войдите заново.');
          await adminApi.deleteAirplane(adminToken, plane.id);
          await refreshAirportDatabase();
          if (editingPlaneId === plane.id) setEditingPlaneId(null);
          showNotice('Самолёт удалён');
        } catch (error) {
          showNotice(translateApiError(error), 'error');
        }
      },
    });
  };

  const handleAddCity = async () => {
    const name = newCity.name.trim();
    const code = newCity.code.trim().toUpperCase();
    setCityFieldErrors({});

    if (!name || !code) {
      setCityFieldErrors({
        name: !name,
        code: !code,
      });
      showNotice('Введите город и код аэропорта', 'error');
      return;
    }

    if (cities.some((city) => normalizeLookupValue(city.name) === normalizeLookupValue(name))) {
      setCityFieldErrors({ name: true });
      showNotice('Город с таким названием уже есть', 'error');
      return;
    }

    if (cities.some((city) => city.code.toUpperCase() === code)) {
      setCityFieldErrors({ code: true });
      showNotice('Такой код аэропорта уже есть', 'error');
      return;
    }

    try {
      if (!adminToken) {
        showNotice('Сессия администратора истекла. Войдите заново.', 'error');
        setIsAuthenticated(false);
        return;
      }
      await adminApi.createCity(adminToken, { name, code });
      await refreshAirportDatabase();
      setNewCity({ name: '', code: '' });
      setCityFieldErrors({});
      showNotice('Город добавлен');
    } catch (error) {
      showNotice(translateApiError(error), 'error');
    }
  };

  const requestDeleteCity = (city: AirportCity) => {
    if (isBaseAirport(city.code)) {
      showNotice('Самару нельзя удалить: это базовый аэропорт', 'error');
      return;
    }

    if (
      flights.some(
        (flight) => flight.originCode === city.code || flight.destinationCode === city.code,
      )
    ) {
      showNotice('Нельзя удалить город, который используется в рейсах', 'error');
      return;
    }

    setPendingAction({
      title: 'Удаление города',
      text: `Удалить ${getCityLabel(city)}?`,
      confirmLabel: 'Удалить',
      onConfirm: async () => {
        try {
          if (!adminToken) throw new Error('Сессия администратора истекла. Войдите заново.');
          await adminApi.deleteCity(adminToken, city.id);
          await refreshAirportDatabase();
          showNotice('Город удалён');
        } catch (error) {
          showNotice(translateApiError(error), 'error');
        }
      },
    });
  };

  const handleCreateFlight = async () => {
    const flightNumber = flightForm.flightNumber.trim();
    const airline = flightForm.airline.trim();
    const basePrice = Math.round(Number(flightForm.basePrice));
    const counterpart = cities.find((city) =>
      flightForm.flightType === 'departure'
        ? city.code === flightForm.destinationCode
        : city.code === flightForm.originCode,
    );
    const origin = flightForm.flightType === 'departure' ? BASE_AIRPORT : counterpart;
    const destination = flightForm.flightType === 'departure' ? counterpart : BASE_AIRPORT;
    const planeId = Number(flightForm.planeId);
    const routeField = flightForm.flightType === 'departure' ? 'destinationCode' : 'originCode';
    const requiredFieldErrors: FieldErrors<FlightFormField> = {};

    setFlightFieldErrors({});

    if (!flightNumber) requiredFieldErrors.flightNumber = true;
    if (!airline) requiredFieldErrors.airline = true;
    if (!counterpart) requiredFieldErrors[routeField] = true;
    if (!planeId) requiredFieldErrors.planeId = true;
    if (!flightForm.departureDate) requiredFieldErrors.departureDate = true;
    if (!flightForm.departureTime) requiredFieldErrors.departureTime = true;
    if (!flightForm.arrivalDate) requiredFieldErrors.arrivalDate = true;
    if (!flightForm.arrivalTime) requiredFieldErrors.arrivalTime = true;
    if (!Number.isFinite(basePrice) || basePrice <= 0) requiredFieldErrors.basePrice = true;

    if (
      !flightNumber ||
      !airline ||
      !counterpart ||
      !planeId ||
      !flightForm.departureDate ||
      !flightForm.departureTime ||
      !flightForm.arrivalDate ||
      !flightForm.arrivalTime ||
      !Number.isFinite(basePrice) ||
      basePrice <= 0
    ) {
      setFlightFieldErrors(requiredFieldErrors);
      showNotice('Заполните все поля рейса', 'error');
      return;
    }

    if (flights.some((flight) => normalizeLookupValue(flight.flightNumber) === normalizeLookupValue(flightNumber))) {
      setFlightFieldErrors({ flightNumber: true });
      showAlert(
        'Дубликат рейса',
        `Рейс с номером «${flightNumber}» уже есть в расписании. Введите другой номер рейса.`,
      );
      return;
    }

    if (!origin || !destination || origin.code === destination.code) {
      setFlightFieldErrors({ originCode: true, destinationCode: true });
      showNotice('Выберите город вне Самары для маршрута', 'error');
      return;
    }

    const departureTimestamp = createDateTime(flightForm.departureDate, flightForm.departureTime);
    const arrivalTimestamp = createDateTime(flightForm.arrivalDate, flightForm.arrivalTime);
    const currentMinuteTimestamp = getCurrentMinuteTimestamp();

    if (flightForm.departureDate < todayIso) {
      setFlightFieldErrors({ departureDate: true });
      showNotice('Дата вылета не может быть раньше сегодняшнего дня', 'error');
      return;
    }

    if (departureTimestamp < currentMinuteTimestamp) {
      setFlightFieldErrors({ departureDate: true, departureTime: true });
      showNotice('Время вылета не может быть раньше текущего времени', 'error');
      return;
    }

    if (arrivalTimestamp <= departureTimestamp) {
      setFlightFieldErrors({ arrivalDate: true, arrivalTime: true });
      showNotice('Время прилёта должно быть позже времени вылета', 'error');
      return;
    }

    if (arrivalTimestamp < currentMinuteTimestamp) {
      setFlightFieldErrors({ arrivalDate: true, arrivalTime: true });
      showNotice('Дата и время прилёта не могут быть раньше текущих', 'error');
      return;
    }

    try {
      if (!adminToken) {
        showNotice('Сессия администратора истекла. Войдите заново.', 'error');
        setIsAuthenticated(false);
        return;
      }
      await adminApi.createFlight(adminToken, {
        planeId,
        flightNumber,
        airline,
        originCity: origin.name,
        originCode: origin.code,
        destinationCity: destination.name,
        destinationCode: destination.code,
        departureDate: flightForm.departureDate,
        departureTime: flightForm.departureTime,
        arrivalDate: flightForm.arrivalDate,
        arrivalTime: flightForm.arrivalTime,
        basePrice,
        status: flightForm.status === 'none' ? null : flightForm.status,
        isDeparture: flightForm.flightType === 'departure',
      });
      await refreshAirportDatabase();
      resetFlightForm();
      showNotice('Рейс создан');
    } catch (error) {
      showNotice(translateApiError(error), 'error');
    }
  };

  const handleFlightStatusChange = async (flightId: number, value: StatusFormValue) => {
    try {
      if (!adminToken) {
        showNotice('Сессия администратора истекла. Войдите заново.', 'error');
        setIsAuthenticated(false);
        return;
      }
      await adminApi.updateFlightStatus(adminToken, flightId, value === 'none' ? null : value);
      await refreshAirportDatabase();
      showNotice('Статус рейса обновлён');
    } catch (error) {
      showNotice(translateApiError(error), 'error');
      await refreshAirportDatabase().catch(() => undefined);
    }
  };

  const requestDeleteFlight = (flight: Flight) => {
    setPendingAction({
      title: 'Удаление рейса',
      text: `Удалить рейс ${flight.flightNumber} и связанные с ним билеты?`,
      confirmLabel: 'Удалить',
      onConfirm: async () => {
        try {
          if (!adminToken) throw new Error('Сессия администратора истекла. Войдите заново.');
          await adminApi.deleteFlight(adminToken, flight.id);
          await refreshAirportDatabase();
          showNotice('Рейс удалён');
        } catch (error) {
          showNotice(translateApiError(error), 'error');
        }
      },
    });
  };

  const requestCancelTicket = (ticket: Ticket) => {
    const flight = flights.find((item) => item.id === ticket.flightId);

    if (ticket.isUsed) {
      showNotice('Нельзя отменить билет: он уже использован.', 'error');
      return;
    }

    if (!flight || flight.status !== null) {
      showNotice('Нельзя отменить билет: регистрация на рейс уже началась или рейс недоступен для отмены.', 'error');
      return;
    }

    setPendingAction({
      title: 'Отмена билета',
      text: `Отменить билет ${ticket.flightNumber}${ticket.seatNumber ? `, место ${ticket.seatNumber}` : ''}?`,
      confirmLabel: 'Отменить',
      onConfirm: async () => {
        try {
          await ticketApi.cancel(ticket.id);
          await refreshAirportDatabase();
          showNotice('Билет отменён');
        } catch (error) {
          showNotice(translateApiError(error), 'error');
        }
      },
    });
  };

  const getSeatColor = (type: CabinCellType): string => {
  switch (type) {
    case 'economy': return '#dbeafe';
    case 'business': return '#606ace';
    case 'first': return '#26354f';
    default: return '#e5e7eb';
  }
};

  if (!isAuthenticated) {
    return (
      <section className="admin-login-page">
        <div className="admin-login-card">
          <p className="admin-kicker">Администрирование</p>
          <h1>Вход в панель</h1>
          {loginError && <Notice variant="error">{loginError}</Notice>}
          <form className="admin-login-form" onSubmit={handleLogin}>
            <label>
              Логин
              <input
                type="text"
                value={login.username}
                aria-invalid={loginFieldErrors.username}
                onChange={(event) => setLogin({ ...login, username: event.target.value })}
                onFocus={() => {
                  clearFieldError(setLoginFieldErrors, 'username');
                  setLoginError('');
                }}
                autoComplete="username"
                placeholder="admin@paperplane.ru"
                disabled={isLoginLoading}
              />
            </label>
            <label>
              Пароль
              <input
                type="password"
                value={login.password}
                aria-invalid={loginFieldErrors.password}
                onChange={(event) => setLogin({ ...login, password: event.target.value })}
                onFocus={() => {
                  clearFieldError(setLoginFieldErrors, 'password');
                  setLoginError('');
                }}
                autoComplete="current-password"
                placeholder="admin"
                disabled={isLoginLoading}
              />
            </label>
            <Button type="submit" className="admin-primary-btn" disabled={isLoginLoading}>
              {isLoginLoading ? 'Вход...' : 'Войти'}
            </Button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <div className="container admin-page-container">
        <div className="admin-page-head">
          <div>
            <p className="admin-kicker">PAPER PLANE</p>
            <h1>Панель администратора</h1>
          </div>
          <Button variant="secondary" className="admin-secondary-btn" onClick={handleLogout}>
            Выйти из админки
          </Button>
        </div>

        {notice && (
          <Notice
            variant={notice.variant}
            className="admin-notice"
            onClose={() => setNotice(null)}
          >
            {notice.message}
          </Notice>
        )}

        <div className="admin-layout">
          <aside className="admin-sidebar" aria-label="Разделы админки">
            <button
              type="button"
              className={activeTab === 'planes' ? 'active' : ''}
              onClick={() => setActiveTab('planes')}
            >
              Самолёты
            </button>
            <button
              type="button"
              className={activeTab === 'flights' ? 'active' : ''}
              onClick={() => setActiveTab('flights')}
            >
              Рейсы
            </button>
            <button
              type="button"
              className={activeTab === 'tickets' ? 'active' : ''}
              onClick={() => setActiveTab('tickets')}
            >
              Билеты
            </button>
            <button
              type="button"
              className={activeTab === 'admins' ? 'active' : ''}
              onClick={() => setActiveTab('admins')}
            >
              Админы
            </button>
          </aside>

          <div className="admin-panel">
            {activeTab === 'planes' && (
              <div className="admin-section admin-section-plane">
                <div className="admin-section-head">
                  <div>
                    <h2>Самолёты и салон</h2>
                    <p>Схема мест из этого раздела используется в бронировании.</p>
                  </div>
                  <Button className="admin-primary-btn" onClick={openCreatePlaneModal}>
                    Создать новый самолёт
                  </Button>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Название</th>
                        <th>Модель</th>
                        <th>Тип</th>
                        <th>Салон</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {normalizedPlanes.map((plane) => (
                        <tr key={plane.id}>
                          <td>{plane.name}</td>
                          <td>{plane.model}</td>
                          <td>{plane.typeLabel}</td>
                          <td>
                            {plane.cabinRows} × {plane.cabinCols}
                          </td>
                          <td className="admin-table-actions">
                            <button type="button" onClick={() => openEditPlaneModal(plane)}>
                              Редактировать
                            </button>
                            <button type="button" className="danger" onClick={() => requestDeletePlane(plane)}>
                              Удалить
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'flights' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2>Рейсы и расписание</h2>
                    <p>Созданные рейсы сразу доступны в поиске и расписании.</p>
                  </div>
                </div>

                <div className="admin-cities">
                  <div className="admin-chip-list">
                    {cities.map((city) => (
                      <button type="button" key={city.id} onClick={() => requestDeleteCity(city)}>
                        {getCityLabel(city)}
                      </button>
                    ))}
                  </div>
                  <div className="admin-form-row compact">
                    <label>
                      Город
                      <input
                        type="text"
                        value={newCity.name}
                        aria-invalid={cityFieldErrors.name}
                        onFocus={() => clearFieldError(setCityFieldErrors, 'name')}
                        onChange={(event) => setNewCity({ ...newCity, name: event.target.value })}
                        placeholder="Москва"
                      />
                    </label>
                    <label>
                      Код
                      <input
                        type="text"
                        maxLength={4}
                        value={newCity.code}
                        aria-invalid={cityFieldErrors.code}
                        onFocus={() => clearFieldError(setCityFieldErrors, 'code')}
                        onChange={(event) =>
                          setNewCity({
                            ...newCity,
                            code: event.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase(),
                          })
                        }
                        placeholder="SVO"
                      />
                    </label>
                    <Button variant="secondary" className="admin-secondary-btn" onClick={handleAddCity}>
                      Добавить город
                    </Button>
                  </div>
                </div>

                <div className="admin-flight-form">
                  <div className="admin-form-row">
                    <label>
                      Номер рейса
                      <input
                        type="text"
                        value={flightForm.flightNumber}
                        aria-invalid={flightFieldErrors.flightNumber}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'flightNumber')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, flightNumber: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Авиакомпания
                      <input
                        type="text"
                        value={flightForm.airline}
                        aria-invalid={flightFieldErrors.airline}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'airline')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, airline: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Тип табло
                      <select
                        value={flightForm.flightType}
                        onChange={(event) => handleFlightTypeChange(event.target.value as FlightType)}
                      >
                        <option value="departure">Вылет</option>
                        <option value="arrival">Прилёт</option>
                      </select>
                    </label>
                    <label>
                      Самолёт
                      <select
                        value={flightForm.planeId}
                        aria-invalid={flightFieldErrors.planeId}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'planeId')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, planeId: event.target.value })
                        }
                      >
                        {normalizedPlanes.map((plane) => (
                          <option value={plane.id} key={plane.id}>
                            {plane.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Базовая цена эконом
                      <input
                        type="number"
                        min={1}
                        step={100}
                        value={flightForm.basePrice}
                        aria-invalid={flightFieldErrors.basePrice}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'basePrice')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, basePrice: event.target.value })
                        }
                      />
                    </label>
                  </div>

                  <div className="admin-form-row">
                    <div className="admin-fixed-field">
                      <span>
                        {flightForm.flightType === 'departure' ? 'Откуда' : 'Куда'}
                      </span>
                      <strong>{getAirportLabel(BASE_AIRPORT)}</strong>
                    </div>
                    {flightForm.flightType === 'departure' ? (
                      <label>
                        Куда
                        <select
                          value={flightForm.destinationCode}
                          aria-invalid={flightFieldErrors.destinationCode}
                          onFocus={() => clearFieldError(setFlightFieldErrors, 'destinationCode')}
                          onChange={(event) =>
                            setFlightForm({ ...flightForm, destinationCode: event.target.value })
                          }
                        >
                          {routeCities.map((city) => (
                            <option value={city.code} key={city.id}>
                              {getCityLabel(city)}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <label>
                        Откуда
                        <select
                          value={flightForm.originCode}
                          aria-invalid={flightFieldErrors.originCode}
                          onFocus={() => clearFieldError(setFlightFieldErrors, 'originCode')}
                          onChange={(event) =>
                            setFlightForm({ ...flightForm, originCode: event.target.value })
                          }
                        >
                          {routeCities.map((city) => (
                            <option value={city.code} key={city.id}>
                              {getCityLabel(city)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label>
                      Статус
                      <select
                        value={flightForm.status}
                        onChange={(event) =>
                          setFlightForm({
                            ...flightForm,
                            status: event.target.value as StatusFormValue,
                          })
                        }
                      >
                        {statusFormOptions.map((status) => (
                          <option value={status.value} key={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="admin-form-row">
                    <label>
                      Дата вылета
                      <input
                        type="date"
                        min={todayIso}
                        value={flightForm.departureDate}
                        aria-invalid={flightFieldErrors.departureDate}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'departureDate')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, departureDate: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Время вылета
                      <input
                        type="time"
                        value={flightForm.departureTime}
                        aria-invalid={flightFieldErrors.departureTime}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'departureTime')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, departureTime: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Дата прилёта
                      <input
                        type="date"
                        min={minArrivalDate}
                        value={flightForm.arrivalDate}
                        aria-invalid={flightFieldErrors.arrivalDate}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'arrivalDate')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, arrivalDate: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Время прилёта
                      <input
                        type="time"
                        value={flightForm.arrivalTime}
                        aria-invalid={flightFieldErrors.arrivalTime}
                        onFocus={() => clearFieldError(setFlightFieldErrors, 'arrivalTime')}
                        onChange={(event) =>
                          setFlightForm({ ...flightForm, arrivalTime: event.target.value })
                        }
                      />
                    </label>
                    <Button className="admin-primary-btn" onClick={handleCreateFlight}>
                      Создать рейс
                    </Button>
                  </div>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Рейс</th>
                        <th>Маршрут</th>
                        <th>Дата</th>
                        <th>Самолёт</th>
                        <th>Цена</th>
                        <th>Статус</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {flights.map((flight) => {
                        const plane = normalizedPlanes.find((item) => item.id === flight.planeId);

                        return (
                          <tr key={flight.id}>
                            <td>
                              <b>{flight.flightNumber}</b>
                              <small>{flight.airline}</small>
                            </td>
                            <td>{flight.originCity} → {flight.destinationCity}</td>
                            <td>
                              {formatDateShort(flight.departureDate)}
                              <small>{flight.departureTime} - {flight.arrivalTime}</small>
                            </td>
                            <td>{plane?.name ?? '—'}</td>
                            <td>
                              {formatPrice(flight.basePrice)}
                              <small>
                                Бизнес {formatPrice(getCabinClassPrice(flight.basePrice, 'business'))}
                              </small>
                              <small>
                                Первый {formatPrice(getCabinClassPrice(flight.basePrice, 'first'))}
                              </small>
                            </td>
                            <td>
                              <select
                                className={`admin-status-select ${getStatusClass(flight.status)}`}
                                value={flight.status ?? 'none'}
                                aria-label={`Статус рейса ${flight.flightNumber}`}
                                onChange={(event) =>
                                  handleFlightStatusChange(
                                    flight.id,
                                    event.target.value as StatusFormValue,
                                  )
                                }
                              >
                                {statusFormOptions.map((status) => (
                                  <option value={status.value} key={status.value}>
                                    {status.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="admin-table-actions">
                              <button
                                type="button"
                                className="danger"
                                onClick={() => requestDeleteFlight(flight)}
                              >
                                Удалить
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'tickets' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2>Оформленные билеты</h2>
                    <p>Билеты создаются на сайте после выбора пассажира и места.</p>
                  </div>
                </div>

                {tickets.length > 0 ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Рейс</th>
                          <th>Пассажир</th>
                          <th>Маршрут</th>
                          <th>Место</th>
                          <th>Цена</th>
                          <th>Создан</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {tickets.map((ticket) => (
                          <tr key={ticket.id}>
                            <td>
                              <b>{ticket.flightNumber}</b>
                              <small>{ticket.airline}</small>
                            </td>
                            <td>{ticket.passengerName}</td>
                            <td>{ticket.origin} → {ticket.destination}</td>
                            <td>{ticket.seatNumber ?? '—'}</td>
                            <td>{ticket.price ? formatPrice(ticket.price) : '—'}</td>
                            <td>{new Date(ticket.createdAt).toLocaleString('ru-RU')}</td>
                            <td className="admin-table-actions">
                              <button
                                type="button"
                                className="danger"
                                onClick={() => requestCancelTicket(ticket)}
                              >
                                Отменить
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-empty-state">Оформленных билетов пока нет.</p>
                )}
              </div>
            )}

            {activeTab === 'admins' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2>Администраторы</h2>
                    <p>Создавайте новые админские ЛК и удаляйте тестовые аккаунты.</p>
                  </div>
                </div>

                <div className="admin-account-form">
                  <div className="admin-form-row compact">
                    <label>
                      Email
                      <input
                        type="email"
                        value={adminForm.email}
                        aria-invalid={adminFieldErrors.email}
                        onFocus={() => clearFieldError(setAdminFieldErrors, 'email')}
                        onChange={(event) =>
                          setAdminForm({ ...adminForm, email: event.target.value })
                        }
                        placeholder="new-admin@paperplane.ru"
                        disabled={isAdminSaving}
                      />
                    </label>
                    <label>
                      Пароль
                      <input
                        type="password"
                        value={adminForm.password}
                        aria-invalid={adminFieldErrors.password}
                        onFocus={() => clearFieldError(setAdminFieldErrors, 'password')}
                        onChange={(event) =>
                          setAdminForm({ ...adminForm, password: event.target.value })
                        }
                        placeholder="admin"
                        disabled={isAdminSaving}
                      />
                    </label>
                    <Button
                      className="admin-primary-btn"
                      onClick={handleCreateAdmin}
                      disabled={isAdminSaving}
                    >
                      {isAdminSaving ? 'Добавляем...' : 'Добавить админа'}
                    </Button>
                  </div>
                </div>

                {admins.length > 0 ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Email</th>
                          <th>Роль</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {admins.map((admin) => (
                          <tr key={admin.id}>
                            <td>{admin.id}</td>
                            <td>
                              {admin.email}
                              {admin.id === currentAdminId && <small>Текущая сессия</small>}
                            </td>
                            <td>{admin.role}</td>
                            <td className="admin-table-actions">
                              <button
                                type="button"
                                className="danger"
                                onClick={() => requestDeleteAdmin(admin)}
                                disabled={admin.id === currentAdminId || admins.length <= 1}
                              >
                                Удалить
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-empty-state">Администраторов пока нет.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {isPlaneModalOpen && (
        <div className="admin-modal-overlay" onClick={closePlaneModal}>
          <div
            className="admin-modal admin-plane-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-modal-head">
              <div>
                <p className="admin-kicker">Самолёт</p>
                <h2>{editingPlaneId ? 'Редактирование самолёта' : 'Новый самолёт'}</h2>
              </div>
              <button type="button" aria-label="Закрыть" onClick={closePlaneModal}>
                ×
              </button>
            </div>

            <div className="admin-form-row">
              <label>
                Название
                <input
                  type="text"
                  value={planeForm.name}
                  aria-invalid={planeFieldErrors.name}
                  onFocus={() => clearFieldError(setPlaneFieldErrors, 'name')}
                  onChange={(event) => setPlaneForm({ ...planeForm, name: event.target.value })}
                  placeholder="Airbus A320"
                />
              </label>
              <label>
                Модель / номер
                <input
                  type="text"
                  value={planeForm.model}
                  aria-invalid={planeFieldErrors.model}
                  onFocus={() => clearFieldError(setPlaneFieldErrors, 'model')}
                  onChange={(event) => setPlaneForm({ ...planeForm, model: event.target.value })}
                  placeholder="A320-200"
                />
              </label>
            </div>

            <div className="admin-cabin-editor">
              <div className="admin-section-head">
                <div>
                  <h2>Конструктор салона</h2>
                  <p>{draftPlane.name} · {draftPlane.model}</p>
                </div>
              </div>

              <div className="admin-tool-row">
                {cabinTools.map((tool) => (
                  <button
                    type="button"
                    key={tool.type}
                    className={activeTool === tool.type ? 'active' : ''}
                    onClick={() => setActiveTool(tool.type)}
                  >
                    {tool.label}
                  </button>
                ))}
              </div>

              <div className="admin-form-row compact">
                <label>
                  Ряды
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={draftCabinRows}
                    onChange={(event) => setDraftCabinRows(event.target.value)}
                  />
                </label>
                <label>
                  Колонки
                  <input
                    type="number"
                    min={2}
                    max={8}
                    value={draftCabinCols}
                    onChange={(event) => setDraftCabinCols(event.target.value)}
                  />
                </label>
                <Button variant="secondary" className="admin-secondary-btn" onClick={applyDraftCabinSize}>
                  Применить размер
                </Button>
                <Button variant="secondary" className="admin-secondary-btn" onClick={resetDraftCabin}>
                  Сбросить стандарт
                </Button>
              </div>

              <SeatMap
                plane={draftPlane}
                activeTool={activeTool}
                editable
                onCellChange={updateDraftCabinCell}
              />

              {/* Легенда */}
              <div className="admin-legend">
                {cabinTools.map((tool) => (
                  <div key={tool.type} className="admin-legend-item">
                    <span
                      className="admin-legend-swatch"
                      style={{
                        backgroundColor: getSeatColor(tool.type),
                        borderStyle: tool.type === 'empty' ? 'dashed' : 'solid',
                      }}
                    />
                    <span>{tool.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-actions">
              <Button variant="secondary" className="admin-secondary-btn" onClick={closePlaneModal}>
                Отмена
              </Button>
              <Button className="admin-primary-btn" onClick={handleSavePlane}>
                Сохранить
              </Button>
            </div>
          </div>
        </div>
      )}

      {pendingAction && (
        <div className="admin-modal-overlay" onClick={() => setPendingAction(null)}>
          <div className="admin-modal" onClick={(event) => event.stopPropagation()}>
            <h2>{pendingAction.title}</h2>
            <p>{pendingAction.text}</p>
            <div className="admin-actions">
              <Button
                variant="secondary"
                className="admin-secondary-btn"
                onClick={() => setPendingAction(null)}
              >
                Отмена
              </Button>
              <Button
                variant="danger"
                className="admin-danger-btn"
                onClick={async () => {
                  await pendingAction.onConfirm();
                  setPendingAction(null);
                }}
              >
                {pendingAction.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}

      {alertDialog && (
        <div className="admin-modal-overlay" onClick={() => setAlertDialog(null)}>
          <div
            className="admin-modal admin-alert-modal"
            onClick={(event) => event.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-alert-title"
          >
            <h2 id="admin-alert-title">{alertDialog.title}</h2>
            <p>{alertDialog.text}</p>
            <div className="admin-actions">
              <Button className="admin-primary-btn" onClick={() => setAlertDialog(null)}>
                {alertDialog.actionLabel ?? 'Понятно'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminPage;