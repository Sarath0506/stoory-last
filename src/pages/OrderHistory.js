import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../config/supabase";

const OrderHistory = () => {
  const { user } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch orders from Supabase
  const fetchOrders = async () => {
    if (!user?.id) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (
            order_item_id,
            quantity,
            price,
            products (
              product_id,
              name,
              image_url,
              price
            )
          )
        `
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error);
        setError("Failed to load orders. Please try again.");
      } else {
        setOrders(data || []);
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Cancel order
  const cancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("orders")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Error cancelling order:", error);
        alert("Failed to cancel order. Please try again.");
      } else {
        alert("Order cancelled successfully!");
        fetchOrders(); // Refresh orders
      }
    } catch (err) {
      console.error("Error cancelling order:", err);
      alert("Failed to cancel order. Please try again.");
    }
  };

  // Reorder function
  const reorder = async (order) => {
    try {
      // Add items to cart (assuming you have a cart context/function)
      const cartItems = order.order_items.map((item) => ({
        productId: item.products.id,
        quantity: item.quantity,
        price: item.products.price,
      }));

      // You would implement your add to cart logic here
      console.log("Adding items to cart:", cartItems);
      alert("Items added to cart successfully!");
    } catch (err) {
      console.error("Error reordering:", err);
      alert("Failed to reorder. Please try again.");
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchOrders();
    }
  }, [user]);

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "delivered":
        return "text-green-600 bg-green-100";
      case "shipped":
      case "in_transit":
        return "text-blue-600 bg-blue-100";
      case "processing":
      case "confirmed":
        return "text-yellow-600 bg-yellow-100";
      case "cancelled":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "delivered":
        return "✅";
      case "shipped":
      case "in_transit":
        return "🚚";
      case "processing":
      case "confirmed":
        return "⏳";
      case "cancelled":
        return "❌";
      default:
        return "📦";
    }
  };

  const formatStatus = (status) => {
    if (!status) return "Unknown";
    return status.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getDeliveryStatus = (order) => {
    const status = order.status?.toLowerCase();

    if (status === "delivered" && order.delivered_at) {
      return `Delivered on ${formatDate(order.delivered_at)}`;
    } else if (status === "shipped" || status === "in_transit") {
      if (order.estimated_delivery_date) {
        return `Estimated delivery: ${formatDate(
          order.estimated_delivery_date
        )}`;
      }
      return "In transit";
    } else if (status === "processing" || status === "confirmed") {
      if (order.estimated_delivery_date) {
        return `Estimated delivery: ${formatDate(
          order.estimated_delivery_date
        )}`;
      }
      return "Processing your order";
    } else if (status === "cancelled") {
      return "Order cancelled";
    }
    return "Status unknown";
  };

  const calculateOrderTotal = (order) => {
    if (order.total_amount) return order.total_amount;

    return (
      order.order_items?.reduce((total, item) => {
        return total + item.price * item.quantity;
      }, 0) || 0
    );
  };

  const getPaymentMethodDisplay = (order) => {
    if (order.payment_methods) {
      const pm = order.payment_methods;
      return `${pm.card_brand || pm.type} ending in ${pm.last_four_digits}`;
    }
    return order.payment_method || "Payment method not specified";
  };

  // Filter orders based on status and search
  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      selectedStatus === "all" ||
      order.status?.toLowerCase() === selectedStatus.toLowerCase();

    const matchesSearch =
      order.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order?.id?.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.order_items?.some((item) =>
        item.products?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );

    return matchesStatus && matchesSearch;
  });

  const statusOptions = [
    { value: "all", label: "All Orders" },
    { value: "processing", label: "Processing" },
    { value: "confirmed", label: "Confirmed" },
    { value: "shipped", label: "Shipped" },
    { value: "in_transit", label: "In Transit" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  // Calculate order statistics
  const orderStats = {
    total: orders.length,
    delivered: orders.filter((o) => o.status?.toLowerCase() === "delivered")
      .length,
    active: orders.filter((o) =>
      ["processing", "confirmed", "shipped", "in_transit"].includes(
        o.status?.toLowerCase()
      )
    ).length,
    cancelled: orders.filter((o) => o.status?.toLowerCase() === "cancelled")
      .length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-center items-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading your orders...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center py-20">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Error Loading Orders
            </h2>
            <p className="text-gray-600 mb-8">{error}</p>
            <button onClick={fetchOrders} className="btn-primary">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Order History</h1>
          <Link to="/products" className="btn-primary">
            Continue Shopping
          </Link>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Orders
              </label>
              <input
                type="text"
                placeholder="Search by order ID or product name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="input-field"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              {orders.length === 0 ? "No orders yet" : "No orders found"}
            </h2>
            <p className="text-gray-600 mb-8">
              {searchTerm || selectedStatus !== "all"
                ? "Try adjusting your search or filters"
                : "Start shopping to see your orders here!"}
            </p>
            <Link to="/products" className="btn-primary">
              {orders.length === 0 ? "Start Shopping" : "Continue Shopping"}
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-lg shadow-sm overflow-hidden"
              >
                {/* Order Header */}
                <div className="p-6 border-b border-gray-200">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center space-x-4 mb-4 md:mb-0">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${
                          order.status?.toLowerCase() === "delivered"
                            ? "bg-green-100"
                            : ["shipped", "in_transit"].includes(
                                order.status?.toLowerCase()
                              )
                            ? "bg-blue-100"
                            : ["processing", "confirmed"].includes(
                                order.status?.toLowerCase()
                              )
                            ? "bg-yellow-100"
                            : "bg-red-100"
                        }`}
                      >
                        {getStatusIcon(order.status)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Order #{order.order_number || order.id}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Placed on {formatDate(order.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                      <p className="text-2xl font-bold text-primary-600">
                        ₹{calculateOrderTotal(order).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-6">
                  <h4 className="font-medium text-gray-900 mb-4">
                    Order Items
                  </h4>
                  <div className="space-y-4">
                    {order.order_items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg"
                      >
                        <img
                          src={
                            item.products?.image_url ||
                            "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=150&h=150&fit=crop"
                          }
                          alt={item.products?.name || "Product"}
                          className="w-16 h-16 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.src =
                              "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=150&h=150&fit=crop";
                          }}
                        />
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-900">
                            {item.products?.name ||
                              "Product Name Not Available"}
                          </h5>
                          <p className="text-sm text-gray-600">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">
                            ₹{item.price.toFixed(2)}
                          </p>
                          <p className="text-sm text-gray-600">
                            ₹{(item.price * item.quantity).toFixed(2)} total
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Details */}
                <div className="bg-gray-50 p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Shipping Information */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">
                        Shipping Information
                      </h4>
                      {order.addresses ? (
                        <div className="space-y-1 text-sm text-gray-600">
                          <p>
                            {order.addresses.first_name}{" "}
                            {order.addresses.last_name}
                          </p>
                          <p>{order.addresses.street_address}</p>
                          {order.addresses.apartment && (
                            <p>{order.addresses.apartment}</p>
                          )}
                          <p>
                            {order.addresses.city}, {order.addresses.state}{" "}
                            {order.addresses.postal_code}
                          </p>
                          <p>{order.addresses.country}</p>
                          {order.addresses.phone && (
                            <p>{order.addresses.phone}</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">
                          Shipping address not available
                        </p>
                      )}
                    </div>

                    {/* Order Details */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">
                        Order Details
                      </h4>
                      <div className="space-y-2 text-sm text-gray-600">
                        <p>
                          <span className="font-medium">Payment Method:</span>{" "}
                          {getPaymentMethodDisplay(order)}
                        </p>
                        <p>
                          <span className="font-medium">Delivery Status:</span>{" "}
                          {getDeliveryStatus(order)}
                        </p>
                        {order.tracking_number && (
                          <p>
                            <span className="font-medium">
                              Tracking Number:
                            </span>{" "}
                            {order.tracking_number}
                          </p>
                        )}
                        {order.cancellation_reason && (
                          <p>
                            <span className="font-medium">
                              Cancellation Reason:
                            </span>{" "}
                            {order.cancellation_reason}
                          </p>
                        )}
                        {order.notes && (
                          <p>
                            <span className="font-medium">Notes:</span>{" "}
                            {order.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3 mt-6">
                    {order.status?.toLowerCase() === "delivered" && (
                      <>
                        <button className="btn-secondary">Write Review</button>
                        <button
                          onClick={() => reorder(order)}
                          className="btn-secondary"
                        >
                          Reorder
                        </button>
                      </>
                    )}
                    {["shipped", "in_transit"].includes(
                      order.status?.toLowerCase()
                    ) && <button className="btn-primary">Track Package</button>}
                    {["processing", "confirmed"].includes(
                      order.status?.toLowerCase()
                    ) && (
                      <button
                        onClick={() => cancelOrder(order.id)}
                        className="btn-secondary text-red-600 border-red-200 hover:bg-red-50"
                      >
                        Cancel Order
                      </button>
                    )}
                    {/* <button className="btn-secondary">Download Invoice</button>
                    <button className="btn-secondary">Contact Support</button> */}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Order Statistics */}
        {orders.length > 0 && (
          <div className="mt-12 bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Order Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {orderStats.total}
                </div>
                <div className="text-sm text-blue-600">Total Orders</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {orderStats.delivered}
                </div>
                <div className="text-sm text-green-600">Delivered</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {orderStats.active}
                </div>
                <div className="text-sm text-yellow-600">Active</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {orderStats.cancelled}
                </div>
                <div className="text-sm text-red-600">Cancelled</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistory;
