import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  api_key?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      setAuth: (user, token) => {
        set({ user, token });
        localStorage.setItem('regenerah_token', token);
      },
      logout: () => {
        set({ user: null, token: null });
        localStorage.removeItem('regenerah_token');
        localStorage.removeItem('regenerah_user');
      },
      isAuthenticated: () => !!get().token && !!get().user,
    }),
    {
      name: 'regenerah-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
