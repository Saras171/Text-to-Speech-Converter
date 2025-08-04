// File: backend/routes/authRoute.js

// Third-Party Imports (NPM PACKAGES IMPORT)
import express from 'express';
import passport from 'passport';

// Local Controller Methods
import {
  signup,
  login,
  logout,
  getNewAccessToken,
  generateTokens,
  checkAuthStatus
} from '../controller/authController.js';

// Router Setup
const authRouter = express.Router();

// Local Auth Routes
authRouter.post('/signup', signup);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.get('/refresh-token', getNewAccessToken);
authRouter.get('/check', checkAuthStatus);

// Google OAuth Routes
authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

authRouter.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login/failed' }),
  (req, res) => {
    const user = req.user;
    const { accessToken, refreshToken } = generateTokens(user);

        // Set secure cookies
    res.cookie('accessToken', accessToken, {
  httpOnly: true,
  sameSite:  process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  secure:  process.env.NODE_ENV === 'production',
  maxAge: 15 * 60 * 1000,
});

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
         sameSite:  process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure:  process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

     // Redirect to frontend dashboard
    const redirectUrl = `${process.env.CLIENT_SITE}/dashboard`;
    res.redirect(redirectUrl); 
  }
);


export default authRouter;
