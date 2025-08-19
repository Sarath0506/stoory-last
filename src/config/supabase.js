import { createClient } from "@supabase/supabase-js";

// Use environment variables
const supabaseUrl =
  process.env.REACT_APP_SUPABASE_URL ||
  "https://anwldypdizpncotvcwtq.supabase.co";
const supabaseAnonKey =
  process.env.REACT_APP_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFud2xkeXBkaXpwbmNvdHZjd3RxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwNjk0NDYsImV4cCI6MjA3MDY0NTQ0Nn0.hf-003Xso4nTkpevWc_V09AQAVmGG2UshUh7sfKjjzk";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// JWT Token management
const JWT_STORAGE_KEY = "stoory_jwt_token";
const USER_STORAGE_KEY = "stoory_user_data";

// Store JWT token
export const setJwtToken = (token) => {
  if (token) {
    localStorage.setItem(JWT_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(JWT_STORAGE_KEY);
  }
};

// Get JWT token
export const getJwtToken = () => {
  return localStorage.getItem(JWT_STORAGE_KEY);
};

// Store user data
export const setUserData = (userData) => {
  if (userData) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
};

// Get user data
export const getUserData = () => {
  const userData = localStorage.getItem(USER_STORAGE_KEY);
  return userData ? JSON.parse(userData) : null;
};

// Clear all auth data
export const clearAuthData = () => {
  localStorage.removeItem(JWT_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const token = getJwtToken();
  const userData = getUserData();
  return !!(token && userData);
};

// Send OTP using Supabase Edge Function
const sendOTP = async (email, otp, userName = "User") => {
  try {
    const { data, error } = await supabase.functions.invoke("send-otp", {
      body: {
        email: email,
        otp: otp,
        userName: userName,
      },
    });

    if (error) {
      console.error("Supabase function error:", error);
      return { success: false, error: error.message };
    }

    console.log("OTP sent successfully:", data);
    return { success: true, data };
  } catch (error) {
    console.error("Error calling send-otp function:", error);
    return { success: false, error: error.message };
  }
};

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000); // 6-digit OTP
};

// Local OTP store for client-side tracking
const localOtpTracker = {};

// Signup function
export const signup = async (name, email, password) => {
  try {
    const otp = generateOTP();

    console.log("Generated OTP:", otp);

    // Track locally for UI state management
    localOtpTracker[email] = {
      pending: true,
      timestamp: Date.now(),
    };

    // Send OTP using Edge Function
    const result = await sendOTP(email, otp, name);

    if (!result.success) {
      delete localOtpTracker[email];
      return { data: null, error: { message: result.error } };
    }

    console.log("OTP sent via Edge Function:", result.data);
    return {
      data: {
        message: "OTP sent successfully",
        email: email,
        otpId: result.data?.otpId,
      },
      error: null,
    };
  } catch (error) {
    console.error("Signup error:", error);
    delete localOtpTracker[email];
    return { data: null, error };
  }
};

// Verify OTP for signup with JWT
export const verifyOtpForSignup = async (email, enteredOtp, password) => {
  try {
    console.log("Verifying OTP for signup:", {
      email,
      enteredOtp,
      hasPassword: !!password,
      passwordType: typeof password,
    });

    if (
      !password ||
      typeof password !== "string" ||
      password.trim().length < 6
    ) {
      return {
        data: null,
        error: {
          message: "Password must be a string with at least 6 characters",
        },
      };
    }

    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: {
        email: email.trim().toLowerCase(),
        otp: parseInt(enteredOtp),
        password: password.trim(),
      },
    });

    if (error) {
      console.error("Supabase function error:", error);
      return { data: null, error: { message: error.message } };
    }

    if (!data.success) {
      return { data: null, error: { message: data.error } };
    }

    delete localOtpTracker[email];

    // Generate JWT token 
    // 
    const jwtToken = btoa(
      JSON.stringify({
        userId: data.data.authUser?.id || data.data.userData?.user_id,
        email: data.data.userData?.email,
        exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        iat: Date.now(),
      })
    );

    // Store auth data
    setJwtToken(jwtToken);
    setUserData({
      id: data.data.authUser?.id || data.data.userData?.user_id,
      email: data.data.userData?.email,
      name: data.data.userData?.name,
      created_at:
        data.data.authUser?.created_at || data.data.userData?.created_at,
    });

    return {
      data: {
        user: data.data.userData,
        authUser: data.data.authUser,
        verified: true,
        message: data.message,
        token: jwtToken,
      },
      error: null,
    };
  } catch (error) {
    console.error("Signup verification error:", error);
    return {
      data: null,
      error: { message: error.message || "Verification failed" },
    };
  }
};

