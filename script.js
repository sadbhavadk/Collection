
// Supabase connection details

const SUPABASE_URL = "https://vcvaaeqbqttydublitkw.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_aKDwdeASsSEAQs46UWW5qw_oPqieA1x";

// Connect to Supabase

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Collection connected to Supabase!");
