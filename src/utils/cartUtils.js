// cartUtils.js - Helper functions for cart operations

import { supabase } from "../config/supabase";

/**
 * Validates product data before cart operations
 */
export const validateProduct = (product) => {
  const errors = [];

  if (!product) {
    errors.push("Product is null or undefined");
    return { isValid: false, errors };
  }

  const productId = product.id || product.product_id;
  if (!productId) {
    errors.push("Product is missing an ID");
  }

  if (
    !product.name ||
    typeof product.name !== "string" ||
    product.name.trim() === ""
  ) {
    errors.push("Product is missing a valid name");
  }

  if (
    product.price === undefined ||
    product.price === null ||
    isNaN(product.price)
  ) {
    errors.push("Product has an invalid price");
  }

  return {
    isValid: errors.length === 0,
    errors,
    productId,
  };
};

/**
 * Handles cart operation errors with user-friendly messages
 */
export const handleCartError = (error, operation = "cart operation") => {
  console.error(`❌ Error during ${operation}:`, error);

  let userMessage = `Failed to complete ${operation}. `;

  if (error.message) {
    if (
      error.message.includes("authentication") ||
      error.message.includes("unauthorized")
    ) {
      userMessage += "Please log in to continue.";
    } else if (
      error.message.includes("network") ||
      error.message.includes("fetch")
    ) {
      userMessage += "Please check your internet connection and try again.";
    } else if (
      error.message.includes("duplicate") ||
      error.message.includes("already exists")
    ) {
      userMessage += "This item is already in your cart.";
    } else if (error.message.includes("not found")) {
      userMessage += "The requested item could not be found.";
    } else {
      userMessage += "Please try again.";
    }
  } else {
    userMessage += "Please try again.";
  }

  return userMessage;
};

/**
 * Syncs local cart data with database for authenticated users
 */
export const syncCartWithDatabase = async (localCartItems, userId) => {
  if (
    !userId ||
    !Array.isArray(localCartItems) ||
    localCartItems.length === 0
  ) {
    return { success: true, syncedCount: 0, errors: [] };
  }

  const syncResults = {
    success: true,
    syncedCount: 0,
    errors: [],
  };

  console.log(
    `🔄 Syncing ${localCartItems.length} local cart items with database...`
  );

  for (const item of localCartItems) {
    try {
      const validation = validateProduct(item);
      if (!validation.isValid) {
        syncResults.errors.push({
          item: item.name || "Unknown item",
          error: validation.errors.join(", "),
        });
        continue;
      }

      // Check if item already exists in database
      const { data: existingItem, error: checkError } = await supabase
        .from("cart_items")
        .select("cart_item_id, quantity")
        .eq("user_id", userId)
        .eq("product_id", validation.productId)
        .single();

      if (checkError && checkError.code !== "PGRST116") {
        throw checkError;
      }

      if (existingItem) {
        // Update existing item with higher quantity
        const newQuantity = Math.max(existingItem.quantity, item.quantity || 1);
        const { error: updateError } = await supabase
          .from("cart_items")
          .update({ quantity: newQuantity })
          .eq("cart_item_id", existingItem.cart_item_id);

        if (updateError) throw updateError;
      } else {
        // Insert new item
        const { error: insertError } = await supabase
          .from("cart_items")
          .insert({
            user_id: userId,
            product_id: validation.productId,
            quantity: item.quantity || 1,
          });

        if (insertError) throw insertError;
      }

      syncResults.syncedCount++;
    } catch (error) {
      syncResults.errors.push({
        item: item.name || "Unknown item",
        error: error.message || "Unknown error",
      });
      syncResults.success = false;
    }
  }

  console.log(
    `✅ Cart sync completed. Synced: ${syncResults.syncedCount}, Errors: ${syncResults.errors.length}`
  );

  return syncResults;
};

/**
 * Clears local storage cart data
 */
export const clearLocalCart = () => {
  try {
    localStorage.removeItem("cart");
    console.log("✅ Local cart data cleared");
    return true;
  } catch (error) {
    console.error("❌ Error clearing local cart:", error);
    return false;
  }
};

/**
 * Gets cart data from local storage
 */
export const getLocalCart = () => {
  try {
    const cartData = localStorage.getItem("cart");
    return cartData ? JSON.parse(cartData) : [];
  } catch (error) {
    console.error("❌ Error reading local cart:", error);
    return [];
  }
};

/**
 * Saves cart data to local storage
 */
export const saveLocalCart = (cartItems) => {
  try {
    localStorage.setItem("cart", JSON.stringify(cartItems));
    console.log("✅ Cart saved to local storage");
    return true;
  } catch (error) {
    console.error("❌ Error saving cart to local storage:", error);
    return false;
  }
};

/**
 * Formats price for display
 */
export const formatPrice = (price) => {
  const numPrice = typeof price === "number" ? price : parseFloat(price) || 0;
  return numPrice.toFixed(2);
};

/**
 * Calculates cart totals
 */
export const calculateCartTotals = (cartItems) => {
  const subtotal = cartItems.reduce((total, item) => {
    const price =
      typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
    const quantity = parseInt(item.quantity) || 0;
    return total + price * quantity;
  }, 0);

  const totalSavings = cartItems.reduce((sum, item) => {
    const originalPrice = item.originalPrice || item.price;
    const currentPrice =
      typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
    const quantity = parseInt(item.quantity) || 0;
    return sum + (originalPrice - currentPrice) * quantity;
  }, 0);

  const itemCount = cartItems.reduce(
    (count, item) => count + (parseInt(item.quantity) || 0),
    0
  );

  const shipping = subtotal > 0 ? (subtotal > 500 ? 0 : 29.99) : 0;
  const tax = subtotal * 0.08; // 8% tax
  const total = subtotal + shipping + tax;

  return {
    subtotal,
    totalSavings,
    itemCount,
    shipping,
    tax,
    total,
  };
};

/**
 * Debounce function for API calls
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Retry mechanism for failed operations
 */
export const retryOperation = async (
  operation,
  maxRetries = 3,
  delay = 1000
) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await operation();
      return { success: true, result, attempt: i + 1 };
    } catch (error) {
      console.log(`Attempt ${i + 1} failed:`, error.message);

      if (i === maxRetries - 1) {
        return { success: false, error, attempt: i + 1 };
      }

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay * (i + 1)));
    }
  }
};

/**
 * Network status checker
 */
export const checkNetworkStatus = () => {
  return {
    online: navigator.onLine,
    connection: navigator.connection
      ? {
          effectiveType: navigator.connection.effectiveType,
          downlink: navigator.connection.downlink,
          rtt: navigator.connection.rtt,
        }
      : null,
  };
};

/**
 * Toast notification helper (to be used with a toast library)
 */
export const showToast = (message, type = "success", duration = 3000) => {
  // This is a placeholder - implement with your preferred toast library
  console.log(`Toast (${type}): ${message}`);

  // Example implementation with basic browser notification
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Cart Update", {
      body: message,
      icon: type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️",
    });
  }
};

export default {
  validateProduct,
  handleCartError,
  syncCartWithDatabase,
  clearLocalCart,
  getLocalCart,
  saveLocalCart,
  formatPrice,
  calculateCartTotals,
  debounce,
  retryOperation,
  checkNetworkStatus,
  showToast,
};
