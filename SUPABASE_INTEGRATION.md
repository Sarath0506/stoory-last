# 🔐 Supabase Integration Guide

## 📋 **Overview**
This guide explains how to integrate your React e-commerce frontend with Supabase backend for authentication and database management.

## 🚀 **Step 1: Create Supabase Project**

### **1.1 Sign Up/Login to Supabase**
- Go to [supabase.com](https://supabase.com)
- Sign up or login to your account
- Click "New Project"

### **1.2 Project Setup**
- **Organization**: Select your organization
- **Name**: `stoory-ecommerce` (or your preferred name)
- **Database Password**: Create a strong password (save this!)
- **Region**: Choose closest to your users
- **Pricing Plan**: Start with Free tier

### **1.3 Wait for Setup**
- Project creation takes 2-3 minutes
- You'll see "Project is ready" when complete

## 🔑 **Step 2: Get API Keys**

### **2.1 Access Project Settings**
- In your Supabase dashboard, go to **Settings** → **API**
- You'll see two important keys:
  - **Project URL** (anon public)
  - **Anon public** key

### **2.2 Copy Keys**
```bash
# Example keys (replace with your actual keys)
REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here
```

## 📁 **Step 3: Create Environment File**

### **3.1 Create .env File**
In your project root, create a `.env` file:

```bash
# .env
REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here
```

### **3.2 Restart Development Server**
```bash
npm start
```

## 🗄️ **Step 4: Database Schema Setup**

### **4.1 Users Table (Auto-created)**
Supabase automatically creates an `auth.users` table for authentication.

### **4.2 Products Table**
```sql
-- Run this in Supabase SQL Editor
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  category VARCHAR(100),
  image_url TEXT,
  rating DECIMAL(3,2) DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  stock_quantity INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample products
INSERT INTO products (name, description, price, original_price, category, image_url, rating, reviews_count, stock_quantity) VALUES
('Premium Wireless Headphones', 'High-quality wireless headphones with noise cancellation', 199.99, 249.99, 'electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop', 4.8, 124, 50),
('Smart Fitness Watch', 'Advanced fitness tracking with heart rate monitor', 299.99, 299.99, 'electronics', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=300&fit=crop', 4.6, 89, 30),
('Organic Cotton T-Shirt', 'Comfortable organic cotton t-shirt', 29.99, 39.99, 'clothing', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&h=300&fit=crop', 4.5, 67, 100);
```

### **4.3 Orders Table**
```sql
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  shipping_address JSONB,
  payment_method VARCHAR(100),
  tracking_number VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS (Row Level Security)
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Create policy for users to see only their orders
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

### **4.4 Order Items Table**
```sql
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id),
  product_id INTEGER REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND orders.user_id = auth.uid()
    )
  );
```

### **4.5 Cart Table**
```sql
CREATE TABLE cart_items (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  product_id INTEGER REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Enable RLS
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Users can manage own cart" ON cart_items
  FOR ALL USING (auth.uid() = user_id);
```

### **4.6 Wishlist Table**
```sql
CREATE TABLE wishlist_items (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  product_id INTEGER REFERENCES products(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Enable RLS
ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Users can manage own wishlist" ON wishlist_items
  FOR ALL USING (auth.uid() = user_id);
```

## 🔐 **Step 5: Authentication Setup**

### **5.1 Enable Email Authentication**
- Go to **Authentication** → **Providers**
- Ensure **Email** is enabled
- Configure email templates if needed

### **5.2 Configure Redirect URLs**
- Go to **Authentication** → **URL Configuration**
- Add your local development URL: `http://localhost:3000`
- Add your production URL when ready

## 📱 **Step 6: Frontend Integration**

### **6.1 Update Supabase Config**
Your `src/config/supabase.js` is already configured correctly.

### **6.2 Test Authentication**
1. **Login**: Use any email/password (development mode)
2. **Signup**: Create new accounts
3. **Profile**: View user profile with mock data

### **6.3 Switch to Real Authentication**
When you add real Supabase credentials:
1. The mock authentication will automatically disable
2. Real Supabase authentication will take over
3. All existing functionality will work with real backend

## 🧪 **Step 7: Testing**

### **7.1 Test Authentication Flow**
```bash
# Start your app
npm start

# Test these flows:
1. Go to /signup - Create account
2. Go to /login - Sign in
3. Go to /profile - View profile
4. Test sign out functionality
```

### **7.2 Test Database Operations**
- Products should load from Supabase
- Cart operations should persist
- Orders should be saved

## 🚨 **Common Issues & Solutions**

### **Issue 1: "Invalid API Key"**
- Check your `.env` file has correct keys
- Restart development server after adding `.env`
- Ensure keys are prefixed with `REACT_APP_`

### **Issue 2: "CORS Error"**
- Add your domain to Supabase allowed origins
- Check redirect URLs in authentication settings

### **Issue 3: "Table Doesn't Exist"**
- Run the SQL commands in Supabase SQL Editor
- Check table names match exactly
- Ensure RLS policies are created

## 🔒 **Security Best Practices**

### **Row Level Security (RLS)**
- All tables have RLS enabled
- Users can only access their own data
- Policies are automatically enforced

### **API Key Security**
- Never commit `.env` files to git
- Use environment variables in production
- Rotate keys regularly

## 📚 **Next Steps**

### **Immediate Actions**
1. ✅ Create Supabase project
2. ✅ Get API keys
3. ✅ Create `.env` file
4. ✅ Set up database tables
5. ✅ Test authentication

### **Future Enhancements**
1. **Real-time Updates**: Use Supabase subscriptions
2. **File Uploads**: Integrate Supabase Storage
3. **Advanced Queries**: Use Supabase's powerful query builder
4. **Analytics**: Track user behavior and sales

## 🆘 **Need Help?**

- **Supabase Docs**: [docs.supabase.com](https://docs.supabase.com)
- **Discord Community**: [discord.supabase.com](https://discord.supabase.com)
- **GitHub Issues**: [github.com/supabase/supabase](https://github.com/supabase/supabase)

---

**🎉 Congratulations!** Your e-commerce app now has a complete backend integration guide.



