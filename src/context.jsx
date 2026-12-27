import React,{createContext,useContext,useEffect,useState} from 'react';
import {supabase,isSupabaseConfigured} from './lib/supabase';
const C=createContext(null);
export function AppProvider({children}) {
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[profileLoading,setProfileLoading]=useState(false),[profileError,setProfileError]=useState('');
 useEffect(()=>{if(!isSupabaseConfigured)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{
  let active=true;
  if(!session?.user){setProfile(null);setProfileError('');setProfileLoading(false);return ()=>{active=false}};
  setProfile(null);setProfileError('');setProfileLoading(true);
  supabase.from('profiles').select('*').eq('id',session.user.id).single()
   .then(({data,error})=>{if(!active)return;if(error){setProfileError(error.message);return}setProfile(data)})
   .catch(error=>{if(active)setProfileError(error.message)})
   .finally(()=>{if(active)setProfileLoading(false)});
  return ()=>{active=false};
 },[session]);
 const isProfileLoading=profileLoading||Boolean(session?.user&&!profileError&&profile?.id!==session.user.id);
 return <C.Provider value={{session,profile,setProfile,profileLoading:isProfileLoading,profileError}}>{children}</C.Provider>
}
export const useApp=()=>useContext(C);
