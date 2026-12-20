import "server-only";
import type { Store } from "../types";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";

export const usingSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Supabase when configured, otherwise an in-memory demo store. */
export const store: Store = usingSupabase ? supabaseStore : memoryStore;
