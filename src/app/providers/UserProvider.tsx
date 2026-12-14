import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** Публичные данные пользователя (без пароля). */
export interface UserProfile {
  id: string;
  username: string;
  email: string;
  name: string;
  phone: string;
  /** Аватар: data-URL (base64) или пустая строка. */
  avatar: string;
  /** Короткое «о себе». */
  bio: string;
  /** Дата регистрации (ISO). */
  createdAt: string;
  /** Настройка интерфейса. */
  theme: "light" | "dark";
}

interface StoredUser extends UserProfile {
  password: string;
}

interface SessionInfo {
  userId: string;
}

const USERS_KEY = "irose_users";
const SESSION_KEY = "irose_current_user";

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    /* localStorage недоступен */
  }
}

function readSession(): SessionInfo | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionInfo) : null;
  } catch {
    return null;
  }
}

function stripPassword(u: StoredUser): UserProfile {
  const { password: _password, ...profile } = u;
  // Старым аккаунтам, созданным до введения поля, проставляем дату сегодня
  if (!profile.createdAt) profile.createdAt = new Date().toISOString();
  return profile as UserProfile;
}

interface UserContextValue {
  /** Текущий пользователь (null — не авторизован). */
  user: UserProfile | null;
  /** Зарегистрировать нового пользователя. false — логин/email заняты. */
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<boolean>;
  /** Войти по логину и паролю. */
  login: (username: string, password: string) => Promise<boolean>;
  /** Выйти. */
  logout: () => void;
  /** Обновить профиль текущего пользователя. */
  updateProfile: (patch: Partial<Omit<UserProfile, "id">>) => Promise<boolean>;
  /** Сменить пароль текущего пользователя. false — старый пароль неверен. */
  changePassword: (
    oldPassword: string,
    newPassword: string,
  ) => Promise<boolean>;
  /** Удалить аккаунт текущего пользователя и выйти. */
  deleteAccount: () => void;
  // --- Админские операции (доступны внутри админки) ---
  /** Все зарегистрированные пользователи (с паролями — для админа). */
  allUsers: StoredUser[];
  /** Обновить любого пользователя по id. */
  adminUpdateUser: (
    id: string,
    patch: Partial<Omit<StoredUser, "id">>,
  ) => Promise<boolean>;
  /** Удалить пользователя по id. */
  adminDeleteUser: (id: string) => Promise<boolean>;
  /** Сбросить пароль пользователя по id. */
  adminResetPassword: (id: string, newPassword: string) => Promise<boolean>;
  /** Создать пользователя из админки. */
  adminCreateUser: (
    username: string,
    email: string,
    password: string,
  ) => Promise<boolean>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  const [users, setUsers] = useState<StoredUser[]>(readUsers);
  const [session, setSession] = useState<SessionInfo | null>(readSession);

  const persist = (next: StoredUser[]): StoredUser[] => {
    writeUsers(next);
    return next;
  };

