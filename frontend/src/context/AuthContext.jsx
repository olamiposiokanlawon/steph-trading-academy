import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { auth, ApiError, CROSS_SITE_API } from "../services/api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

async function confirmSession() {
  try { return await auth.session(); } catch (e) {
    if (e.status === 401) throw new ApiError(CROSS_SITE_API
      ? "Your browser blocked the login cookie because this site calls its server on a different address. The site owner needs to route /api through this domain (see the deployment guide)."
      : "Your browser didn't keep your login. Please enable cookies for this site and try again.", { status: 401, code: "cookie_blocked" });
    throw e;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try { setUser(await auth.session()); } catch { setUser(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const value = useMemo(() => ({
    user, loading, refresh,
    login: async (email, password, scope) => { await auth.login({ email, password, scope }); const u = await confirmSession(); setUser(u); return u; },
    register: async (b) => { await auth.register(b); const u = await confirmSession(); setUser(u); return u; },
    logout: async () => { try { await auth.logout(); } finally { setUser(null); } },
  }), [user, loading, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
