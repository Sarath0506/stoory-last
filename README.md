# Stoory E-commerce Frontend

A modern e-commerce website built with React, Tailwind CSS, and Supabase.

## 🚀 Features

- **Modern UI/UX**: Built with Tailwind CSS for beautiful, responsive design
- **Authentication**: Complete user authentication system with Supabase
- **Routing**: React Router for seamless navigation
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **State Management**: React Context for authentication state

## 🛠️ Tech Stack

- **Frontend**: React 18, React Router DOM
- **Styling**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Build Tool**: Create React App

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Navbar.js       # Navigation component
│   └── ProtectedRoute.js # Route protection component
├── contexts/           # React Context providers
│   └── AuthContext.js  # Authentication context
├── pages/              # Page components
│   ├── Home.js         # Home page
│   ├── Login.js        # Login page
│   └── Signup.js       # Signup page
├── config/             # Configuration files
│   └── supabase.js     # Supabase client setup
├── App.js              # Main app component
├── index.js            # App entry point
└── index.css           # Global styles with Tailwind
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Supabase account and project

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd stoory_front_end
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   REACT_APP_SUPABASE_URL=your_supabase_project_url_here
   REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```

   To get these values:
   - Go to your Supabase project dashboard
   - Navigate to Settings > API
   - Copy the Project URL and anon/public key

4. **Start the development server**
   ```bash
   npm start
   ```

   The app will open at [http://localhost:3000](http://localhost:3000)

## 🔧 Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

## 🌐 Routing

The application includes the following routes:

- `/` - Home page (public)
- `/login` - Login page (public)
- `/signup` - Signup page (public)
- `/products` - Products page (planned)
- `/about` - About page (planned)
- `/contact` - Contact page (planned)

## 🔐 Authentication

The app uses Supabase for authentication with the following features:

- User registration with email/password
- User login/logout
- Protected routes
- Authentication state management
- Form validation

## 🎨 Styling

The project uses Tailwind CSS with custom component classes:

- `.btn-primary` - Primary button styling
- `.btn-secondary` - Secondary button styling
- `.input-field` - Form input styling
- `.card` - Card component styling

## 📱 Responsive Design

The application is fully responsive and includes:

- Mobile-first design approach
- Responsive navigation
- Adaptive layouts for different screen sizes
- Touch-friendly interface elements

## 🔮 Future Enhancements

- Product catalog and search
- Shopping cart functionality
- User profile management
- Order tracking
- Payment integration
- Admin dashboard

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please contact the development team or create an issue in the repository.





