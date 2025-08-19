import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../config/supabase";

const Products = () => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [priceRange, setPriceRange] = useState([0, 1500]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successProduct, setSuccessProduct] = useState("");
  const [successAction, setSuccessAction] = useState("");
  const [connectionStatus, setConnectionStatus] = useState(
    "Testing connection..."
  );
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(new Set());

  const { addToCart, addToWishlist, isInCart, isInWishlist, getCartItemCount } =
    useCart();
  const { isAuthenticated } = useAuth();

  const categories = [
    { id: "all", name: "All Products" },
    { id: "electronics", name: "Electronics" },
    { id: "clothing", name: "Clothing" },
    { id: "home", name: "Home & Garden" },
  ];

  // Test Supabase connection and fetch products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setConnectionStatus("Connecting to database...");

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("*");

      if (productsError) {
        throw productsError;
      }

      setProducts(productsData || []);
      setConnectionStatus(
        `✅ Connected! Found ${productsData?.length || 0} products`
      );
    } catch (error) {
      console.error("❌ Supabase connection failed:", error);
      setConnectionStatus("❌ Connection failed. Using offline mode.");
      setProducts([]); // Set empty array if connection fails
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Show success message
  const showSuccess = (productName, action) => {
    setSuccessProduct(productName);
    setSuccessAction(action);
    setShowSuccessMessage(true);

    setTimeout(() => {
      setShowSuccessMessage(false);
      setSuccessProduct("");
      setSuccessAction("");
    }, 3000);
  };

  // Enhanced add to cart functionality with loading state
  const handleAddToCart = async (product) => {
    console.log("🛒 Handle Add to Cart called with:", product);

    // Validate product data
    if (!product) {
      console.error("❌ Product is null/undefined");
      alert("Error: Invalid product data");
      return;
    }

    const productId = product.product_id || product.product_id;
    if (!productId) {
      console.error("❌ Product missing ID:", product);
      alert("Error: Product is missing an ID");
      return;
    }

    if (!product.name) {
      console.error("❌ Product missing name:", product);
      alert("Error: Product is missing a name");
      return;
    }

    if (
      product.price === undefined ||
      product.price === null ||
      isNaN(product.price)
    ) {
      console.error("❌ Product has invalid price:", product.price, product);
      alert("Error: Product has an invalid price");
      return;
    }

    // Check if already in cart
    if (isInCart(productId)) {
      alert("This item is already in your cart!");
      return;
    }

    try {
      console.log("✅ Product validation passed, adding to cart...");

      // Set loading state for this specific product
      setAddingToCart((prev) => new Set([...prev, productId]));

      await addToCart(product);

      showSuccess(product.name, "added to cart");
      console.log("✅ Successfully added to cart");
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      console.error("🔍 Product data:", product);

      // Show user-friendly error message
      if (error.message.includes("authentication")) {
        alert(
          "Please log in to add items to your cart, or continue as a guest with local storage."
        );
      } else if (error.message.includes("network")) {
        alert("Network error. Please check your connection and try again.");
      } else {
        alert(`Failed to add item to cart: ${error.message}`);
      }
    } finally {
      // Remove loading state for this product
      setAddingToCart((prev) => {
        const newSet = new Set([...prev]);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  // Enhanced add to wishlist functionality
  const handleAddToWishlist = async (product) => {
    console.log("❤️ Handle Add to Wishlist called with:", product);

    // Validate product data
    if (!product) {
      console.error("❌ Product is null/undefined");
      alert("Error: Invalid product data");
      return;
    }

    const productId = product.product_id || product.product_id;
    if (!productId) {
      console.error("❌ Product missing ID:", product);
      alert("Error: Product is missing an ID");
      return;
    }

    try {
      if (isInWishlist(productId)) {
        alert("This item is already in your wishlist!");
        return;
      }

      console.log("✅ Product validation passed, adding to wishlist...");
      addToWishlist(product);

      showSuccess(product.name, "added to wishlist");
    } catch (error) {
      console.error("❌ Error adding to wishlist:", error);
      console.error("🔍 Product data:", product);
      alert(`Failed to add item to wishlist: ${error.message}`);
    }
  };

  // Filter and sort products
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "all" || product.category === selectedCategory;
    const matchesPrice =
      product.price >= priceRange[0] && product.price <= priceRange[1];
    const matchesSearch =
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesPrice && matchesSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      default:
        return a.name?.localeCompare(b.name) || 0;
    }
  });

  // Clear all filters
  const clearFilters = () => {
    setSelectedCategory("all");
    setPriceRange([0, 1500]);
    setSearchTerm("");
    setSortBy("name");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Success Message */}
      {showSuccessMessage && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce">
          <div className="flex items-center space-x-2">
            <span>✅</span>
            <span>
              {successProduct} {successAction}!
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Our Products</h1>
        <p className="text-xl text-gray-600">
          Discover amazing products for every need
        </p>
      </div>

      {/* Search Bar */}
      <div className="w-full max-w-md mx-auto">
        <div className="relative">
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Filters and Sorting */}
      <div className="flex flex-col space-y-4">
        {/* Filter Toggle and Sort */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn-secondary flex items-center space-x-2 w-full sm:w-auto justify-center"
          >
            <span>🔍</span>
            <span>{showFilters ? "Hide" : "Show"} Filters</span>
          </button>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-center">
            <label className="text-sm font-medium text-gray-700">
              Sort by:
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="name">Name</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Rating</option>
            </select>
          </div>
        </div>

        {/* Category Buttons */}
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-3 py-2 rounded-lg font-medium transition-colors text-sm ${
                selectedCategory === category.id
                  ? "bg-primary-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Advanced Filters
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Price Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price Range: ₹{priceRange[0]} - ₹{priceRange[1]}
              </label>
              <div className="space-y-2">
                <input
                  type="range"
                  min="0"
                  max="1500"
                  value={priceRange[1]}
                  onChange={(e) =>
                    setPriceRange([priceRange[0], parseInt(e.target.value)])
                  }
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-gray-500">
                  <span>₹0</span>
                  <span>₹1500</span>
                </div>
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Options */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="name">Name (A-Z)</option>
                <option value="price-low">Price (Low to High)</option>
                <option value="price-high">Price (High to Low)</option>
                <option value="rating">Rating (High to Low)</option>
              </select>
            </div>
          </div>

          {/* Clear Filters */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button onClick={clearFilters} className="btn-secondary">
              Clear All Filters
            </button>
          </div>
        </div>
      )}

      {/* Results Counter */}
      <div className="text-center py-4">
        <p className="text-gray-600">
          Showing{" "}
          <span className="font-semibold text-primary-600">
            {sortedProducts.length}
          </span>{" "}
          of <span className="font-semibold">{products.length}</span> products
        </p>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        {sortedProducts.map((product) => {
          const productId = product.product_id || product.product_id;
          const isAddingToCart = addingToCart.has(productId);
          const inCart = isInCart(productId);

          return (
            <div
              key={productId}
              className="card hover:shadow-lg transition-shadow duration-300"
            >
              {/* Product Image */}
              <div className="relative mb-4">
                <img
                  src={product?.image_url || "/api/placeholder/300/300"}
                  alt={product.name}
                  className="w-full h-40 sm:h-48 object-cover rounded-lg"
                  onError={(e) => {
                    e.target.src = "/api/placeholder/300/300";
                  }}
                />
                <div className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-md">
                  <button
                    onClick={() => handleAddToWishlist(product)}
                    className={`w-5 h-5 transition-colors ${
                      isInWishlist(productId)
                        ? "text-red-500"
                        : "text-gray-400 hover:text-red-500"
                    }`}
                    aria-label="Add to wishlist"
                  >
                    <svg
                      fill={isInWishlist(productId) ? "currentColor" : "none"}
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                      />
                    </svg>
                  </button>
                </div>

                {/* Stock Status */}
                {product.in_stock === false && (
                  <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                    Out of Stock
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  {product.name}
                </h3>

                {/* Rating */}
                {product.rating && (
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <svg
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.floor(product.rating)
                              ? "text-yellow-400"
                              : "text-gray-300"
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    {product.reviews && (
                      <span className="text-sm text-gray-600">
                        ({product.reviews})
                      </span>
                    )}
                  </div>
                )}

                {/* Price */}
                <div className="text-2xl font-bold text-primary-600">
                  ₹{product.price?.toFixed(2) || "0.00"}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={
                      inCart || isAddingToCart || product.in_stock === false
                    }
                    className={`w-full sm:flex-1 py-2 px-4 rounded-lg font-medium transition-colors text-sm relative ${
                      product.in_stock === false
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : inCart
                        ? "bg-green-500 text-white cursor-not-allowed"
                        : isAddingToCart
                        ? "bg-primary-400 text-white cursor-not-allowed"
                        : "btn-primary hover:bg-primary-700"
                    }`}
                  >
                    {isAddingToCart ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Adding...
                      </div>
                    ) : product.in_stock === false ? (
                      "Out of Stock"
                    ) : inCart ? (
                      "✓ In Cart"
                    ) : (
                      "Add to Cart"
                    )}
                  </button>

                  <button
                    onClick={() => handleAddToWishlist(product)}
                    className={`w-full sm:w-auto px-4 py-2 border rounded-lg transition-colors text-sm ${
                      isInWishlist(productId)
                        ? "border-red-500 text-red-500 bg-red-50"
                        : "border-primary-600 text-primary-600 hover:bg-primary-50"
                    }`}
                    aria-label="Add to wishlist"
                  >
                    <svg
                      className="w-5 h-5 mx-auto sm:mx-0"
                      fill={isInWishlist(productId) ? "currentColor" : "none"}
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {sortedProducts.length === 0 && !loading && (
        <div className="text-center py-12">
          <svg
            className="w-16 h-16 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No products found
          </h3>
          <p className="text-gray-600">
            Try adjusting your filters or search criteria.
          </p>
          <button onClick={clearFilters} className="mt-4 btn-primary">
            Clear Filters
          </button>
        </div>
      )}

      {/* Cart Summary */}
      {getCartItemCount() > 0 && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 bg-white rounded-lg shadow-lg p-4 border border-gray-200 z-40">
          <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <span className="text-sm font-medium text-gray-700 text-center sm:text-left">
              Cart: {getCartItemCount()} item
              {getCartItemCount() !== 1 ? "s" : ""}
            </span>
            <div className="flex space-x-2 w-full sm:w-auto">
              <Link
                to="/cart"
                className="btn-primary text-sm py-2 px-4 flex-1 sm:flex-none text-center"
              >
                View Cart
              </Link>
              {!isAuthenticated() && (
                <Link
                  to="/login"
                  className="btn-secondary text-sm py-2 px-4 flex-1 sm:flex-none text-center"
                >
                  Login to Sync
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
