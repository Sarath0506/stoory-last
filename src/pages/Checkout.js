import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../config/supabase";

const Checkout = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const {
    cartItems,
    clearCart,
    getCartTotal,
    isLoading: cartLoading,
  } = useCart();

  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");

  // Form states
  const [shippingInfo, setShippingInfo] = useState({
    firstName: "",
    lastName: "",
    email: user?.email || "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "India",
  });

  const [paymentInfo, setPaymentInfo] = useState({
    cardNumber: "",
    cardName: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
  });

  const [billingAddress, setBillingAddress] = useState({
    sameAsShipping: true,
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "India",
  });

  const [saveAddress, setSaveAddress] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    if (cartItems.length === 0 && !cartLoading) {
      navigate("/cart");
      return;
    }
  }, [isAuthenticated, cartItems, cartLoading, navigate]);

  // Fetch saved addresses
  useEffect(() => {
    const fetchSavedAddresses = async () => {
      if (!user?.id) return;

      try {
        setIsLoadingAddresses(true);
        const { data, error } = await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setSavedAddresses(data || []);

        // If user has addresses, optionally select the most recent one
        if (data && data.length > 0) {
          const mostRecent = data[0];
          setSelectedAddressId(mostRecent.id);
          setShippingInfo({
            firstName: mostRecent.first_name || "",
            lastName: mostRecent.last_name || "",
            email: mostRecent.email || user?.email || "",
            phone: mostRecent.phone || "",
            address: mostRecent.address || "",
            city: mostRecent.city || "",
            state: mostRecent.state || "",
            zipCode: mostRecent.zip_code || "",
            country: mostRecent.country || "India",
          });
        }
      } catch (error) {
        console.error("Error fetching addresses:", error);
      } finally {
        setIsLoadingAddresses(false);
      }
    };

    fetchSavedAddresses();
  }, [user?.id]);

  // Calculate totals
  const subtotal = getCartTotal();
  const totalSavings = cartItems.reduce((sum, item) => {
    const originalPrice = item.originalPrice || item.price;
    const currentPrice =
      typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
    const quantity = parseInt(item.quantity) || 0;
    return sum + (originalPrice - currentPrice) * quantity;
  }, 0);
  const shipping = subtotal > 500 ? 0 : 29.99;
  const tax = subtotal * 0.18; // 18% GST for India
  const total = subtotal + shipping + tax;

  const handleShippingChange = (e) => {
    setShippingInfo({
      ...shippingInfo,
      [e.target.name]: e.target.value,
    });
    // Clear selected address when user manually edits
    if (selectedAddressId) {
      setSelectedAddressId("");
    }
  };

  const handleAddressSelect = (addressId) => {
    setSelectedAddressId(addressId);
    const selectedAddress = savedAddresses.find(
      (addr) => addr.id === addressId
    );
    if (selectedAddress) {
      setShippingInfo({
        firstName: selectedAddress.first_name || "",
        lastName: selectedAddress.last_name || "",
        email: selectedAddress.email || user?.email || "",
        phone: selectedAddress.phone || "",
        address: selectedAddress.address || "",
        city: selectedAddress.city || "",
        state: selectedAddress.state || "",
        zipCode: selectedAddress.zip_code || "",
        country: selectedAddress.country || "India",
      });
    }
  };

  const handlePaymentChange = (e) => {
    let value = e.target.value;

    // Format card number with spaces
    if (e.target.name === "cardNumber") {
      value = value
        .replace(/\D/g, "")
        .replace(/(\d{4})(?=\d)/g, "$1 ")
        .trim();
    }

    setPaymentInfo({
      ...paymentInfo,
      [e.target.name]: value,
    });
  };

  const handleBillingChange = (e) => {
    setBillingAddress({
      ...billingAddress,
      [e.target.name]: e.target.value,
    });
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return (
          shippingInfo.firstName &&
          shippingInfo.lastName &&
          shippingInfo.email &&
          shippingInfo.phone &&
          shippingInfo.address &&
          shippingInfo.city &&
          shippingInfo.state &&
          shippingInfo.zipCode
        );
      case 2:
        return (
          paymentInfo.cardNumber &&
          paymentInfo.cardName &&
          paymentInfo.expiryMonth &&
          paymentInfo.expiryYear &&
          paymentInfo.cvv
        );
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep) && currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      alert("Please fill in all required fields");
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const saveAddressToDb = async () => {
    if (!saveAddress || !user?.id) return null;

    try {
      const addressData = {
        user_id: user.id,
        first_name: shippingInfo.firstName,
        last_name: shippingInfo.lastName,
        email: shippingInfo.email,
        phone: shippingInfo.phone,
        address: shippingInfo.address,
        city: shippingInfo.city,
        state: shippingInfo.state,
        zip_code: shippingInfo.zipCode,
        country: shippingInfo.country,
      };

      const { data, error } = await supabase
        .from("addresses")
        .insert(addressData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error saving address:", error);
      return null;
    }
  };

  const placeOrder = async () => {
    if (!user?.id || cartItems.length === 0) {
      alert("Unable to place order. Please try again.");
      return;
    }

    setIsProcessing(true);

    try {
      // Save address if requested
      if (saveAddress && !selectedAddressId) {
        await saveAddressToDb();
      }

      // Create order
      const orderData = {
        user_id: user.id,
        total_amount: total,
        status: "pending",
      };

      const { data: orderResult, error: orderError } = await supabase
        .from("orders")
        .insert(orderData)
        .select()
        .single();

      if (orderError) throw orderError;

      const orderId = orderResult.order_id;

      // Create order items
      const orderItems = cartItems.map((item) => ({
        order_id: orderId,
        product_id: item.product_id,
        quantity: parseInt(item.quantity) || 1,
        price:
          typeof item.price === "number"
            ? item.price
            : parseFloat(item.price) || 0,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Clear cart after successful order
      await clearCart();

      // Show success message
      alert(`Order placed successfully! Order ID: ${orderId}`);

      // Navigate to orders page
      navigate("/profile?tab=orders");
    } catch (error) {
      console.error("Error placing order:", error);
      alert("Failed to place order. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatPrice = (price) => {
    const numPrice = typeof price === "number" ? price : parseFloat(price) || 0;
    return numPrice.toFixed(2);
  };

  const steps = [
    { number: 1, title: "Shipping Information", icon: "📦" },
    { number: 2, title: "Payment Method", icon: "💳" },
    { number: 3, title: "Review & Place Order", icon: "✅" },
  ];

  // Show loading state
  if (cartLoading || isLoadingAddresses) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center min-h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading checkout...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Redirect if cart is empty
  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Your cart is empty
            </h2>
            <p className="text-gray-600 mb-8">
              Add some items to your cart before proceeding to checkout.
            </p>
            <button
              onClick={() => navigate("/products")}
              className="btn-primary"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

        {/* Progress Steps */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    currentStep >= step.number
                      ? "border-primary-500 bg-primary-500 text-white"
                      : "border-gray-300 text-gray-500"
                  }`}
                >
                  {currentStep > step.number ? "✓" : step.icon}
                </div>
                <div className="ml-3">
                  <p
                    className={`text-sm font-medium ${
                      currentStep >= step.number
                        ? "text-primary-600"
                        : "text-gray-500"
                    }`}
                  >
                    {step.title}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-16 h-0.5 mx-4 ${
                      currentStep > step.number
                        ? "bg-primary-500"
                        : "bg-gray-300"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Shipping Information */}
            {currentStep === 1 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Shipping Information
                </h2>

                {/* Saved Addresses */}
                {savedAddresses.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      Choose from saved addresses
                    </h3>
                    <div className="space-y-3">
                      {savedAddresses.map((address) => (
                        <div
                          key={address.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedAddressId === address.id
                              ? "border-primary-500 bg-primary-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                          onClick={() => handleAddressSelect(address.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-gray-900">
                                {address.first_name} {address.last_name}
                              </p>
                              <p className="text-sm text-gray-600">
                                {address.address}, {address.city},{" "}
                                {address.state} {address.zip_code}
                              </p>
                              <p className="text-sm text-gray-600">
                                {address.phone}
                              </p>
                            </div>
                            <input
                              type="radio"
                              checked={selectedAddressId === address.id}
                              onChange={() => handleAddressSelect(address.id)}
                              className="h-4 w-4 text-primary-600"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={() => {
                          setSelectedAddressId("");
                          setShippingInfo({
                            firstName: "",
                            lastName: "",
                            email: user?.email || "",
                            phone: "",
                            address: "",
                            city: "",
                            state: "",
                            zipCode: "",
                            country: "India",
                          });
                        }}
                        className="text-sm text-primary-600 hover:text-primary-700"
                      >
                        + Add new address
                      </button>
                    </div>
                  </div>
                )}

                {/* Address Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={shippingInfo.firstName}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={shippingInfo.lastName}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={shippingInfo.email}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={shippingInfo.phone}
                      onChange={handleShippingChange}
                      className="input-field"
                      placeholder="+91 9876543210"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address *
                    </label>
                    <input
                      type="text"
                      name="address"
                      value={shippingInfo.address}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={shippingInfo.city}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={shippingInfo.state}
                      onChange={handleShippingChange}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      name="zipCode"
                      value={shippingInfo.zipCode}
                      onChange={handleShippingChange}
                      className="input-field"
                      maxLength="6"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country *
                    </label>
                    <select
                      name="country"
                      value={shippingInfo.country}
                      onChange={handleShippingChange}
                      className="input-field"
                    >
                      <option value="India">India</option>
                      <option value="United States">United States</option>
                      <option value="Canada">Canada</option>
                      <option value="United Kingdom">United Kingdom</option>
                    </select>
                  </div>
                </div>

                {/* Save Address Option */}
                {!selectedAddressId && (
                  <div className="mt-6">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="saveAddress"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label
                        htmlFor="saveAddress"
                        className="ml-2 block text-sm text-gray-900"
                      >
                        Save this address for future orders
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Payment Method */}
            {currentStep === 2 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Payment Method
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Card Number *
                    </label>
                    <input
                      type="text"
                      name="cardNumber"
                      value={paymentInfo.cardNumber}
                      onChange={handlePaymentChange}
                      className="input-field"
                      placeholder="1234 5678 9012 3456"
                      maxLength="19"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cardholder Name *
                    </label>
                    <input
                      type="text"
                      name="cardName"
                      value={paymentInfo.cardName}
                      onChange={handlePaymentChange}
                      className="input-field"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Month *
                      </label>
                      <select
                        name="expiryMonth"
                        value={paymentInfo.expiryMonth}
                        onChange={handlePaymentChange}
                        className="input-field"
                        required
                      >
                        <option value="">Month</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(
                          (month) => (
                            <option
                              key={month}
                              value={month.toString().padStart(2, "0")}
                            >
                              {month.toString().padStart(2, "0")}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Year *
                      </label>
                      <select
                        name="expiryYear"
                        value={paymentInfo.expiryYear}
                        onChange={handlePaymentChange}
                        className="input-field"
                        required
                      >
                        <option value="">Year</option>
                        {Array.from(
                          { length: 10 },
                          (_, i) => new Date().getFullYear() + i
                        ).map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CVV *
                      </label>
                      <input
                        type="text"
                        name="cvv"
                        value={paymentInfo.cvv}
                        onChange={handlePaymentChange}
                        className="input-field"
                        placeholder="123"
                        maxLength="4"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Billing Address */}
                <div className="mt-8">
                  <div className="flex items-center mb-4">
                    <input
                      type="checkbox"
                      id="sameAsShipping"
                      checked={billingAddress.sameAsShipping}
                      onChange={(e) =>
                        setBillingAddress({
                          ...billingAddress,
                          sameAsShipping: e.target.checked,
                        })
                      }
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="sameAsShipping"
                      className="ml-2 block text-sm text-gray-900"
                    >
                      Billing address same as shipping address
                    </label>
                  </div>

                  {!billingAddress.sameAsShipping && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Billing Address
                        </label>
                        <input
                          type="text"
                          name="address"
                          value={billingAddress.address}
                          onChange={handleBillingChange}
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          City
                        </label>
                        <input
                          type="text"
                          name="city"
                          value={billingAddress.city}
                          onChange={handleBillingChange}
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          State
                        </label>
                        <input
                          type="text"
                          name="state"
                          value={billingAddress.state}
                          onChange={handleBillingChange}
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          PIN Code
                        </label>
                        <input
                          type="text"
                          name="zipCode"
                          value={billingAddress.zipCode}
                          onChange={handleBillingChange}
                          className="input-field"
                          required
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Review & Place Order */}
            {currentStep === 3 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Review Your Order
                </h2>

                {/* Order Items */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Order Items
                  </h3>
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div
                        key={`${item.product_id}-review`}
                        className="flex items-center space-x-4 p-3 border border-gray-200 rounded-lg"
                      >
                        <img
                          src={
                            item.image_url ||
                            item.image ||
                            "/api/placeholder/80/80"
                          }
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.src = "/api/placeholder/80/80";
                          }}
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">
                            {item.name}
                          </h4>
                          <p className="text-sm text-gray-600">
                            Qty: {item.quantity}
                          </p>
                          {item.category && (
                            <p className="text-xs text-gray-500 capitalize">
                              {item.category}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">
                            ₹
                            {formatPrice(
                              (parseFloat(item.price) || 0) *
                                (parseInt(item.quantity) || 1)
                            )}
                          </p>
                          {item.originalPrice &&
                            item.originalPrice > item.price && (
                              <p className="text-sm text-green-600">
                                Save ₹
                                {formatPrice(
                                  (item.originalPrice - item.price) *
                                    item.quantity
                                )}
                              </p>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Shipping Information */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Shipping Information
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-900">
                      {shippingInfo.firstName} {shippingInfo.lastName}
                    </p>
                    <p className="text-gray-600">{shippingInfo.email}</p>
                    <p className="text-gray-600">{shippingInfo.phone}</p>
                    <p className="text-gray-600">
                      {shippingInfo.address}, {shippingInfo.city},{" "}
                      {shippingInfo.state} {shippingInfo.zipCode}
                    </p>
                    <p className="text-gray-600">{shippingInfo.country}</p>
                  </div>
                </div>

                {/* Payment Information */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Payment Information
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-900">
                      Card ending in{" "}
                      {paymentInfo.cardNumber.replace(/\s/g, "").slice(-4)}
                    </p>
                    <p className="text-gray-600">{paymentInfo.cardName}</p>
                    <p className="text-gray-600">
                      Expires: {paymentInfo.expiryMonth}/
                      {paymentInfo.expiryYear}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8">
              {currentStep > 1 && (
                <button
                  onClick={prevStep}
                  disabled={isProcessing}
                  className="btn-secondary disabled:opacity-50"
                >
                  Previous
                </button>
              )}

              {currentStep < 3 ? (
                <button
                  onClick={nextStep}
                  disabled={isProcessing}
                  className="btn-primary ml-auto disabled:opacity-50"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={placeOrder}
                  disabled={isProcessing}
                  className="btn-primary ml-auto disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing
                    ? "Processing..."
                    : `Place Order ₹${formatPrice(total)}`}
                </button>
              )}
            </div>
          </div>

          {/* Order Summary Sidebar */}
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
                  <span>Tax (GST 18%)</span>
                  <span>₹{formatPrice(tax)}</span>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total</span>
                    <span>₹{formatPrice(total)}</span>
                  </div>
                </div>
              </div>

              {/* Cart Items Preview */}
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-900 mb-3">
                  Items in your cart
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cartItems.map((item) => (
                    <div
                      key={`${item.product_id}-summary`}
                      className="flex items-center space-x-3 text-sm"
                    >
                      <img
                        src={
                          item.image_url ||
                          item.image ||
                          "/api/placeholder/40/40"
                        }
                        alt={item.name}
                        className="w-10 h-10 object-cover rounded"
                        onError={(e) => {
                          e.target.src = "/api/placeholder/40/40";
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-gray-900 truncate">{item.name}</p>
                        <p className="text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <span className="text-gray-900 font-medium">
                        ₹
                        {formatPrice(
                          (parseFloat(item.price) || 0) *
                            (parseInt(item.quantity) || 1)
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {totalSavings > 0 && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    🎉 You're saving ₹{formatPrice(totalSavings)} on this order!
                  </p>
                </div>
              )}

              {/* Free Shipping Message */}
              {shipping > 0 && subtotal < 500 && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    💡 Add ₹{formatPrice(500 - subtotal)} more to your cart for
                    FREE shipping!
                  </p>
                </div>
              )}

              {/* Free Shipping Achieved */}
              {shipping === 0 && subtotal > 0 && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    ✅ Congratulations! You've earned FREE shipping!
                  </p>
                </div>
              )}

              <div className="text-xs text-gray-500">
                <p>
                  By placing your order, you agree to our Terms of Service and
                  Privacy Policy.
                </p>
                <p className="mt-2">
                  All prices are inclusive of applicable taxes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
