// AuthProvider.jsx
import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // store current user id so we can detect real changes
  const currentUserId = useRef(null);

  const makeTempProfileFromSession = (sessionUser) => ({
    id: sessionUser.id,
    role: sessionUser.user_metadata?.role || 'patient',
    full_name: sessionUser.user_metadata?.full_name,
    phone: sessionUser.user_metadata?.phone,
    region: sessionUser.user_metadata?.region,
    village: sessionUser.user_metadata?.village,
  });

  useEffect(() => {
    let mounted = true;
    console.debug('🔄 AuthProvider mounted');

    const initializeAuth = async () => {
      try {
        setLoading(true);
        const { data } = await supabase.auth.getSession();
        const session = data?.session ?? null;
        console.debug('initializeAuth session:', session);

        if (session?.user && mounted) {
          setUser(session.user);
          currentUserId.current = session.user.id;

          // temp profile from metadata so UI is immediately usable
          setProfile(makeTempProfileFromSession(session.user));

          // fetch full profile in background (non-blocking)
          (async () => {
            try {
              const { data: fullProfile, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();
              if (!error && fullProfile && mounted) setProfile(fullProfile);
            } catch (err) {
              console.error('Background profile fetch error:', err);
            }
          })();
        } else {
          setUser(null);
          setProfile(null);
          currentUserId.current = null;
        }
      } catch (err) {
        console.error('initializeAuth error:', err);
        setUser(null);
        setProfile(null);
        currentUserId.current = null;
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    // subscribe to auth changes
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      console.debug('onAuthStateChange:', event, session?.user?.id);

      // ignore token refresh — no UI state change required
      if (event === 'TOKEN_REFRESHED') {
        // optionally update local user object silently if needed:
        if (session?.user && currentUserId.current === session.user.id) {
          // Update any fields that might have changed in user object (if you care)
          setUser(session.user);
        }
        return;
      }

      // if session user is same as current one, no need to show loading spinner
      const newUserId = session?.user?.id ?? null;
      const sameUser = newUserId && newUserId === currentUserId.current;

      // handle sign-out quickly
      if (!session?.user) {
        currentUserId.current = null;
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      // if it's the same user (e.g. minor event), just update user/profile quietly
      if (sameUser) {
        setUser(session.user);
        // Update profile from metadata quickly and maybe fetch full profile in background
        setProfile((prev) => ({
          ...prev,
          ...makeTempProfileFromSession(session.user)
        }));
        (async () => {
          try {
            const { data: fullProfile, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();
            if (!error && fullProfile && mounted) setProfile(fullProfile);
          } catch (err) {
            console.error('Background profile fetch error on auth change:', err);
          }
        })();
        // do NOT toggle loading — prevents flash
        return;
      }

      // real user change (different user signed in)
      currentUserId.current = newUserId;
      setLoading(true);
      setUser(session.user);
      setProfile(makeTempProfileFromSession(session.user));
      (async () => {
        try {
          const { data: fullProfile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();
          if (!error && fullProfile && mounted) setProfile(fullProfile);
        } catch (err) {
          console.error('Background profile fetch error (real change):', err);
        } finally {
          if (mounted) setLoading(false);
        }
      })();
    });

    return () => {
      mounted = false;
      try {
        listener?.subscription?.unsubscribe();
      } catch (err) {
        console.warn('unsubscribe failed', err);
      }
    };
  }, []);

  console.debug('🎯 AuthProvider render, loading:', loading, 'user id:', currentUserId.current);

  return <AuthContext.Provider value={{ user, profile, loading }}>{children}</AuthContext.Provider>;
};