import { useCallback, useEffect, useState } from "react";
import { API_ACTION } from "../../config";
import { api } from "../api";

const TOKEN_KEY = "eashop_admin_access_token";

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: "ADMIN";
}

interface AdminSession {
  token: string;
  user: AdminUser;
}

export function useAdminSession() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isAuthError, setIsAuthError] = useState(false);

  const handleLoginSuccess = useCallback((token: string, user: AdminUser) => {
    sessionStorage.setItem(TOKEN_KEY, token);

    setSession({
      token,
      user,
    });

    setIsAuthError(false);
  }, []);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);

    setSession(null);
    setIsAuthError(false);
    setIsAuthLoading(false);
  }, []);

  useEffect(() => {
    let isActive = true;

    const checkSession = async () => {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        setIsAuthLoading(false);
        return;
      }

      try {
        const user = await api(
          API_ACTION.AUTHENTICATION.GET_CURRENT_USER,
          undefined,
          token,
        );

        if (!isActive) {
          return;
        }

        if (!user || user.role !== "ADMIN") {
          handleLogout();
          return;
        }

        setSession({
          token,
          user,
        });

        setIsAuthError(false);
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        const status =
          error instanceof Error && "status" in error
            ? Number(error.status)
            : null;

        if (status === 401 || status === 403) {
          handleLogout();
          return;
        }

        setIsAuthError(true);
      } finally {
        if (isActive) {
          setIsAuthLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isActive = false;
    };
  }, [handleLogout]);

  return {
    token: session?.token ?? null,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.token),
    isAuthLoading,
    isAuthError,
    handleLoginSuccess,
    handleLogout,
  };
}
