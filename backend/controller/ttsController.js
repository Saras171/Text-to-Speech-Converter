// File: backend/controller/ttsController.js

// External Dependencies
import textToSpeech from '@google-cloud/text-to-speech';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

// Internal Modules
import { saveAudioToStorage, deleteAudioFromStorage, streamFileFromStorage} from '../services/storageService.js';
import {supabase} from '../config/supabaseClient.js';

dotenv.config();

// Create a client for Google Cloud TTS
let ttsClient;
if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
  try {
        const jsonString = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
    const credentials = JSON.parse(jsonString);
    ttsClient = new textToSpeech.TextToSpeechClient({ credentials });
  } catch (error) {
    console.error('❌ Failed to parse GOOGLE_APPLICATION_CREDENTIALS_JSON in TTS:', error.message);
    throw error;
  }
} else {
  console.warn('⚠️ No GOOGLE_APPLICATION_CREDENTIALS_JSON found, using default credentials for TTS');
  ttsClient = new textToSpeech.TextToSpeechClient(); // fallback
}

// Generate Speech Endpoint
export const generateSpeech = async(req, res) => {
    try {
        const userId= req.user?.id;
        const {text,languageCode='en-US', voice, speed = 1.0, pitch = 0.0 } = req.body;

      if (!text.trim()) {
        return res.status(400).json({ success: false, message: 'No text provided for TTS' });
      }

         // Check if the user is authenticated
         if (!req.user || !userId) {
            return res.status(401).json({ success: false, message: 'User not authenticated' });
        }


// Construct the request for Google Cloud TTS
const request = {
    input: { text },
    voice: { languageCode: languageCode, name: voice },
    audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: speed || 1.0,
        pitch: pitch || 0.0,
    },
};

// Synthesize speech using Google Cloud TTS
const [response] = await ttsClient.synthesizeSpeech(request);

    //Save audio file to google cloud storage and  get audio URL
      const fileName = `Generated_Speech_${uuidv4()}.mp3`;

      await saveAudioToStorage(response.audioContent, fileName);
const audioUrl = `${process.env.SERVER_SITE}/api/tts/audio/${fileName}`; 


       //Save audio metadata in supabase database
       const { data, error } = await supabase
       .from('audio_history')
       .insert([
           {
            user_id: userId,
            filename: fileName, 
            text,
               language: languageCode,
               voice: voice,
               speed,
               pitch,
               audio_url: audioUrl,
               created_at: new Date().toISOString(),
           },
       ])
       .select();


   if (error) throw new Error(error.message);


    res.json({ success: true, url: audioUrl, fileData:  data?.[0] || null });

    } catch (error) {
        console.error(`Error generating speech: ${error.message}`); 
        res.status(500).json({ success: false, message: 'Sorry!!! Internal server error! TTS generation failed!' });
    }
};

//Get audio history Endpoint
export const getAudioHistory = async(req, res) =>{
    try{
        
        const userId= req.user?.id; //get the logged-in user's Id
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const { data, error } = await supabase
        .from('audio_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);


            res.json({success: true, history: data});
            }catch(error){
                console.error(`Error fetching audio history:  ${error.message}`);
                res.status(500).json({success: false, message: 'Sorry!!! Internal server error. ' });
    }
};

//Delete Audio File
export const deleteAudio = async(req, res) =>{
    const {id} = req.params;

    try{
        //fetch file details from database
const {data, error} = await supabase
.from('audio_history')
.select('*')
.eq('id',id)
.single();

if (error || !data) {
  console.error('Error fetching audio:', error?.message);
  return res.status(404).json({ success: false, message: 'Audio not found.' });
}

const fileName = data.filename;
if(!fileName) throw new Error('Filename is missing  in the database');

await deleteAudioFromStorage(fileName); //delete from Google Cloud Storage

//Delete record from Supabase
const {error: deleteError} =await supabase
.from('audio_history')
.delete()
.eq('id', id);

if(deleteError) throw new Error(deleteError.message);

res.json({success: true, message: 'Audio file deleted successfully!'});
    }catch(error){
        console.error(`Error deleting audio file: ${error.message}`);
        res.status(500).json({success: false, message: 'Error deleting audio file.'});
    }
    };

    // Stream Audio File Endpoint
    export const streamAudioFile = async (req, res) => {
  const { filename } = req.params;
  const userId = req.user?.id;

  try {
    const { data, error } = await supabase
      .from('audio_history')
      .select('user_id')
      .eq('filename', filename)
      .single();

    if (error || !data || data.user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized access to audio file' });
    }

    return await streamFileFromStorage(filename, res, req);
  } catch (err) {
    console.error('Error streaming audio:', err.message);
    res.status(500).json({ message: 'Failed to stream audio file' });
  }
};
