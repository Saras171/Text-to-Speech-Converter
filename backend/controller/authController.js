// File: backend/controller/authController.js

// Third-Party Imports (NPM PACKAGES IMPORT)
import bcrypt from 'bcryptjs'; // For password hashing and comparison
import jwt from 'jsonwebtoken'; // For token generation and verification

// Internal Imports
import {supabase} from '../config/supabaseClient.js';
import { findUserByEmail, findUserById  } from '../model/userModel.js';

// Utility: Generate Access & Refresh Tokens
export const generateTokens = (user) => {
  const accessToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

// Controller: Handle User Signup
export const signup = async (req, res) => {
  try {
    console.log('Request Body:', req.body); // Debug

    const { name, email, password } = req.body;
  // Basic validation
    if (!email || !password || !name) {
      return res.status(400).json({ message: 'All fields are required' });
    }

  // Check if user already exists
    const { data: existingUser } = await findUserByEmail(email);
if (existingUser) {
      return res.status(409).json({ message: 'User already exists' });
    }

        // Hash the password before storing
    const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user in Supabase
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          name,
          email,
          password: hashedPassword,
          provider: 'local',
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Supabase Insert Error:', error);  
      return res.status(500).json({ message: 'Signup failed' });
    }


    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(data);
 // Set cookies with tokens
    res.cookie('accessToken', accessToken, {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  secure: process.env.NODE_ENV === 'production', // use true in production with HTTPS
  maxAge: 15 * 60 * 1000, // 15 minutes
});

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
       sameSite:process.env.NODE_ENV === 'production' ? 'none' : 'lax' , 
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 Days
    });

    // Respond with minimal user data
    res.status(201).json({
      accessToken,
      user: {
        id: data.id,
        email: data.email,
        name: data.name,
        provider: data.provider,
      },
    });
  } catch (err) {
    console.error('Signup Error:', err); 
    res.status(500).json({ message: 'Signup failed' });
  }
};

// Controller: Handle User Login
export const login = async (req, res) => {
  const { email, password } = req.body;
   // Fetch user by email
  const { data: user, error } = await findUserByEmail(email);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
 // Validate password
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

  const tokens = generateTokens(user);   // Generate tokens
 // Set tokens as cookies
  res.cookie('accessToken', tokens.accessToken, {
  httpOnly: true,
  sameSite:  process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  secure: process.env.NODE_ENV === 'production', // use true in production with HTTPS
  maxAge: 15 * 60 * 1000, // 15 minutes
});
  res.cookie('refreshToken', tokens.refreshToken, {
  httpOnly: true,
  sameSite:  process.env.NODE_ENV === 'production' ? 'lax' : 'lax', // 'none' only for cross-domain HTTPS
  secure:  process.env.NODE_ENV === 'production',   // true in production with HTTPS
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});
  res.json({ accessToken: tokens.accessToken, user: { id: user.id, email: user.email, name: user.name } });

};

// Controller: Logout User (Clear Tokens)
export const logout = (req, res) => {
   res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.status(200).json({ message: 'Logged out' });
};

// Controller: Refresh Access Token Using Refresh Token
export const getNewAccessToken = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) return res.status(401).json({ message: 'No token provided' });

  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const newAccessToken = jwt.sign({ id: payload.id }, process.env.JWT_SECRET, { expiresIn: '15m' });

      // Set new access token as cookie
      res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      sameSite:  process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure:  process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
    });
        res.json({ message: 'Access token refreshed' });
  } catch (err) {
    res.status(403).json({ message: 'Invalid token' });
  }
};

//  Check User Authentication Status
export const checkAuthStatus = async (req, res) => {
  const accessToken = req.cookies.accessToken;
  const refreshToken = req.cookies.refreshToken;

  console.log('Checking auth status...');
console.log('Access token:', accessToken ? 'Present' : 'Missing');
console.log('Refresh token:', refreshToken ? 'Present' : 'Missing');


  try {
     // Check access token
    if (accessToken) {
      const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
      const { data: user } = await findUserById(decoded.id);
      if (!user) return res.json({ isAuthenticated: false });
      return res.json({ isAuthenticated: true, user });
    }

    // Try refreshing token
    if (refreshToken) {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      const newAccessToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, { expiresIn: '15m' });

      // set new accessToken cookie
      res.cookie('accessToken', newAccessToken, {
        httpOnly: true,
        sameSite:  process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure:  process.env.NODE_ENV === 'production',
        maxAge: 15 * 60 * 1000,
      });

      const { data: user } = await findUserById(decoded.id);
      if (!user) return res.json({ isAuthenticated: false });
      return res.json({ isAuthenticated: true, user });
    }

    return res.json({ isAuthenticated: false });
  } catch {
    return res.json({ isAuthenticated: false });
  }
};

