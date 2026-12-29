'use strict';

const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

// Only create a client when both the project URL and the service-role key are
// configured. The service-role key bypasses RLS, so it must only ever live on
// the server (never exposed to the frontend).
let client = null;
if (env.supabase.url && env.supabase.serviceKey) {
  client = createClient(env.supabase.url, env.supabase.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

module.exports = {
  client,
  enabled: Boolean(client),
  bucket: env.supabase.bucket,
};
