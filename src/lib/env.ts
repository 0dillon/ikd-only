export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Without Supabase keys the app runs on in-memory sample data with demo sign-in. */
export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
/** Browser key for Google Maps. With it, the map is Google's; without it, no Google content is shown. */
export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
