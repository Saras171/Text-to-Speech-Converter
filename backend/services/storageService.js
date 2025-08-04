// File: backend/services/storageService.js

// Google Cloud SDK
import { Storage } from '@google-cloud/storage';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Google Cloud Storage client
let storage;

if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
  try {
       const jsonString = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
    const credentials = JSON.parse(jsonString);
    storage = new Storage({ credentials });

  } catch (error) {
    console.error('❌ Failed to parse GOOGLE_APPLICATION_CREDENTIALS_JSON:', error.message);
    throw error;
  }
} else {
  console.warn('⚠️ No GOOGLE_APPLICATION_CREDENTIALS_JSON found, using default credentials');
  storage = new Storage(); // fallback
}
    const bucket = storage.bucket(process.env.GCS_BUCKET_NAME);

    // Upload Audio File to Google Cloud Storage
export const saveAudioToStorage = async (audioContent, fileName) => {
      try {
    const file = bucket.file(fileName);

      //Save audio content to GCS
    await file.save(audioContent, { contentType: 'audio/mpeg',
        public: false,
         metadata: {
      cacheControl: 'public, max-age=31536000',
    },
    });
 
return {fileName};
} catch (error) {
    console.error('❌ Failed to save file to GCS:', error.message);
    throw error;
  }
};

//Delete audio file from GCS
export const deleteAudioFromStorage = async(fileName) =>{
    try{
        await bucket.file(fileName).delete();
    } catch(error){
        console.error('Error deleting file from GCS: ', error.message);
    }
};

// Stream Audio File from GCS to Client
export const streamFileFromStorage = async (fileName, res, req) => {
  try {
    const file = bucket.file(fileName);

    const [exists] = await file.exists();
    if (!exists) {
      res.status(404).json({ success: false, message: 'File not found in GCS' });
      return;
    }
    //Required CORS headers for audio playback
  // Dynamic CORS: Allow frontend origins
    const allowedOrigins = [
      'http://localhost:5173', //local host
      'https://tts-frontend-blush.vercel.app', //deployed frontend
    ];
    const origin = req.headers.origin;
    if (allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
        res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    
        
    // Required media headers
        res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);

    file.createReadStream().pipe(res);
  } catch (error) {
    console.error('Error streaming file from GCS:', error.message);
    res.status(500).json({ message: 'Failed to stream file from GCS' });
  }
};
