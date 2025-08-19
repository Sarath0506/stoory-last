import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../config/supabase";

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Test Supabase connection
  const testConnection = async () => {
    setLoading(true);
    setError(null);
    try {
      // Test 1: Get products from database
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("*");

      console.log(productsData);

      // if (productsError) throw productsError;

      // // Test 2: Get user count
      // const { data: usersData, error: usersError } = await supabase
      //   .from('auth.users')
      //   .select('id')
      //   .limit(1);

      // setProducts(productsData || []);
      // console.log('✅ Supabase connection successful!');
      // console.log('📦 Products found:', productsData?.length || 0);
    } catch (err) {
      console.error("❌ Supabase connection failed:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Test connection when component mounts
    testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="text-center py-20 px-4">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          🎯 Welcome to <span className="text-primary-600">Stoory</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Your Ultimate Shopping Destination - Discover amazing products,
          seamless shopping experience, and unbeatable prices.
        </p>
        <div className="space-x-4">
          <Link to="/products" className="btn-primary text-lg px-8 py-3">
            Start Shopping
          </Link>
          <Link to="/signup" className="btn-secondary text-lg px-8 py-3">
            Join Now
          </Link>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Why Choose Stoory?
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl">🚀</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Fast Delivery
            </h3>
            <p className="text-gray-600">
              Get your orders delivered within 24-48 hours
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl">💎</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Best Prices
            </h3>
            <p className="text-gray-600">
              Guaranteed lowest prices with price match
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl">🛡️</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Safe Shopping
            </h3>
            <p className="text-gray-600">
              Secure payments and buyer protection
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-primary-600 text-white py-16">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Shopping?</h2>
          <p className="text-xl mb-8">Join thousands of satisfied customers</p>
          <Link
            to="/products"
            className="bg-white text-primary-600 font-semibold px-8 py-3 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Explore Products
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;
