import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../config/supabase";

const Profile = () => {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // State for dynamic data
  const [userData, setUserData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
  });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  // Fetch user profile data
  const fetchUserProfile = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code === "PGRST116") {
        // Profile doesn't exist, create one with basic info
        await createUserProfile();
      } else if (error) {
        console.error("Error fetching profile:", error);
      } else if (data) {
        console.log("Data", {
          firstName: data.first_name || data.name || "",
          lastName: data.last_name || "",
          email: user.email || data.email || "",
          phone: data.phone || "",
          dateOfBirth: data.date_of_birth || "",
          gender: data.gender || "",
        });
        setUserData({
          firstName: data.first_name || data.name || "",
          lastName: data.last_name || "",
          email: user.email || data.email || "",
          phone: data.phone || "",
          dateOfBirth: data.date_of_birth || "",
          gender: data.gender || "",
        });
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  // Create user profile if it doesn't exist
  const createUserProfile = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .insert([
          {
            id: user.id,
            email: user.email,
            first_name: user.name?.split(" ")[0] || "",
            last_name: user.name?.split(" ")[1] || "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) {
        console.error("Error creating profile:", error);
      } else if (data) {
        setUserData({
          firstName: data.first_name || "",
          lastName: data.last_name || "",
          email: data.email || "",
          phone: data.phone || "",
          dateOfBirth: data.date_of_birth || "",
          gender: data.gender || "",
        });
      }
    } catch (error) {
      console.error("Error creating user profile:", error);
    }
  };

  // Fetch user orders
  const fetchUserOrders = async () => {
    if (!user?.id) return;

    setLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (
            quantity,
            price,
            products (
              name,
              image_url
            )
          )
        `
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error);
      } else {
        setOrders(data || []);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Fetch user addresses
  const fetchUserAddresses = async () => {
    if (!user?.id) return;

    setLoadingAddresses(true);
    try {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id);

      if (error) {
        console.error("Error fetching addresses:", error);
      } else {
        setAddresses(data || []);
      }
    } catch (error) {
      console.error("Error fetching addresses:", error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  // Update user profile
  const updateUserProfile = async (profileData) => {
    if (!user?.id) return;

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          first_name: profileData.firstName,
          last_name: profileData.lastName,
          phone: profileData.phone,
          date_of_birth: profileData.dateOfBirth,
          gender: profileData.gender,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select()
        .single();

      if (error) {
        console.error("Error updating profile:", error);
        alert("Failed to update profile. Please try again.");
      } else {
        alert("Profile updated successfully!");
        setIsEditing(false);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Delete address
  const deleteAddress = async (addressId) => {
    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("addresses")
        .delete()
        .eq("id", addressId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Error deleting address:", error);
        alert("Failed to delete address. Please try again.");
      } else {
        setAddresses(addresses.filter((addr) => addr.id !== addressId));
        alert("Address deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting address:", error);
      alert("Failed to delete address. Please try again.");
    }
  };

  // Set default address
  const setDefaultAddress = async (addressId) => {
    try {
      // First, remove default from all addresses
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);

      // Then set the selected address as default
      const { error } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", addressId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Error setting default address:", error);
        alert("Failed to set default address. Please try again.");
      } else {
        fetchUserAddresses(); // Refresh addresses
        alert("Default address updated successfully!");
      }
    } catch (error) {
      console.error("Error setting default address:", error);
      alert("Failed to set default address. Please try again.");
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchUserProfile();
    }
    setLoading(false);
  }, [user]);

  // Load data based on active tab
  useEffect(() => {
    if (!user?.id) return;

    switch (activeTab) {
      case "orders":
        if (orders.length === 0) fetchUserOrders();
        break;
      case "addresses":
        if (addresses.length === 0) fetchUserAddresses();
        break;
      default:
        break;
    }
  }, [activeTab, user]);

  const handleInputChange = (e) => {
    setUserData({
      ...userData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = () => {
    updateUserProfile(userData);
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "text-green-600 bg-green-100";
      case "shipped":
      case "in_transit":
        return "text-blue-600 bg-blue-100";
      case "processing":
        return "text-yellow-600 bg-yellow-100";
      case "cancelled":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const formatOrderStatus = (status) => {
    return status.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const calculateOrderTotal = (order) => {
    if (order.total_amount) return order.total_amount;

    return (
      order.order_items?.reduce((total, item) => {
        return total + item.price * item.quantity;
      }, 0) || 0
    );
  };

  const tabs = [
    { id: "profile", name: "Profile", icon: "👤" },
    { id: "orders", name: "Orders", icon: "📦" },
    { id: "addresses", name: "Addresses", icon: "📍" },
    // { id: "settings", name: "Settings", icon: "⚙️" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {userData.firstName?.charAt(0) || "U"}
                {userData.lastName?.charAt(0) || "U"}
              </span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {userData.firstName && userData.lastName
                  ? `${userData.firstName} ${userData.lastName}`
                  : user?.name || "User"}
              </h1>
              <p className="text-gray-600">{userData.email || user?.email}</p>
              <p className="text-sm text-gray-500">
                Member since{" "}
                {user?.created_at ? formatDate(user.created_at) : "Recently"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? "border-primary-500 text-primary-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {/* Profile Tab */}
          {activeTab === "profile" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  Personal Information
                </h2>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="btn-primary"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <div className="space-x-3">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="btn-secondary"
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      className="btn-primary"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={userData.firstName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="input-field disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={userData.lastName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="input-field disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={userData.email}
                    disabled={true}
                    className="input-field bg-gray-100"
                    title="Email cannot be changed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={userData.phone}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="input-field disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={userData.dateOfBirth}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="input-field disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={userData.gender}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="input-field disabled:bg-gray-100"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Order History
              </h2>

              {loadingOrders ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading orders...</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg
                      className="w-16 h-16 mx-auto"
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
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No orders yet
                  </h3>
                  <p className="text-gray-600">
                    When you make your first purchase, it will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            Order #{order.order_number || order.id}
                          </h3>
                          <p className="text-sm text-gray-600">
                            Placed on {formatDate(order.created_at)}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            order.status
                          )}`}
                        >
                          {formatOrderStatus(order.status)}
                        </span>
                      </div>

                      <div className="space-y-2 mb-3">
                        {order.order_items?.map((item, index) => (
                          <p key={index} className="text-sm text-gray-700">
                            • {item.products?.name || "Product"} (Qty:{" "}
                            {item.quantity})
                          </p>
                        ))}
                      </div>

                      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                        <div className="text-sm text-gray-600">
                          {order.tracking_number && (
                            <>
                              <span className="font-medium">Tracking:</span>{" "}
                              {order.tracking_number}
                            </>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary-600">
                            ₹{calculateOrderTotal(order).toFixed(2)}
                          </p>
                          <button className="text-sm text-primary-600 hover:text-primary-700">
                            View Details
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Addresses Tab */}
          {activeTab === "addresses" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  Saved Addresses
                </h2>
                <button className="btn-primary">+ Add New Address</button>
              </div>

              {loadingAddresses ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading addresses...</p>
                </div>
              ) : addresses.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg
                      className="w-16 h-16 mx-auto"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No addresses saved
                  </h3>
                  <p className="text-gray-600">
                    Add an address to make checkout faster.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                            {address.type || "Address"}
                          </span>
                          {address.is_default && (
                            <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="flex space-x-2">
                          {!address.is_default && (
                            <button
                              onClick={() => setDefaultAddress(address.id)}
                              className="text-sm text-blue-600 hover:text-blue-700"
                            >
                              Set Default
                            </button>
                          )}
                          <button className="text-sm text-primary-600 hover:text-primary-700">
                            Edit
                          </button>
                          <button
                            onClick={() => deleteAddress(address.id)}
                            className="text-sm text-red-600 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="font-medium text-gray-900">
                          {address.first_name} {address.last_name}
                        </p>
                        <p className="text-gray-700">
                          {address.street_address}
                        </p>
                        {address.apartment && (
                          <p className="text-gray-700">{address.apartment}</p>
                        )}
                        <p className="text-gray-700">
                          {address.city}, {address.state} {address.postal_code}
                        </p>
                        {address.phone && (
                          <p className="text-gray-700">{address.phone}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
