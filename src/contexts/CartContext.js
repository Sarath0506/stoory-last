import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "./AuthContext";

const CartContext = createContext({});

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isWishlistLoading, setIsWishlistLoading] = useState(true);
  const { user, isAuthenticated } = useAuth();

  // Fetch cart items from database
  const fetchCartItems = async () => {
    if (!isAuthenticated() || !user?.id) {
      setCartItems([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          `
        cart_item_id,
        user_id,
        product_id,
        quantity,
        products (
          product_id,
          name,
          price,
          image_url,
          category
        )
      `
        )
        .eq("user_id", user.id);

      if (error) {
        throw error;
      }

      // Transform data to match existing cart structure
      const transformedItems = data.map((item) => ({
        product_id: item.product_id,
        cart_item_id: item.cart_item_id,
        name: item.products.name,
        price: item.products.price,
        image_url: item.products.image_url,
        category: item.products.category,
        rating: item.products.rating,
        reviews: item.products.reviews,
        quantity: item.quantity,
        inStock: item.products.in_stock !== false,
      }));

      setCartItems(transformedItems);
      console.log("✅ Cart items fetched from database:", transformedItems);
    } catch (error) {
      console.error("❌ Error fetching cart items:", error);
      // Fallback to localStorage if database fails
      const localCart = JSON.parse(localStorage.getItem("cart") || "[]");
      setCartItems(localCart);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch wishlist items from database
  const fetchWishlistItems = async () => {
    if (!isAuthenticated() || !user?.id) {
      setWishlistItems([]);
      setIsWishlistLoading(false);
      return;
    }

    try {
      setIsWishlistLoading(true);
      const { data, error } = await supabase
        .from("wishlist")
        .select(
          `
        wishlist_id,
        user_id,
        product_id,
        products (
          product_id,
          name,
          price,
          image_url,
          category
        )
      `
        )
        .eq("user_id", user.id);

      if (error) {
        throw error;
      }

      // Transform data to match existing wishlist structure
      const transformedItems = data.map((item) => ({
        product_id: item.product_id,
        wishlist_item_id: item.wishlist_item_id,
        id: item.product_id, // Keep for compatibility
        name: item.products.name,
        price: item.products.price,
        image_url: item.products.image_url,
        image: item.products.image_url, // Keep for compatibility
        category: item.products.category,
        rating: item.products.rating,
        reviews: item.products.reviews,
        inStock: item.products.in_stock !== false,
        addedDate: item.added_date,
      }));

      setWishlistItems(transformedItems);
      console.log("✅ Wishlist items fetched from database:", transformedItems);
    } catch (error) {
      console.error("❌ Error fetching wishlist items:", error);
      // Fallback to localStorage if database fails
      const localWishlist = JSON.parse(
        localStorage.getItem("wishlist") || "[]"
      );
      setWishlistItems(localWishlist);
    } finally {
      setIsWishlistLoading(false);
    }
  };

  // Add item to cart
  const addToCart = async (product) => {
    console.log("🛒 Adding to cart:", product);

    if (!product) {
      throw new Error("Product is required");
    }

    // Handle different possible property names for product ID
    const productId = product.product_id || product.id;

    if (!productId) {
      console.error("❌ Product missing ID:", product);
      throw new Error("Product must have a product_id or id property");
    }

    console.log("🔍 Using product ID:", productId);

    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage for unauthenticated users
      const existingItem = cartItems.find(
        (item) => item.product_id === productId || item.id === productId
      );

      if (existingItem) {
        const updatedItems = cartItems.map((item) =>
          item.product_id === productId || item.id === productId
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        );
        setCartItems(updatedItems);
        localStorage.setItem("cart", JSON.stringify(updatedItems));
      } else {
        const newItem = {
          product_id: productId,
          id: productId,
          name: product.name,
          price: product.price,
          image_url: product.image_url || product.image,
          category: product.category,
          rating: product.rating,
          reviews: product.reviews,
          quantity: 1,
          inStock: product.in_stock !== false,
        };
        const updatedItems = [...cartItems, newItem];
        setCartItems(updatedItems);
        localStorage.setItem("cart", JSON.stringify(updatedItems));
      }
      return;
    }

    try {
      // Check if item already exists in cart
      const { data: existingCart, error: checkError } = await supabase
        .from("cart_items")
        .select("cart_item_id, quantity")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .single();

      if (checkError && checkError.code !== "PGRST116") {
        throw checkError;
      }

      if (existingCart) {
        // Update quantity if item exists
        const { error: updateError } = await supabase
          .from("cart_items")
          .update({ quantity: existingCart.quantity + 1 })
          .eq("cart_item_id", existingCart.cart_item_id);

        if (updateError) throw updateError;
        console.log("✅ Updated existing cart item quantity");
      } else {
        // Insert new item
        const { error: insertError } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            product_id: productId,
            quantity: 1,
          });

        if (insertError) {
          console.error("❌ Insert error:", insertError);
          throw insertError;
        }
        console.log("✅ Added new item to cart");
      }

      // Refresh cart items
      await fetchCartItems();
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      throw error;
    }
  };

  // Add item to wishlist - Updated with database support
  const addToWishlist = async (product) => {
    console.log("❤️ Adding to wishlist:", product);

    if (!product) {
      throw new Error("Product is required");
    }

    const productId = product.product_id || product.id;

    if (!productId) {
      console.error("❌ Product missing ID:", product);
      throw new Error("Product must have a product_id or id property");
    }

    // Check if already in wishlist
    const existingItem = wishlistItems.find(
      (item) => item.product_id === productId || item.id === productId
    );

    if (existingItem) {
      console.log("⚠️ Item already in wishlist");
      return; // Don't add duplicates
    }

    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage for unauthenticated users
      const newItem = {
        product_id: productId,
        id: productId,
        name: product.name,
        price: product.price,
        image_url: product.image_url || product.image,
      };
      const newWishlistItems = [...wishlistItems, newItem];
      setWishlistItems(newWishlistItems);
      localStorage.setItem("wishlist", JSON.stringify(newWishlistItems));
      console.log("✅ Added to wishlist (localStorage)");
      return;
    }

    try {
      // Insert new item into database
      const { error: insertError } = await supabase.from("wishlist").insert({
        user_id: user.id,
        product_id: productId,
      });

      if (insertError) {
        console.error("❌ Wishlist insert error:", insertError);
        throw insertError;
      }

      console.log("✅ Added new item to wishlist");

      // Refresh wishlist items
      await fetchWishlistItems();
    } catch (error) {
      console.error("❌ Error adding to wishlist:", error);
      throw error;
    }
  };

  // Remove item from wishlist - Updated with database support
  const removeFromWishlist = async (productId) => {
    console.log("🗑️ Removing from wishlist - productId:", productId);

    if (!productId || productId === "undefined" || productId === undefined) {
      console.error(
        "❌ Invalid productId provided to removeFromWishlist:",
        productId
      );
      throw new Error("Valid product ID is required to remove from wishlist");
    }

    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage
      const updatedItems = wishlistItems.filter(
        (item) => item.product_id !== productId && item.id !== productId
      );
      setWishlistItems(updatedItems);
      localStorage.setItem("wishlist", JSON.stringify(updatedItems));
      return;
    }

    try {
      const { error } = await supabase
        .from("wishlist")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) throw error;

      // Update local state immediately
      setWishlistItems((prev) =>
        prev.filter((item) => item.product_id !== productId)
      );

      console.log("✅ Item removed from wishlist successfully");
    } catch (error) {
      console.error("❌ Error removing from wishlist:", error);
      // Refresh from database on error
      await fetchWishlistItems();
      throw error;
    }
  };

  // Clear entire wishlist - Updated with database support
  const clearWishlist = async () => {
    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage
      setWishlistItems([]);
      localStorage.removeItem("wishlist");
      return;
    }

    try {
      const { error } = await supabase
        .from("wishlist")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;

      setWishlistItems([]);
      console.log("✅ Wishlist cleared successfully");
    } catch (error) {
      console.error("❌ Error clearing wishlist:", error);
      // Clear local state anyway
      setWishlistItems([]);
    }
  };

  // Move item from wishlist to cart - Updated
  const moveToCart = async (productId) => {
    console.log("📦 Moving to cart from wishlist - productId:", productId);

    try {
      const item = wishlistItems.find(
        (item) => item.product_id === productId || item.id === productId
      );

      if (!item) {
        console.error("❌ Item not found in wishlist:", productId);
        return false;
      }

      // Add to cart
      await addToCart(item);

      // Remove from wishlist
      await removeFromWishlist(productId);

      console.log("✅ Item moved from wishlist to cart");
      return true;
    } catch (error) {
      console.error("❌ Error moving to cart:", error);
      return false;
    }
  };

  // Remove item from cart
  const removeFromCart = async (productId) => {
    console.log("🗑️ Removing from cart - productId:", productId);

    if (!productId || productId === "undefined" || productId === undefined) {
      console.error(
        "❌ Invalid productId provided to removeFromCart:",
        productId
      );
      throw new Error("Valid product ID is required to remove from cart");
    }

    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage
      const updatedItems = cartItems.filter(
        (item) => item.product_id !== productId && item.id !== productId
      );
      setCartItems(updatedItems);
      localStorage.setItem("cart", JSON.stringify(updatedItems));
      return;
    }

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) throw error;

      // Update local state immediately
      setCartItems((prev) =>
        prev.filter((item) => item.product_id !== productId)
      );

      console.log("✅ Item removed from cart successfully");
    } catch (error) {
      console.error("❌ Error removing from cart:", error);
      await fetchCartItems();
      throw error;
    }
  };

  // Update cart item quantity
  const updateCartQuantity = async (productId, newQuantity) => {
    console.log(
      "📝 Updating quantity - productId:",
      productId,
      "newQuantity:",
      newQuantity
    );

    if (!productId || productId === "undefined" || productId === undefined) {
      console.error(
        "❌ Invalid productId provided to updateCartQuantity:",
        productId
      );
      throw new Error("Valid product ID is required to update cart quantity");
    }

    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage
      const updatedItems = cartItems.map((item) =>
        item.product_id === productId || item.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      );
      setCartItems(updatedItems);
      localStorage.setItem("cart", JSON.stringify(updatedItems));
      return;
    }

    try {
      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: newQuantity })
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) throw error;

      // Update local state immediately for better UX
      setCartItems((prev) =>
        prev.map((item) =>
          item.product_id === productId
            ? { ...item, quantity: newQuantity }
            : item
        )
      );

      console.log("✅ Cart quantity updated successfully");
    } catch (error) {
      console.error("❌ Error updating quantity:", error);
      await fetchCartItems();
      throw error;
    }
  };

  // Clear entire cart
  const clearCart = async () => {
    if (!isAuthenticated() || !user?.id) {
      // Fallback to localStorage
      setCartItems([]);
      localStorage.removeItem("cart");
      return;
    }

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;

      setCartItems([]);
    } catch (error) {
      console.error("❌ Error clearing cart:", error);
      setCartItems([]);
    }
  };

  // Move item to wishlist (from cart)
  const moveToWishlist = async (productId) => {
    try {
      const item = cartItems.find((item) => item.product_id === productId);
      if (!item) return false;

      // Add to wishlist
      await addToWishlist(item);

      // Remove from cart
      await removeFromCart(productId);

      return true;
    } catch (error) {
      console.error("❌ Error moving to wishlist:", error);
      return false;
    }
  };

  // Helper functions
  const getCartTotal = () => {
    return cartItems.reduce((total, item) => {
      const price =
        typeof item.price === "number"
          ? item.price
          : parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 0;
      return total + price * quantity;
    }, 0);
  };

  const getCartItemCount = () => {
    return cartItems.reduce(
      (count, item) => count + (parseInt(item.quantity) || 0),
      0
    );
  };

  const isInCart = (productId) => {
    return cartItems.some((item) => item.product_id === productId);
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some(
      (item) => item.product_id === productId || item.id === productId
    );
  };

  // Load cart and wishlist items when component mounts or user changes
  useEffect(() => {
    if (user?.id) {
      fetchCartItems();
      fetchWishlistItems();
    } else {
      // Load from localStorage for unauthenticated users
      const localCart = JSON.parse(localStorage.getItem("cart") || "[]");
      const localWishlist = JSON.parse(
        localStorage.getItem("wishlist") || "[]"
      );
      setCartItems(localCart);
      setWishlistItems(localWishlist);
      setIsLoading(false);
      setIsWishlistLoading(false);
    }
  }, [user?.id, isAuthenticated]);

  // Sync cart and wishlist when user logs in
  useEffect(() => {
    const syncDataOnLogin = async () => {
      if (isAuthenticated() && user?.id) {
        const localCart = JSON.parse(localStorage.getItem("cart") || "[]");
        const localWishlist = JSON.parse(
          localStorage.getItem("wishlist") || "[]"
        );

        // Sync cart
        if (localCart.length > 0) {
          for (const item of localCart) {
            try {
              await addToCart(item);
            } catch (error) {
              console.error("Error syncing cart item:", error);
            }
          }
          localStorage.removeItem("cart");
        }

        // Sync wishlist
        if (localWishlist.length > 0) {
          for (const item of localWishlist) {
            try {
              await addToWishlist(item);
            } catch (error) {
              console.error("Error syncing wishlist item:", error);
            }
          }
          localStorage.removeItem("wishlist");
        }
      }
    };

    syncDataOnLogin();
  }, [isAuthenticated, user?.id]);

  // Debug function
  const debugState = () => {
    console.log("🛒 Cart Debug Info:");
    console.log("- User:", user);
    console.log("- Authenticated:", isAuthenticated());
    console.log("- Cart Items:", cartItems);
    console.log("- Wishlist Items:", wishlistItems);
    console.log("- Cart Total:", getCartTotal());
    console.log("- Cart Count:", getCartItemCount());
  };

  const value = {
    // State
    cartItems,
    wishlistItems,
    isLoading,
    isWishlistLoading,

    // Cart functions
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    moveToWishlist,

    // Wishlist functions
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    moveToCart,

    // Helper functions
    getCartTotal,
    getCartItemCount,
    isInCart,
    isInWishlist,

    // Utility
    fetchCartItems,
    fetchWishlistItems,
    debugState,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
