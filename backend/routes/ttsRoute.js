// File: backend/routes/ttsRoute.js

// Required External Modules
import express from 'express';

// Controller Functions and token Middleware
import { generateSpeech, getAudioHistory, deleteAudio, streamAudioFile } from '../controller/ttsController.js';
import {verifyToken} from '../middleware/authMiddleware.js';

const ttsRouter = express.Router();

// TTS Feature Routes
ttsRouter.post('/generate', verifyToken, generateSpeech);  // Generate speech from text
ttsRouter.get('/history', verifyToken, getAudioHistory); // Get history of audio files for authenticated user
ttsRouter.delete('/delete/:id', verifyToken, deleteAudio); // Delete audio file by ID
ttsRouter.get('/audio/:filename', verifyToken, streamAudioFile); // Stream audio file to frontend

export default ttsRouter;