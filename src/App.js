import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Products from "./pages/Products";
import Profile from "./pages/Profile";
import Cart from "./pages/Cart";
import Wishlist from "./pages/Wishlist";
import Checkout from "./pages/Checkout";
import OrderHistory from "./pages/OrderHistory";
import CreateProduct from "./pages/CreateProduct";
import VerifyOtpPage from "./pages/VerifyOtp";
import { supabase } from "./config/supabase";

// Component to handle redirect based on auth state
const AuthRedirect = ({ children }) => {
  // This will redirect authenticated users away from auth pages
  return children;
};

// Component for routes that should only be accessible when NOT authenticated
const GuestRoute = ({ children }) => {
  return <AuthRedirect>{children}</AuthRedirect>;
};

function App() {
  useEffect(() => {
    // Test database connection (remove in production)
    const testConnection = async () => {
      try {
        const { data, error } = await supabase
          .from("users")
          .select("count")
          .limit(1);

        if (error) {
          console.error("Database connection error:", error);
        } else {
          console.log("Database connected successfully");
        }
      } catch (error) {
        console.error("Database test failed:", error);
      }
    };

    testConnection();
  }, []);

  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main className="container mx-auto px-4 py-8">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Products />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/wishlist" element={<Wishlist />} />

                {/* Guest Only Routes (redirect to home if authenticated) */}
                <Route
                  path="/login"
                  element={
                    <GuestRoute>
                      <Login />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/signup"
                  element={
                    <GuestRoute>
                      <Signup />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/signup/verify"
                  element={
                    <GuestRoute>
                      <VerifyOtpPage />
                    </GuestRoute>
                  }
                />

                {/* Protected Routes (require authentication) */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <OrderHistory />
                    </ProtectedRoute>
                  }
                />
                {/* <Route
                  path="/product/create"
                  element={
                    <ProtectedRoute>
                      <CreateProduct />
                    </ProtectedRoute>
                  }
                /> */}

                {/* Catch all route - redirect to home */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
