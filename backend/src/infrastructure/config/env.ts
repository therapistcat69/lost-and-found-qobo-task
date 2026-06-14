import dotenv from "dotenv";

dotenv.config();

const requiredKeys = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY"] as const;

for (const key of requiredKeys) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL as string,
  supabaseUrl: process.env.SUPABASE_URL as string,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY as string,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  huggingFaceApiKey: process.env.HUGGINGFACE_API_KEY ?? "",
  chatbotModel: process.env.CHATBOT_MODEL ?? "gemini-3.5-flash"
};
