# 🚀 Quick Setup Guide

## Environment Variables Setup

1. **Create a `.env` file** in the root directory of your project
2. **Add your Supabase credentials**:

```env
REACT_APP_SUPABASE_URL=your_supabase_project_url_here
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

## How to Get Supabase Credentials

1. Go to [supabase.com](https://supabase.com) and sign in
2. Create a new project or select an existing one
3. Go to **Settings** → **API**
4. Copy the **Project URL** and **anon/public key**
5. Paste them in your `.env` file

## Start the Development Server

```bash
npm start
```

Your app will be available at: http://localhost:3000

## 🔐 Authentication Features

- ✅ User registration with email/password
- ✅ User login/logout
- ✅ Protected routes
- ✅ Authentication state management
- ✅ Form validation

## 🎨 UI Components

- ✅ Responsive navigation bar
- ✅ Modern home page with hero section
- ✅ Login and signup forms
- ✅ Tailwind CSS styling
- ✅ Mobile-first design

## 📱 Routes Available

- `/` - Home page
- `/login` - Login page
- `/signup` - Signup page

## 🚨 Important Notes

- Make sure your `.env` file is in the root directory
- Never commit your `.env` file to version control
- The app will show a warning if Supabase credentials are missing
- All authentication is handled through Supabase





