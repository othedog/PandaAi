import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export async function fetchMemories() {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('panda_memories')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data || []).reverse();
  } catch (error) {
    console.warn('fetchMemories error:', error);
    return [];
  }
}

export async function saveMemory(category, content) {
  if (!supabase || !content?.trim()) return null;
  const validCategories = ['preference', 'personality', 'shared_memory', 'feeling', 'learning', 'kwento'];
  const safeCategory = validCategories.includes(category) ? category : 'learning';
  const safeContent = content.trim().slice(0, 1000);
  try {
    const { data, error } = await supabase
      .from('panda_memories')
      .insert([{ category: safeCategory, content: safeContent }])
      .select()
      .single();
    if (error) throw error;
    return data;
  } catch (error) {
    console.warn('saveMemory error:', error);
    return null;
  }
}

export async function deleteMemory(id) {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('panda_memories').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.warn('deleteMemory error:', error);
    return false;
  }
}