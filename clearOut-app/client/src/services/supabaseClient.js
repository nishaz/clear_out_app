import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kewwcokpyqmxvyfmfqyc.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtld3djb2tweXFteHZ5Zm1mcXljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczMTM2MTQsImV4cCI6MjA3Mjg4OTYxNH0.G1RY724oVyzk0yOZ8-Ta1jrR2iLSXDYiPHbRBeLVcNw';

export const supabase = createClient(supabaseUrl, supabaseKey);