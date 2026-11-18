import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

const url = process.env.SUPABASE_URL;
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;

const options = {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: WebSocket },
};

// Client for verifying user JWTs
export const authClient = url && publicKey
  ? createClient(url, publicKey, options)
  : null;

// Privileged client for server operations
export const adminClient = url && secret
  ? createClient(url, secret, options)
  : null;