  const register = useCallback(
    async (
      username: string,
      email: string,
      password: string,
    ): Promise<boolean> => {
      const current = readUsers();
      const uname = username.trim().toLowerCase();
      const mail = email.trim().toLowerCase();
      if (current.some((u) => u.username.toLowerCase() === uname)) return false;
      if (current.some((u) => u.email.toLowerCase() === mail)) return false;
      const newUser: StoredUser = {
        id: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        username: username.trim(),
        email: email.trim(),
        name: username.trim(),
        phone: "",
        avatar: "",
        bio: "",
        createdAt: new Date().toISOString(),
        theme: "light",
        password,
      };
      const next = persist([...current, newUser]);
      setUsers(next);
      const sess: SessionInfo = { userId: newUser.id };
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      } catch {
        /* noop */
      }
      setSession(sess);
      return true;
    },
    [],
  );

  const login = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      const uname = username.trim().toLowerCase();
      const found = readUsers().find(
        (u) =>
          (u.username.toLowerCase() === uname ||
            u.email.toLowerCase() === uname) &&
          u.password === password,
      );
      if (!found) return false;
      const sess: SessionInfo = { userId: found.id };
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      } catch {
        /* noop */
      }
      setSession(sess);
      return true;
    },
    [],
  );

  const logout = useCallback((): void => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* noop */
    }
    setSession(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Omit<UserProfile, "id">>): Promise<boolean> => {
      if (!session) return false;
      let updated: StoredUser | undefined;
      const next = readUsers().map((u) => {
        if (u.id !== session.userId) return u;
        updated = { ...u, ...patch };
        return updated;
      });
      if (!updated) return false;
      persist(next);
      setUsers(next);
      return true;
    },
    [session],
  );

  const changePassword = useCallback(
    async (oldPassword: string, newPassword: string): Promise<boolean> => {
      if (!session || !newPassword) return false;
      let changed = false;
      const next = readUsers().map((u) => {
        if (u.id !== session.userId) return u;
        if (u.password !== oldPassword) return u;
        changed = true;
        return { ...u, password: newPassword };
      });
      if (!changed) return false;
      persist(next);
      setUsers(next);
      return true;
    },
    [session],
  );

  const deleteAccount = useCallback((): void => {
    if (!session) return;
    persist(readUsers().filter((u) => u.id !== session.userId));
    setUsers((current) => current.filter((u) => u.id !== session.userId));
    logout();
  }, [session, logout]);

  const user = useMemo<UserProfile | null>(() => {
    if (!session) return null;
    const found = users.find((u) => u.id === session.userId);
    return found ? stripPassword(found) : null;
  }, [session, users]);

  const adminUpdateUser = useCallback(
    async (
      id: string,
      patch: Partial<Omit<StoredUser, "id">>,
    ): Promise<boolean> => {
      let updated = false;
      const next = readUsers().map((u) => {
        if (u.id !== id) return u;
        updated = true;
        return { ...u, ...patch };
      });
      if (!updated) return false;
      persist(next);
      setUsers(next);
      return true;
    },
    [],
  );

  const adminDeleteUser = useCallback(
    async (id: string): Promise<boolean> => {
      const next = readUsers().filter((u) => u.id !== id);
      if (next.length === readUsers().length) return false;
      persist(next);
      setUsers(next);
      if (session?.userId === id) logout();
      return true;
    },
    [session, logout],
  );

  const adminResetPassword = useCallback(
    async (id: string, newPassword: string): Promise<boolean> => {
      if (!newPassword) return false;
      return adminUpdateUser(id, { password: newPassword });
    },
    [adminUpdateUser],
  );

  const adminCreateUser = useCallback(
    async (
      username: string,
      email: string,
      password: string,
    ): Promise<boolean> => {
      const uname = username.trim().toLowerCase();
      const mail = email.trim().toLowerCase();
      if (readUsers().some((u) => u.username.toLowerCase() === uname))
        return false;
      if (readUsers().some((u) => u.email.toLowerCase() === mail)) return false;
      const created: StoredUser = {
        id: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        username: username.trim(),
        email: email.trim(),
        name: username.trim(),
        phone: "",
        avatar: "",
        bio: "",
        createdAt: new Date().toISOString(),
        theme: "light",
        password,
      };
      const next = persist([...readUsers(), created]);
      setUsers(next);
      return true;
    },
    [],
  );

  const value = useMemo<UserContextValue>(
    () => ({
      user,
      register,
      login,
      logout,
      updateProfile,
      changePassword,
      deleteAccount,
      allUsers: users,
      adminUpdateUser,
      adminDeleteUser,
      adminResetPassword,
      adminCreateUser,
    }),
    [
      user,
      register,
      login,
      logout,
      updateProfile,
      changePassword,
      deleteAccount,
      users,
      adminUpdateUser,
      adminDeleteUser,
      adminResetPassword,
      adminCreateUser,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}

export type { StoredUser };
