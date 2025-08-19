import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";

const Cart = () => {
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const { isAuthenticated } = useAuth();

  const {
    cartItems,
    updateCartQuantity,
    removeFromCart,
    moveToWishlist,
    clearCart,
    getCartTotal,
    isLoading,
    fetchCartItems,
  } = useCart();

  // Helper function to get product ID consistently
  const getProductId = (item) => {
    return item.product_id || item.id;
  };

  // Calculate totals
  const subtotal = getCartTotal();
  const totalSavings = cartItems.reduce((sum, item) => {
    const originalPrice = item.originalPrice || item.price;
    const currentPrice =
      typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
    const quantity = parseInt(item.quantity) || 0;
    return sum + (originalPrice - currentPrice) * quantity;
  }, 0);

  const shipping = subtotal > 0 ? (subtotal > 500 ? 0 : 29.99) : 0;
  const tax = subtotal * 0.18; // 8% tax
  const total = subtotal + shipping + tax;

  const inStockItems = cartItems.filter((item) => item.inStock !== false);
  const outOfStockItems = cartItems.filter((item) => item.inStock === false);

  const handleMoveToWishlist = async (item) => {
    try {
      setIsProcessing(true);
      const productId = getProductId(item);

      if (!productId) {
        throw new Error("Product ID not found");
      }

      const success = await moveToWishlist(productId);
      if (success) {
        console.log("Item moved to wishlist!");
      } else {
        throw new Error("Failed to move item to wishlist");
      }
    } catch (error) {
      console.error("Error moving to wishlist:", error);
      alert("Failed to move item to wishlist. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuantityChange = async (item, newQuantity) => {
    const quantity = parseInt(newQuantity);
    if (quantity >= 1) {
      try {
        setIsProcessing(true);
        const productId = getProductId(item);

        if (!productId) {
          throw new Error("Product ID not found");
        }

        await updateCartQuantity(productId, quantity);
      } catch (error) {
        console.error("Error updating quantity:", error);
        alert("Failed to update quantity. Please try again.");
        await fetchCartItems();
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleRemoveItem = async (item) => {
    try {
      setIsProcessing(true);
      const productId = getProductId(item);

      if (!productId) {
        throw new Error("Product ID not found");
      }

      console.log("🗑️ Removing item with product_id:", productId);
      await removeFromCart(productId);
    } catch (error) {
      console.error("Error removing item:", error);
      alert("Failed to remove item. Please try again.");
      await fetchCartItems();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (inStockItems.length > 0) {
      if (!isAuthenticated()) {
        alert("Please log in to proceed to checkout");
        navigate("/login");
        return;
      }
      navigate("/checkout");
    }
  };

  const handleClearCart = async () => {
    if (window.confirm("Are you sure you want to clear your cart?")) {
      try {
        setIsProcessing(true);
        await clearCart();
      } catch (error) {
        console.error("Error clearing cart:", error);
        alert("Failed to clear cart. Please try again.");
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const formatPrice = (price) => {
    const numPrice = typeof price === "number" ? price : parseFloat(price) || 0;
    return numPrice.toFixed(2);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center min-h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading your cart...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
          {cartItems.length > 0 && (
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {cartItems.reduce(
                  (sum, item) => sum + (parseInt(item.quantity) || 0),
                  0
                )}{" "}
                items
              </span>
              {!isAuthenticated() && (
                <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-3 py-1 rounded-md text-sm">
                  ⚠️ Cart data is stored locally. Log in to sync across devices.
                </div>
              )}
            </div>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🛒</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Your cart is empty
            </h2>
            <p className="text-gray-600 mb-8">
              Looks like you haven't added any items to your cart yet.
            </p>
            <Link to="/products" className="btn-primary">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              {/* In Stock Items */}
              {inStockItems.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Items in Stock ({inStockItems.length})
                  </h2>
                  <div className="space-y-4">
                    {inStockItems.map((item) => (
                      <div
                        key={`${getProductId(item)}-${
                          item.cart_item_id || "local"
                        }`}
                        className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                      >
                        <img
                          src={
                            item.image_url ||
                            item.image ||
                            "/api/placeholder/80/80"
                          }
                          alt={item.name}
                          className="w-20 h-20 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.src = "/api/placeholder/80/80";
                          }}
                        />
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">
                            {item.name}
                          </h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-lg font-bold text-primary-600">
                              ₹{formatPrice(item.price)}
                            </span>
                            {item.originalPrice &&
                              item.originalPrice > item.price && (
                                <span className="text-sm text-gray-500 line-through">
                                  ₹{formatPrice(item.originalPrice)}
                                </span>
                              )}
                          </div>
                          {item.category && (
                            <span className="text-xs text-gray-500 capitalize">
                              {item.category}
                            </span>
                          )}
                          {item.cart_item_id && (
                            <span className="text-xs text-green-600">
                              ✅ Synced
                            </span>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() =>
                              handleQuantityChange(
                                item,
                                (parseInt(item.quantity) || 1) - 1
                              )
                            }
                            disabled={
                              isProcessing ||
                              (parseInt(item.quantity) || 1) <= 1
                            }
                            className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={parseInt(item.quantity) || 1}
                            onChange={(e) =>
                              handleQuantityChange(item, e.target.value)
                            }
                            disabled={isProcessing}
                            className="w-16 text-center font-medium border border-gray-300 rounded px-2 py-1 disabled:bg-gray-100"
                          />
                          <button
                            onClick={() =>
                              handleQuantityChange(
                                item,
                                (parseInt(item.quantity) || 1) + 1
                              )
                            }
                            disabled={isProcessing}
                            className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>

                        {/* Item Total and Actions */}
                        <div className="text-right">
                          <div className="font-bold text-gray-900">
                            ₹
                            {formatPrice(
                              (parseFloat(item.price) || 0) *
                                (parseInt(item.quantity) || 1)
                            )}
                          </div>
                          <div className="flex flex-col space-y-1 mt-2">
                            <button
                              onClick={() => handleMoveToWishlist(item)}
                              disabled={isProcessing}
                              className="text-xs text-primary-600 hover:text-primary-700 transition-colors disabled:opacity-50"
                            >
                              Move to Wishlist
                            </button>
                            <button
                              onClick={() => handleRemoveItem(item)}
                              disabled={isProcessing}
                              className="text-xs text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                            >
                              {isProcessing ? "Removing..." : "Remove"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Out of Stock Items */}
              {outOfStockItems.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Out of Stock Items ({outOfStockItems.length})
                  </h2>
                  <div className="space-y-4">
                    {outOfStockItems.map((item) => (
                      <div
                        key={`${getProductId(item)}-${
                          item.cart_item_id || "local"
                        }-oos`}
                        className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg bg-gray-50"
                      >
                        <img
                          src={
                            item.image_url ||
                            item.image ||
                            "/api/placeholder/80/80"
                          }
                          alt={item.name}
                          className="w-20 h-20 object-cover rounded-lg opacity-50"
                          onError={(e) => {
                            e.target.src = "/api/placeholder/80/80";
                          }}
                        />
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">
                            {item.name}
                          </h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-lg font-bold text-gray-400">
                              ₹{formatPrice(item.price)}
                            </span>
                            <span className="text-sm text-red-600 font-medium">
                              Out of Stock
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-gray-400">
                            ₹
                            {formatPrice(
                              (parseFloat(item.price) || 0) *
                                (parseInt(item.quantity) || 1)
                            )}
                          </div>
                          <div className="flex flex-col space-y-1 mt-2">
                            <button
                              onClick={() => handleMoveToWishlist(item)}
                              disabled={isProcessing}
                              className="text-xs text-primary-600 hover:text-primary-700 transition-colors disabled:opacity-50"
                            >
                              Move to Wishlist
                            </button>
                            <button
                              onClick={() => handleRemoveItem(item)}
                              disabled={isProcessing}
                              className="text-xs text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cart Actions */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                  <button
                    onClick={handleClearCart}
                    disabled={isProcessing}
                    className="btn-secondary px-6 py-2 disabled:opacity-50"
                  >
                    {isProcessing ? "Clearing..." : "Clear Cart"}
                  </button>
                  <Link to="/products" className="btn-secondary px-6 py-2">
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm p-6 sticky top-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Order Summary
                </h2>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span>
                      Subtotal (
                      {cartItems.reduce(
                        (sum, item) => sum + (parseInt(item.quantity) || 0),
                        0
                      )}{" "}
                      items)
                    </span>
                    <span>₹{formatPrice(subtotal)}</span>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Total Savings</span>
                      <span>-₹{formatPrice(totalSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span>Shipping</span>
                    <span
                      className={
                        shipping === 0 ? "text-green-600 font-medium" : ""
                      }
                    >
                      {shipping === 0 ? "Free" : `₹${formatPrice(shipping)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax (18%)</span>
                    <span>₹{formatPrice(tax)}</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Total</span>
                      <span>₹{formatPrice(total)}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={handleProceedToCheckout}
                    disabled={inStockItems.length === 0 || isProcessing}
                    className="w-full btn-primary py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {inStockItems.length === 0
                      ? "No Items to Checkout"
                      : isProcessing
                      ? "Processing..."
                      : "Proceed to Checkout"}
                  </button>

                  <Link
                    to="/products"
                    className="w-full btn-secondary py-3 text-lg text-center block"
                  >
                    Continue Shopping
                  </Link>
                </div>

                {/* Authentication Notice */}
                {!isAuthenticated() && cartItems.length > 0 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      💡{" "}
                      <Link
                        to="/login"
                        className="underline hover:text-blue-900"
                      >
                        Log in
                      </Link>{" "}
                      to sync your cart across devices and proceed to checkout.
                    </p>
                  </div>
                )}

                {/* Savings Message */}
                {totalSavings > 0 && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      🎉 You're saving ₹{formatPrice(totalSavings)} on this
                      order!
                    </p>
                  </div>
                )}

                {/* Free Shipping Message */}
                {shipping > 0 && subtotal < 500 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      💡 Add ₹{formatPrice(500 - subtotal)} more to your cart
                      for FREE shipping!
                    </p>
                  </div>
                )}

                {/* Free Shipping Achieved */}
                {shipping === 0 && subtotal > 0 && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✅ Congratulations! You've earned FREE shipping!
                    </p>
                  </div>
                )}

                {/* Database Status */}
                {isAuthenticated() && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✅ Cart synced with your account
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
