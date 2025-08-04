// File: backend/middleware/authMiddleware.js

// Third-Party JWT Package
import jwt from 'jsonwebtoken';

// Middleware: Token Verification
// -----------------------------
// Validates JWT accessToken from cookie and attaches user info to the request object
export const verifyToken = (req, res, next) => {
  const token = req.cookies.accessToken;

  if (!token) {
    return res.status(401).json({  success: false,message: 'Unauthorized - no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach user info to the request
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token expired or invalid' });
  }
};

