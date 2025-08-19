import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, verifyJwtToken, clearAuthData } from "../config/supabase";

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    // Initialize auth state from localStorage
    const initializeAuth = async () => {
      try {
        const currentUser = auth.getCurrentUser();
        const currentToken = auth.getToken();

        if (currentUser && currentToken) {
          // Verify token is still valid
          const decoded = verifyJwtToken(currentToken);
          if (decoded) {
            setUser(currentUser);
            setToken(currentToken);
            console.log("User authenticated from localStorage:", currentUser);
          } else {
            // Token invalid, clear auth data
            clearAuthData();
            setUser(null);
            setToken(null);
          }
        }
      } catch (error) {
        console.error("Error initializing auth:", error);
        clearAuthData();
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen for storage changes (for cross-tab sync)
    const handleStorageChange = (e) => {
      if (e.key === "stoory_jwt_token" || e.key === "stoory_user_data") {
        const currentUser = auth.getCurrentUser();
        const currentToken = auth.getToken();

        if (currentUser && currentToken) {
          setUser(currentUser);
          setToken(currentToken);
        } else {
          setUser(null);
          setToken(null);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Periodically check token validity
  useEffect(() => {
    if (!token) return;

    const checkTokenValidity = () => {
      const decoded = verifyJwtToken(token);
      if (!decoded) {
        // Token expired or invalid
        signOut();
      }
    };

    // Check every minute
    const interval = setInterval(checkTokenValidity, 60000);

    return () => clearInterval(interval);
  }, [token]);

  const signUp = async (name, email, password) => {
    try {
      const { data, error } = await auth.signUp(name, email, password);
      return { data, error };
    } catch (error) {
      console.error("SignUp error:", error);
      return { data: null, error: { message: error.message } };
    }
  };

  const signIn = async (email, password) => {
    try {
      setLoading(true);
      const { data, error } = await auth.signIn(email, password);

      if (data && !error) {
        setUser(data.user);
        setToken(data.token);
        console.log("User signed in:", data.user);
      }

      return { data, error };
    } catch (error) {
      console.error("SignIn error:", error);
      return { data: null, error: { message: error.message } };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      const { error } = await auth.signOut();

      // Clear state
      setUser(null);
      setToken(null);

      console.log("User signed out");
      return { error };
    } catch (error) {
      console.error("SignOut error:", error);
      return { error: { message: error.message } };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = (userData) => {
    if (userData) {
      setUser(userData);
      console.log("User data updated:", userData);
    }
  };

  const refreshAuth = () => {
    const currentUser = auth.getCurrentUser();
    const currentToken = auth.getToken();

    if (currentUser && currentToken) {
      const decoded = verifyJwtToken(currentToken);
      if (decoded) {
        setUser(currentUser);
        setToken(currentToken);
        return true;
      }
    }

    setUser(null);
    setToken(null);
    return false;
  };

  const isAuthenticated = () => {
    return auth.isAuthenticated();
  };

  const getUserId = () => {
    return user?.id || null;
  };

  const getUserEmail = () => {
    return user?.email || null;
  };

  const getUserName = () => {
    return user?.name || null;
  };

  const value = {
    // State
    user,
    loading,
    token,

    // Methods
    signUp,
    signIn,
    signOut,
    updateUser,
    refreshAuth,
    isAuthenticated,

    // Helper methods
    getUserId,
    getUserEmail,
    getUserName,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
