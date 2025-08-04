// File: backend/model/userModel.js

import {supabase}  from '../config/supabaseClient.js';  // Supabase client instance for database interaction

// Find a User by Email
// --------------------------------------
// This function fetches a single user record from the 'users' table using the provided email.
// Returns the matched user or null if not found.
export async function findUserByEmail(email) {
  return await supabase.from('users').select('*').eq('email', email).single();
}

// Create a New User
// --------------------------------------
// Inserts a new user record into the 'users' table with provided data.
// The userData object should include fields like name, email, password, provider, etc.
export async function createUser(userData) {
  return await supabase.from('users').insert(userData).select('*').single();
}

// Find a User by ID
// --------------------------------------
// Fetches a user from the 'users' table based on their unique user ID.
// Useful for authentication and session validation.
export async function findUserById(id) {
  return await supabase.from('users').select('*').eq('id', id).single();
}
