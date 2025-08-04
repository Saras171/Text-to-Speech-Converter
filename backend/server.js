// File: backend/server.js

// Third-Party Imports (NPM PACKAGES IMPORT)
import express from 'express'; // Core Express framework for handling HTTP requests
import dotenv from 'dotenv';  // Loads environment variables from .env file
import cors from 'cors'; // Enables Cross-Origin Resource Sharing
import cookieParser from 'cookie-parser';  // Parses cookies from client requests
import passport from 'passport';    // Handles authentication strategies (OAuth)
import session from 'express-session'; // Session management for persistent login
import helmet from 'helmet'; // Secures HTTP headers
import compression from 'compression';   // Enables gzip compression for responses

// Local Configs & Routes
import './config/passportConfig.js';   // Passport Google OAuth strategy configuration
import authRouter from './routes/authRoute.js';  // Authentication API routes
import ttsRoutes from  './routes/ttsRoute.js'; // Text-to-Speech API routes

// App Configuration
dotenv.config(); // Initialize environment variables
const app = express();
// -------------------- Middleware --------------------
// Global Middlewares
app.use(helmet());
app.use(compression());
app.use(express.json());
app.use(cookieParser());

// --------------------
//  Allowed Origins
// --------------------
const allowedOrigins = [
"http://localhost:5173", //local host
"https://tts-frontend-blush.vercel.app",  //deployed frontend
];

// --------------------
//  CORS Middleware
// -------------------
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
   methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
}));


// Session & Passport Setup
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
}));

app.use(passport.initialize());
app.use(passport.session());

// API Route Registration
app.use('/api/auth', authRouter);
app.use('/api/tts',ttsRoutes);

//  Basic health check route
app.get("/", (req, res) => {
  res.send("Text to Speech Backend Server is running.");
});

// Fallback route
app.use('*', (req, res) => res.status(404).json({ message: 'Route not found' }));

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
