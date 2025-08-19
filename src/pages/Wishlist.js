import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';

const Wishlist = () => {
  const { 
    wishlistItems, 
    addToCart, 
    removeFromWishlist, 
    moveToCart, 
    clearWishlist 
  } = useCart();

  const handleAddToCart = (product) => {
    addToCart(product);
    alert(`${product.name} added to cart!`);
  };

  const handleMoveToCart = (productId) => {
    moveToCart(productId);
    alert('Item moved to cart!');
  };

  const handleShareWishlist = () => {
    const wishlistUrl = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: 'My Wishlist',
        url: wishlistUrl
      });
    } else {
      navigator.clipboard.writeText(wishlistUrl);
      alert('Wishlist link copied to clipboard!');
    }
  };

  const inStockItems = wishlistItems.filter(item => item.inStock !== false);
  const outOfStockItems = wishlistItems.filter(item => item.inStock === false);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Wishlist</h1>
            <p className="text-gray-600 mt-2">
              {wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''} in your wishlist
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleShareWishlist}
              className="btn-secondary flex items-center space-x-2"
            >
              <span>📤</span>
              <span>Share</span>
            </button>
            <Link to="/products" className="btn-primary">
              Continue Shopping
            </Link>
          </div>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💝</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Your wishlist is empty</h2>
            <p className="text-gray-600 mb-8">Start adding items you love to your wishlist!</p>
            <Link to="/products" className="btn-primary">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* In Stock Items */}
            {inStockItems.length > 0 && (
              <div className="lg:col-span-2">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Items</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {inStockItems.map((item) => (
                    <div key={item.id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                      <div className="relative">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-48 object-cover"
                        />
                        <button
                          onClick={() => removeFromWishlist(item.id)}
                          className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-red-50 text-red-600 transition-colors"
                        >
                          ❌
                        </button>
                        {item.originalPrice && item.originalPrice > item.price && (
                          <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                            {Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% OFF
                          </div>
                        )}
                      </div>
                      
                      <div className="p-4">
                        <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">{item.name}</h3>
                        
                        <div className="flex items-center space-x-2 mb-2">
                          <div className="flex items-center">
                            <span className="text-yellow-400">⭐</span>
                            <span className="text-sm text-gray-600 ml-1">{item.rating}</span>
                          </div>
                          <span className="text-sm text-gray-400">({item.reviews} reviews)</span>
                        </div>
                        
                        <div className="flex items-center space-x-2 mb-3">
                          <span className="text-lg font-bold text-primary-600">₹{item.price}</span>
                          {item.originalPrice && item.originalPrice > item.price && (
                            <span className="text-sm text-gray-500 line-through">₹{item.originalPrice}</span>
                          )}
                        </div>
                        
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleMoveToCart(item.id)}
                            className="flex-1 btn-primary py-2"
                          >
                            Move to Cart
                          </button>
                          <button
                            onClick={() => handleAddToCart(item)}
                            className="flex-1 btn-secondary py-2"
                          >
                            Buy Now
                          </button>
                        </div>
                        
                        <p className="text-xs text-gray-500 mt-2">
                          Added on {new Date(item.addedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Out of Stock Items */}
            {outOfStockItems.length > 0 && (
              <div className="lg:col-span-2">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Out of Stock Items</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {outOfStockItems.map((item) => (
                    <div key={item.id} className="bg-white rounded-lg shadow-sm overflow-hidden opacity-75">
                      <div className="relative">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-48 object-cover"
                        />
                        <button
                          onClick={() => removeFromWishlist(item.id)}
                          className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-red-50 text-red-600 transition-colors"
                        >
                          ❌
                        </button>
                        <div className="absolute inset-0 bg-gray-900 bg-opacity-20 flex items-center justify-center">
                          <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                            Out of Stock
                          </span>
                        </div>
                      </div>
                      
                      <div className="p-4">
                        <h3 className="font-medium text-gray-900 mb-2">{item.name}</h3>
                        
                        <div className="flex items-center space-x-2 mb-2">
                          <div className="flex items-center">
                            <span className="text-yellow-400">⭐</span>
                            <span className="text-sm text-gray-600 ml-1">{item.rating}</span>
                          </div>
                          <span className="text-sm text-gray-400">({item.reviews} reviews)</span>
                        </div>
                        
                        <div className="flex items-center space-x-2 mb-3">
                          <span className="text-lg font-bold text-gray-400">₹{item.price}</span>
                          {item.originalPrice && item.originalPrice > item.price && (
                            <span className="text-sm text-gray-500 line-through">₹{item.originalPrice}</span>
                          )}
                        </div>
                        
                        <button
                          disabled
                          className="w-full btn-secondary py-2 opacity-50 cursor-not-allowed"
                        >
                          Notify When Available
                        </button>
                        
                        <p className="text-xs text-gray-500 mt-2">
                          Added on {new Date(item.addedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Actions */}
        {wishlistItems.length > 0 && (
          <div className="mt-12 bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => {
                  const allInStock = inStockItems.map(item => item.id);
                  allInStock.forEach(id => moveToCart(id));
                }}
                disabled={inStockItems.length === 0}
                className="btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Move All Available to Cart ({inStockItems.length})
              </button>
              
              <button
                onClick={clearWishlist}
                className="btn-secondary py-3 transition-colors"
              >
                Clear Wishlist
              </button>
              
              <Link to="/cart" className="btn-secondary py-3 text-center block">
                View Cart
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;


