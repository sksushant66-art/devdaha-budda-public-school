import { supabase, isSupabaseConfigured } from './supabase';
export async function getReports(){
 if(!isSupabaseConfigured) return [];
 const {data,error}=await supabase.from('reports').select('id,reporter_id,title,description,category,location_name,latitude,longitude,image_path,priority,status,created_at,updated_at').order('created_at',{ascending:false});
 if(error) throw error; return data || [];
}
export async function getReport(id){
 if(!isSupabaseConfigured) return null;
 const {data,error}=await supabase.from('reports').select('*').eq('id',id).single();
 if(error) throw error; return data;
}
export async function getMyReports(userId){
 if(!isSupabaseConfigured) return [];
 const {data,error}=await supabase.from('reports').select('id,reporter_id,title,description,category,location_name,latitude,longitude,image_path,priority,status,created_at,updated_at').eq('reporter_id',userId).order('created_at',{ascending:false});
 if(error) throw error; return data || [];
}
