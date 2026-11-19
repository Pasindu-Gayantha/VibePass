
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { supabase } from '../services/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoadedFor, setProfileLoadedFor] = useState(null);

  // Check logged-in user
  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error) {
          setUser(null);
        } else {
          setUser(data.user ?? null);
        }
      } catch (error) {
        if (active) {
          console.error(
            'Authentication initialization failed:',
            error
          );
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        setUser(session?.user ?? null);
        setAuthLoading(false);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load profile and role
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user?.id) {
        setProfile(null);
        setProfileLoadedFor(null);
        setProfileLoading(false);
        return;
      }

      setProfile(null);
      setProfileLoading(true);
      setProfileLoadedFor(null);

      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select('id, email, full_name, phone, role')
          .eq('id', user.id)
          .single();

        if (!active) return;

        if (error) {
          console.error(
            'Profile loading failed:',
            error.message
          );
          setProfile(null);
        } else {
          setProfile(data);
        }
      } catch (error) {
        if (active) {
          console.error('Profile loading failed:', error);
          setProfile(null);
        }
      } finally {
        if (active) {
          setProfileLoadedFor(user.id);
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id]);

  // Wait for both authentication AND the matching user profile.
  const loading =
    authLoading ||
    Boolean(
      user?.id &&
      (
        profileLoading ||
        profileLoadedFor !== user.id
      )
    );

  async function signIn(email, password) {
    return supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
  }

  async function signUp(
    fullName,
    email,
    password,
    accountType = 'attendee',
    phone = ''
  ) {
    const selectedType =
      accountType === 'organizer'
        ? 'organizer'
        : 'attendee';

    return supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          account_type: selectedType,
          phone,
        },
      },
    });
  }

  async function signOut() {
    return supabase.auth.signOut();
  }

  const value = {
    user,
    profile,
    role: loading ? null : (profile?.role ?? null),
    loading,
    isAuthenticated: Boolean(user),
    signIn,
    signUp,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}
