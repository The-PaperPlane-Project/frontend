import React, { useEffect, useMemo, useState } from 'react';
import { databaseApi, translateApiError } from '../../data/api';
import { defaultUsers, storageKeys } from '../../data/database';
import type { UserAccount } from '../../types/account';
import './DataPage.css';

type AccountWithPassword = UserAccount & {
  password?: string;
  plainPassword?: string;
};

interface DataPagePayload {
  users?: AccountWithPassword[];
}

const readLocalJson = <T,>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;

  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

const defaultVisiblePasswords: Record<string, string> = {
  'admin@paperplane.ru': 'admin',
  'user1@paperplane.ru': 'qwerty112',
  'user2@paperplane.ru': 'qwerty112',
};

const defaultAccessRows: AccountWithPassword[] = [
  {
    id: 1,
    email: 'admin@paperplane.ru',
    password: 'admin',
    role: 'admin',
  },
  {
    id: 2,
    email: 'user1@paperplane.ru',
    password: 'qwerty112',
    role: 'user',
  },
  {
    id: 3,
    email: 'user2@paperplane.ru',
    password: 'qwerty112',
    role: 'user',
  },
];

const DataPage: React.FC = () => {
  const [payload, setPayload] = useState<DataPagePayload>(() => ({
    users: readLocalJson(storageKeys.users, defaultUsers),
  }));
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const databasePayload = await databaseApi.get();
        if (!isMounted) return;
        setPayload({
          users: Array.isArray(databasePayload.users)
            ? (databasePayload.users as AccountWithPassword[])
            : [],
        });
        setError('');
      } catch (loadError) {
        if (isMounted) setError(translateApiError(loadError));
      }
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const clients = useMemo(
    () => (payload.users ?? []).filter((user) => user.role !== 'admin'),
    [payload.users],
  );
  const admins = useMemo(
    () => (payload.users ?? []).filter((user) => user.role === 'admin'),
    [payload.users],
  );
  const getPasswordDisplay = (account: AccountWithPassword) => {
    return (
      account.password ||
      account.plainPassword ||
      defaultVisiblePasswords[account.email.toLowerCase()] ||
      'Не хранится в открытом виде'
    );
  };

  return (
    <main className="data-page">
      <div className="container data-page-container">
        <div className="data-page-head">
          <div>
            <p className="data-page-kicker">PAPER PLANE DATA</p>
            <h1>Аккаунты клиентов и администраторы</h1>
          </div>
          <div className="data-page-counters" aria-label="Сводка">
            <span>{clients.length} клиентов</span>
            <span>{admins.length} админов</span>
          </div>
        </div>

        {error && (
          <div className="data-page-alert">
            Серверные данные не загрузились, показан локальный кэш. {error}
          </div>
        )}

        <section className="data-page-section">
          <div className="data-page-section-head">
            <h2>Доступы по умолчанию</h2>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Логин</th>
                  <th>Пароль</th>
                  <th>Роль</th>
                </tr>
              </thead>
              <tbody>
                {defaultAccessRows.map((account) => (
                  <tr key={account.email}>
                    <td>{account.email}</td>
                    <td className="data-password-cell">{getPasswordDisplay(account)}</td>
                    <td>{account.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="data-page-section">
          <div className="data-page-section-head">
            <h2>Клиенты</h2>
          </div>

          {clients.length > 0 ? (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Логин</th>
                    <th>Пароль</th>
                    <th>Роль</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.id}>
                      <td>{client.id}</td>
                      <td>{client.email}</td>
                      <td className="data-password-cell">{getPasswordDisplay(client)}</td>
                      <td>{client.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="data-empty">Клиентских аккаунтов пока нет.</p>
          )}
        </section>

        <section className="data-page-section">
          <div className="data-page-section-head">
            <h2>Администраторы</h2>
          </div>

          {admins.length > 0 ? (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Логин</th>
                    <th>Пароль</th>
                    <th>Роль</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin.id}>
                      <td>{admin.id}</td>
                      <td>{admin.email}</td>
                      <td className="data-password-cell">{getPasswordDisplay(admin)}</td>
                      <td>{admin.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="data-empty">Администраторов пока нет.</p>
          )}
        </section>
      </div>
    </main>
  );
};

export default DataPage;
