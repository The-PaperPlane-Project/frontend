export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

interface ApiErrorDetailItem {
  msg?: string;
  loc?: Array<string | number>;
}

interface ApiErrorPayload {
  detail?: string | ApiErrorDetailItem[];
  message?: string;
}

export class ApiError extends Error {
  status: number;
  payload: ApiErrorPayload | null;

  constructor(status: number, message: string, payload: ApiErrorPayload | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

const getErrorMessage = (payload: ApiErrorPayload | null, fallback: string): string => {
  if (!payload) return fallback;

  if (typeof payload.detail === 'string') return payload.detail;
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((item) => item.msg)
      .filter(Boolean)
      .join('; ');
  }
  if (payload.message) return payload.message;

  return fallback;
};

export const apiRequest = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? ((await response.json()) as ApiErrorPayload | T)
    : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      getErrorMessage(payload as ApiErrorPayload | null, `Ошибка сервера: ${response.status}`),
      payload as ApiErrorPayload | null,
    );
  }

  return payload as T;
};

const authHeader = (token: string): Record<string, string> => ({
  Authorization: `Bearer ${token}`,
});

export interface UserResponse {
  id: number;
  email: string;
  role: 'user' | 'admin' | string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export const authApi = {
  register(email: string, password: string) {
    return apiRequest<UserResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string) {
    return apiRequest<TokenResponse>('/auth/login-json', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  loginForm(username: string, password: string) {
    const body = new URLSearchParams();
    body.set('username', username);
    body.set('password', password);

    return apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
  },

  me(token: string) {
    return apiRequest<UserResponse>('/auth/me', {
      headers: authHeader(token),
    });
  },
};

export interface AirplanePayload {
  name: string;
  model: string;
  typeLabel?: string;
  cabinRows?: number;
  cabinCols?: number;
  cabinMatrix?: Array<Array<Record<string, unknown>>>;
  registrationNumber?: string | null;
}

export interface AirplaneResponse extends AirplanePayload {
  id: number;
  typeLabel: string;
  cabinRows: number;
  cabinCols: number;
  cabinMatrix: Array<Array<Record<string, unknown>>>;
}

export interface CityPayload {
  name: string;
  code: string;
}

export interface CityResponse extends CityPayload {
  id: number;
}

export interface FlightPayload {
  planeId: number;
  flightNumber: string;
  airline: string;
  originCity: string;
  originCode: string;
  destinationCity: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  status?: string | null;
  isDeparture: boolean;
  basePrice: number;
}

export interface FlightResponse extends FlightPayload {
  id: number;
}

export interface FlightSeatResponse {
  id: number;
  airplaneId: number;
  seatNumber: string;
  cabinClassId?: number | null;
  cabinClassType?: string | null;
  isBooked: boolean;
}

export interface CabinClassPayload {
  classType: 'first' | 'business' | 'economy';
  rows: number;
  seatsPerRow: number;
  order: number;
}

export interface CabinTemplatePayload {
  name: string;
  numberOfAisles?: number;
  classes: CabinClassPayload[];
}

export interface SeatPayload {
  airplaneId: number;
  seatNumber: string;
  cabinClassId?: number | null;
  cabinClassType?: string | null;
}

export interface PassengerPayload {
  id?: string;
  userId?: number | null;
  surname: string;
  name: string;
  patronymic: string;
  type: 'adult' | 'child';
  docType: 'birth' | 'passport';
  docNumber: string;
}

export interface TicketPayload {
  id?: string;
  userId?: number | null;
  passengerId: string;
  flightId: number;
  seatId?: number | null;
  seatNumber: string;
  cabinClass?: string;
  price?: number;
  createdAt?: string;
  isUsed?: boolean;
}

export interface UserDetailsPayload {
  userId: number;
  firstName: string;
  lastName: string;
  passportType?: string | null;
  passportSerial?: string | null;
  passportNumber?: string | null;
}

export type AirportDatabasePayload = Record<string, unknown>;

export const databaseApi = {
  get() {
    return apiRequest<AirportDatabasePayload>('/api/database');
  },

  replace(payload: AirportDatabasePayload) {
    return apiRequest<AirportDatabasePayload>('/api/database', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  syncToSql() {
    return apiRequest<{ status: string }>('/api/database/sync-to-sql', {
      method: 'POST',
    });
  },
};

export const airplaneApi = {
  list() {
    return apiRequest<AirplaneResponse[]>('/airplanes/');
  },

  get(id: number) {
    return apiRequest<AirplaneResponse>(`/airplanes/${id}`);
  },
};

export const cityApi = {
  list() {
    return apiRequest<CityResponse[]>('/cities/');
  },
};

export const flightApi = {
  list() {
    return apiRequest<FlightResponse[]>('/flights/');
  },

  get(id: number) {
    return apiRequest<FlightResponse>(`/flights/${id}`);
  },

  seats(flightId: number) {
    return apiRequest<FlightSeatResponse[]>(`/flights/${flightId}/seats`);
  },
};

export const seatApi = {
  available(airplaneId: number) {
    return apiRequest<FlightSeatResponse[]>(`/seats/available/${airplaneId}`);
  },
};

export const userApi = {
  create(email: string, password: string) {
    return apiRequest<UserResponse>('/users/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
};

export const userDetailsApi = {
  createOrUpdate(payload: UserDetailsPayload) {
    return apiRequest<UserDetailsPayload & { id: number }>('/user-details/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  get(userId: number) {
    return apiRequest<UserDetailsPayload & { id: number }>(`/user-details/${userId}`);
  },
};

export const passengerApi = {
  listByUser(userId: number) {
    return apiRequest<Array<PassengerPayload & { id: string }>>(`/passengers/user/${userId}`);
  },

  get(id: string) {
    return apiRequest<PassengerPayload & { id: string }>(`/passengers/${id}`);
  },

  create(payload: PassengerPayload) {
    return apiRequest<PassengerPayload & { id: string }>('/passengers/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: PassengerPayload) {
    return apiRequest<PassengerPayload & { id: string }>(`/passengers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...payload, id }),
    });
  },

  delete(id: string) {
    return apiRequest<{ status: string }>(`/passengers/${id}`, {
      method: 'DELETE',
    });
  },
};

export const ticketApi = {
  book(payload: TicketPayload) {
    return apiRequest<Record<string, unknown>>('/tickets/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listByUser(userId: number) {
    return apiRequest<Array<Record<string, unknown>>>(`/tickets/user/${userId}`);
  },

  cancel(id: string) {
    return apiRequest<{ status: string }>(`/tickets/${id}`, {
      method: 'DELETE',
    });
  },

  sendEmail(id: string, token: string) {
    return apiRequest<{ status: string }>(`/tickets/${id}/email`, {
      method: 'POST',
      headers: authHeader(token),
    });
  },
};

export const adminApi = {
  listAdmins(token: string) {
    return apiRequest<UserResponse[]>('/admin/users/admins', {
      headers: authHeader(token),
    });
  },

  createAdmin(token: string, email: string, password: string) {
    return apiRequest<UserResponse>('/admin/users/admins', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify({ email, password }),
    });
  },

  deleteAdmin(token: string, adminId: number) {
    return apiRequest<{ status: string }>(`/admin/users/admins/${adminId}`, {
      method: 'DELETE',
      headers: authHeader(token),
    });
  },

  createAirplane(token: string, payload: AirplanePayload) {
    return apiRequest<AirplaneResponse>('/admin/airplanes/', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  updateAirplane(token: string, id: number, payload: AirplanePayload) {
    return apiRequest<AirplaneResponse>(`/admin/airplanes/${id}`, {
      method: 'PUT',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  deleteAirplane(token: string, id: number) {
    return apiRequest<{ status: string }>(`/admin/airplanes/${id}`, {
      method: 'DELETE',
      headers: authHeader(token),
    });
  },

  createCity(token: string, payload: CityPayload) {
    return apiRequest<CityResponse>('/admin/cities/', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  deleteCity(token: string, id: number) {
    return apiRequest<{ status: string }>(`/admin/cities/${id}`, {
      method: 'DELETE',
      headers: authHeader(token),
    });
  },

  createFlight(token: string, payload: FlightPayload) {
    return apiRequest<FlightResponse>('/admin/flights/', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  updateFlightStatus(token: string, flightId: number, status: string | null) {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest<FlightResponse>(`/admin/flights/${flightId}/status${query}`, {
      method: 'PATCH',
      headers: authHeader(token),
    });
  },

  deleteFlight(token: string, flightId: number) {
    return apiRequest<{ status: string }>(`/admin/flights/${flightId}`, {
      method: 'DELETE',
      headers: authHeader(token),
    });
  },

  listTickets(token: string) {
    return apiRequest<Array<Record<string, unknown>>>('/admin/tickets/', {
      headers: authHeader(token),
    });
  },

  createSeat(token: string, payload: SeatPayload) {
    return apiRequest<FlightSeatResponse>('/admin/seats/', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  createCabinTemplate(token: string, payload: CabinTemplatePayload) {
    return apiRequest<Record<string, unknown>>('/admin/cabin-templates/', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  generateSeats(token: string, templateId: number, airplaneId: number) {
    return apiRequest<FlightSeatResponse[]>(`/admin/cabin-templates/${templateId}/generate-seats/${airplaneId}`, {
      method: 'POST',
      headers: authHeader(token),
    });
  },

  visualizeCabinTemplate(templateId: number, airplaneId?: number) {
    const query = airplaneId ? `?airplane_id=${airplaneId}` : '';
    return apiRequest<Record<string, unknown>>(`/admin/cabin-templates/${templateId}/visualize${query}`);
  },
};

export const translateApiError = (error: unknown): string => {
  if (!(error instanceof ApiError)) {
    if (error instanceof Error && error.message === 'Failed to fetch') {
      return `Не удалось подключиться к серверу API (${API_BASE_URL}). Проверьте, что backend запущен.`;
    }
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос к серверу.';
  }

  const detail = error.message;

  const dictionary: Record<string, string> = {
    'Email already registered': 'Пользователь с таким email уже зарегистрирован',
    'Invalid credentials': 'Неверный email или пароль',
    'Seat already booked for this flight': 'Это место уже занято. Обновите страницу и выберите другое место.',
    'Passenger already has a ticket for this flight': 'На этого пассажира уже оформлен билет на выбранный рейс.',
    'Passenger with the same personal data already exists': 'Пассажир с такими документами уже добавлен.',
    'Passenger has booked tickets': 'Нельзя удалить пассажира, на которого оформлен билет.',
    'Passenger limit reached': 'Вы достигли лимита пассажиров',
    'Active ticket limit reached': 'Вы достигли лимита активных бронирований (15). Отмените один из билетов, чтобы продолжить',
    'Airplane is used in flights': 'Нельзя удалить самолёт, который используется в рейсах.',
    'City is used in flights': 'Нельзя удалить город, который используется в рейсах.',
    'Base airport city cannot be deleted': 'Самару нельзя удалить: это базовый аэропорт.',
    'Flight with this number already exists': 'Рейс с таким номером уже есть.',
    'Airplane with this name already exists': 'Самолёт с таким названием уже есть.',
    'Airplane with this model already exists': 'Самолёт с такой моделью уже есть.',
    'Cannot edit airplane cabin after tickets were booked': 'Нельзя менять схему салона после бронирования билетов.',
    'Ticket already used': 'Нельзя отменить билет: он уже использован.',
    'Ticket cancellation unavailable for current flight status': 'Нельзя отменить билет: регистрация на рейс уже началась или рейс недоступен для отмены.',
    'Ticket does not belong to current user': 'Этот билет недоступен для текущего пользователя.',
    'User email is not specified': 'В профиле не указан email для отправки билета.',
    'Could not validate credentials': 'Сессия истекла. Войдите в аккаунт заново.',
    'Admin not found': 'Администратор не найден.',
    'Cannot delete current admin': 'Нельзя удалить текущий аккаунт администратора.',
    'Cannot delete the last admin': 'Нельзя удалить последнего администратора.',
  };

  if (dictionary[detail]) return dictionary[detail];
  if (detail.includes('value is not a valid email') || detail.includes('valid email')) {
    return 'Введите корректный email';
  }
  if (detail.includes('String should have at least 5 characters')) {
    return 'Пароль должен содержать от 5 до 24 символов';
  }
  if (detail.includes('String should have at least 8 characters')) {
    return 'Пароль должен содержать от 8 до 24 символов';
  }
  if (detail.includes('String should have at most 24 characters')) {
    return 'Пароль должен содержать от 8 до 24 символов';
  }

  return detail || 'Не удалось выполнить запрос к серверу.';
};