// Login function
export const login = async (email, password) => {
  try {
    console.log("Attempting login:", { email });

    // Call your login edge function
    const { data, error } = await supabase.functions.invoke("login", {
      body: {
        email: email.trim().toLowerCase(),
        password: password,
      },
    });

    if (error) {
      console.error("Login error:", error);
      return { data: null, error: { message: error.message } };
    }

    if (!data.success) {
      return { data: null, error: { message: data.error } };
    }

    // Generate JWT token
    const jwtToken = btoa(
      JSON.stringify({
        userId: data.data.user?.user_id || data.data.user?.id,
        email: data.data.user?.email,
        exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        iat: Date.now(),
      })
    );

    // Store auth data
    setJwtToken(jwtToken);
    setUserData({
      id: data.data.user?.user_id || data.data.user?.id,
      email: data.data.user?.email,
      name: data.data.user?.name,
      created_at: data.data.user?.created_at,
    });

    return {
      data: {
        user: data.data.user,
        message: data.message,
        token: jwtToken,
      },
      error: null,
    };
  } catch (error) {
    console.error("Login error:", error);
    return {
      data: null,
      error: { message: error.message || "Login failed" },
    };
  }
};

// Verify JWT token
export const verifyJwtToken = (token) => {
  try {
    if (!token) return null;

    const decoded = JSON.parse(atob(token));

    // Check if token is expired
    if (decoded.exp < Date.now()) {
      clearAuthData();
      return null;
    }

    return decoded;
  } catch (error) {
    console.error("Invalid JWT token:", error);
    clearAuthData();
    return null;
  }
};

// Enhanced auth object
export const auth = {
  // Sign up with email and password
  signUp: async (name, email, password) => {
    return await signup(name, email, password);
  },

  // Sign in with email and password
  signIn: async (email, password) => {
    return await login(email, password);
  },

  // Sign out
  signOut: async () => {
    clearAuthData();
    return { error: null };
  },

  // Get current user
  getCurrentUser: () => {
    const token = getJwtToken();
    if (!token) return null;

    const decoded = verifyJwtToken(token);
    if (!decoded) return null;

    const userData = getUserData();
    return userData;
  },

  // Check if authenticated
  isAuthenticated: () => {
    return isAuthenticated();
  },

  // Get token
  getToken: () => {
    return getJwtToken();
  },

  // Listen to auth changes (simplified for JWT)
  onAuthStateChange: (callback) => {
    // Since we're using localStorage, we can use storage events
    const handleStorageChange = (e) => {
      if (e.key === JWT_STORAGE_KEY) {
        const user = auth.getCurrentUser();
        callback("TOKEN_REFRESHED", { user });
      }
    };

    window.addEventListener("storage", handleStorageChange);

    // Return unsubscribe function
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            window.removeEventListener("storage", handleStorageChange);
          },
        },
      },
    };
  },
};

// Verify OTP for login
export const verifyOtpForLogin = async (email, enteredOtp) => {
  try {
    console.log("Verifying OTP for login:", { email, enteredOtp });

    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: {
        email: email.trim().toLowerCase(),
        otp: parseInt(enteredOtp),
        // No password for login verification
      },
    });

    if (error) {
      console.error("Supabase function error:", error);
      return { data: null, error: { message: error.message } };
    }

    if (!data.success) {
      return { data: null, error: { message: data.error } };
    }

    delete localOtpTracker[email];

    // Generate JWT token for login
    const jwtToken = btoa(
      JSON.stringify({
        userId: data.data.userData?.user_id || data.data.userData?.id,
        email: data.data.userData?.email,
        exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        iat: Date.now(),
      })
    );

    // Store auth data
    setJwtToken(jwtToken);
    setUserData({
      id: data.data.userData?.user_id || data.data.userData?.id,
      email: data.data.userData?.email,
      name: data.data.userData?.name,
      created_at: data.data.userData?.created_at,
    });

    return {
      data: {
        verified: true,
        message: data.message,
        userData: data.data.userData,
        token: jwtToken,
      },
      error: null,
    };
  } catch (error) {
    console.error("Login verification error:", error);
    return {
      data: null,
      error: { message: error.message || "Verification failed" },
    };
  }
};

// Verify OTP only (without account creation or login)
export const verifyOtpOnly = async (email, enteredOtp) => {
  try {
    if (!email || !enteredOtp) {
      return { data: null, error: { message: "Email and OTP are required" } };
    }

    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: {
        email: email.trim().toLowerCase(),
        otp: parseInt(enteredOtp),
        // No password - just verify OTP
      },
    });

    if (error) {
      console.error("Supabase function error:", error);
      return { data: null, error: { message: error.message } };
    }

    if (!data.success) {
      return { data: null, error: { message: data.error } };
    }

    delete localOtpTracker[email];

    console.log("OTP verified:", data);
    return {
      data: {
        verified: true,
        message: data.message,
        userData: data.data.userData,
      },
      error: null,
    };
  } catch (error) {
    console.error("Verification error:", error);
    return {
      data: null,
      error: { message: error.message || "Verification failed" },
    };
  }
};
