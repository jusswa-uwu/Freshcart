import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  ApiError,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "../api/apiClient";

export type Role = "Customer" | "Administrator" | "Picker" | "Rider";

export interface Profile {
  id: number;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: Profile;
}

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  setSession: (token: string, user: Profile, remember?: boolean) => void;
  refreshProfile: () => Promise<Profile | null>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (!getAuthToken()) {
      setProfile(null);
      return null;
    }

    try {
      const p = await api<Profile>("/auth/me");
      setProfile(p);
      return p;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuthToken();
      }
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return;
    let active = true;

    refreshProfile().finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const setSession = useCallback(
    (token: string, user: Profile, remember = true) => {
      setAuthToken(token, remember);
      setProfile(user);
    },
    [],
  );

  const signOut = useCallback(() => {
    clearAuthToken();
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ profile, loading, setSession, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
