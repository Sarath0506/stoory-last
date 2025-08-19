// utils/jwtUtils.js
// JWT utility functions for better token management

import { clearAuthData } from "../config/supabase";

/**
 * Create a JWT-like token (simplified version)
 * In production, use proper JWT libraries and signing
 */
export const createToken = (payload, expiresInHours = 24) => {
  const header = {
    alg: "HS256",
    typ: "JWT",
  };

  const now = Date.now();
  const tokenPayload = {
    ...payload,
    iat: Math.floor(now / 1000), // Issued at
    exp: Math.floor((now + expiresInHours * 60 * 60 * 1000) / 1000), // Expires
    iss: "stoory-app", // Issuer
  };

  // Simple base64 encoding (not secure, for demo purposes)
  const encodedHeader = btoa(JSON.stringify(header));
  const encodedPayload = btoa(JSON.stringify(tokenPayload));

  // In production, add proper signature
  const signature = btoa(`${encodedHeader}.${encodedPayload}.secret`);

  return `${encodedHeader}.${encodedPayload}.${signature}`;
};

/**
 * Decode and validate a JWT token
 */
export const decodeToken = (token) => {
  try {
    if (!token || typeof token !== "string") {
      return null;
    }

    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const [header, payload, signature] = parts;

    // Decode payload
    const decodedPayload = JSON.parse(atob(payload));

    // Check expiration
    const now = Math.floor(Date.now() / 1000);
    if (decodedPayload.exp && decodedPayload.exp < now) {
      console.warn("Token expired");
      return null;
    }

    // Validate issuer
    if (decodedPayload.iss !== "stoory-app") {
      console.warn("Invalid token issuer");
      return null;
    }

    return decodedPayload;
  } catch (error) {
    console.error("Error decoding token:", error);
    return null;
  }
};

/**
 * Check if token is valid and not expired
 */
export const isValidToken = (token) => {
  const decoded = decodeToken(token);
  return decoded !== null;
};

/**
 * Get token expiration date
 */
export const getTokenExpiration = (token) => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) {
    return null;
  }
  return new Date(decoded.exp * 1000);
};

/**
 * Check if token will expire soon (within specified minutes)
 */
export const isTokenExpiringSoon = (token, minutesThreshold = 30) => {
  const expirationDate = getTokenExpiration(token);
  if (!expirationDate) {
    return true; // Consider invalid token as expiring
  }

  const now = new Date();
  const thresholdTime = new Date(now.getTime() + minutesThreshold * 60 * 1000);

  return expirationDate <= thresholdTime;
};

/**
 * Refresh token (create new token with extended expiration)
 */
export const refreshToken = (currentToken, expiresInHours = 24) => {
  const decoded = decodeToken(currentToken);
  if (!decoded) {
    return null;
  }

  // Create new token with same payload but new expiration
  const newPayload = {
    userId: decoded.userId,
    email: decoded.email,
    // Add any other user data you want to persist
  };

  return createToken(newPayload, expiresInHours);
};

/**
 * Auto-refresh token if expiring soon
 */
export const autoRefreshToken = (token, setToken) => {
  if (isTokenExpiringSoon(token, 30)) {
    const newToken = refreshToken(token);
    if (newToken) {
      setToken(newToken);
      localStorage.setItem("stoory_jwt_token", newToken);
      console.log("Token auto-refreshed");
      return newToken;
    } else {
      console.warn("Failed to refresh token, clearing auth data");
      clearAuthData();
      return null;
    }
  }
  return token;
};

/**
 * Format token for API requests
 */
export const formatAuthHeader = (token) => {
  if (!token) {
    return {};
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
};

/**
 * Token blacklist management (for logout)
 */
const tokenBlacklist = new Set();

export const blacklistToken = (token) => {
  if (token) {
    tokenBlacklist.add(token);
    // In production, store this server-side
  }
};

export const isTokenBlacklisted = (token) => {
  return tokenBlacklist.has(token);
};

/**
 * Clear token blacklist (for testing purposes)
 */
export const clearTokenBlacklist = () => {
  tokenBlacklist.clear();
};

/**
 * Extract user info from token
 */
export const getUserFromToken = (token) => {
  const decoded = decodeToken(token);
  if (!decoded) {
    return null;
  }

  return {
    id: decoded.userId,
    email: decoded.email,
    // Add other user fields as needed
  };
};

/**
 * Validate token and return user data
 */
export const validateAndGetUser = (token) => {
  if (!token || isTokenBlacklisted(token)) {
    return null;
  }

  const decoded = decodeToken(token);
  if (!decoded) {
    return null;
  }

  return {
    id: decoded.userId,
    email: decoded.email,
    tokenData: decoded,
  };
};

/**
 * Token debugging utilities (development only)
 */
export const debugToken = (token) => {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.group("🔍 Token Debug Info");

  if (!token) {
    console.log("❌ No token provided");
    console.groupEnd();
    return;
  }

  const decoded = decodeToken(token);
  if (!decoded) {
    console.log("❌ Invalid token");
    console.groupEnd();
    return;
  }

  const expiration = getTokenExpiration(token);
  const isValid = isValidToken(token);
  const expiringSoon = isTokenExpiringSoon(token);

  console.log("📄 Token parts:", token.split(".").length);
  console.log("👤 User ID:", decoded.userId);
  console.log("📧 Email:", decoded.email);
  console.log("⏰ Issued at:", new Date(decoded.iat * 1000).toLocaleString());
  console.log("⏰ Expires at:", expiration?.toLocaleString());
  console.log("✅ Valid:", isValid);
  console.log("⚠️ Expiring soon:", expiringSoon);
  console.log("🚫 Blacklisted:", isTokenBlacklisted(token));

  console.groupEnd();
};

export default {
  createToken,
  decodeToken,
  isValidToken,
  getTokenExpiration,
  isTokenExpiringSoon,
  refreshToken,
  autoRefreshToken,
  formatAuthHeader,
  blacklistToken,
  isTokenBlacklisted,
  clearTokenBlacklist,
  getUserFromToken,
  validateAndGetUser,
  debugToken,
};
