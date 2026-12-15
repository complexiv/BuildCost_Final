import { createContext, useContext, useEffect, useState } from 'react';
import { getSupabase, supabase } from './supabase.js';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setAuthError('Thiếu cấu hình Supabase. Hãy thiết lập VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY.');
      setLoading(false);
      return undefined;
    }

    let active = true;
    let revision = 0;

    const loadUser = async (session) => {
      const currentRevision = ++revision;

      if (!session) {
        if (active && currentRevision === revision) {
          setUser(null);
          setAuthError('');
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('id,name,currency,role')
        .eq('id', session.user.id)
        .single();

      // Ignore stale responses when login/logout events overlap.
      if (!active || currentRevision !== revision) return;

      if (error) {
        setUser(null);
        setAuthError(error.message);
        setLoading(false);
        return;
      }

      setAuthError('');
      setUser({ ...data, email: session.user.email });
      setLoading(false);
    };

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        // An auth event may have arrived while getSession was pending.
        if (active && revision === 0) return loadUser(data.session);
        return undefined;
      })
      .catch((error) => {
        if (active && revision === 0) {
          setUser(null);
          setAuthError(error.message);
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase queries until after the auth callback has returned.
      const eventRevision = ++revision;
      setLoading(true);
      setTimeout(() => {
        if (active && eventRevision === revision) {
          // loadUser increments the revision and ignores older requests.
          loadUser(session);
        }
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const client = getSupabase();
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const register = async (name, email, password) => {
    const client = getSupabase();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { name: name.trim() } },
    });
    if (error) throw error;
    return { requiresEmailConfirmation: !data.session };
  };

  const logout = async () => {
    const client = getSupabase();
    const { error } = await client.auth.signOut();
    if (error) throw error;
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, setUser, loading, authError, login, register, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
