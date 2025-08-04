// File: backend/config/passportConfig.js

// Third-Party Imports (NPM PACKAGES IMPORT)
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

import { supabase } from './supabaseClient.js'; // Supabase Client

// Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_SITE}/api/auth/google/callback`,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;
        const displayName = profile.displayName;

        // Check if user exists
        const { data: user, error } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .single();

        if (user) {
          return done(null, user);
        }

        // If not, insert new user
        const { data: newUser, error: insertError } = await supabase
          .from('users')
          .insert({
            email,
            name: displayName,
            provider: 'google',
            password: null, // no password for OAuth
          })
          .select('*')
          .single();

        if (insertError) {
          console.error('Error creating Google user:', insertError.message);
          return done(insertError, null);
        }

        return done(null, newUser);
      } catch (err) {
        console.error('Google OAuth error:', err.message);
        return done(err, null);
      }
    }
  )
);

// Session Serialization
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  const { data: user, error } = await supabase.from('users').select('*').eq('id', id).single();
  if (error) return done(error, null);
  done(null, user);
});
