import React,{useEffect,useState} from 'react';
import {useApp} from '../context';
import {supabase,isSupabaseConfigured} from '../lib/supabase';

export default function ReportPhoto({report}){
 const {session}=useApp();
 const [src,setSrc]=useState(''),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  setSrc('');
  setError('');
  if(report.image_data){
   setSrc(report.image_data.startsWith('data:image/')?report.image_data:`data:image/jpeg;base64,${report.image_data}`);
   return ()=>{active=false};
  }
  if(!report.image_path)return ()=>{active=false};
  if(/^(data:image\/|https?:\/\/)/i.test(report.image_path)){
   setSrc(report.image_path);
   return ()=>{active=false};
  }
  if(!isSupabaseConfigured||!session?.user){
   setError('This photo is in private storage and is only available to its owner or municipal staff.');
   return ()=>{active=false};
  }
  supabase.storage.from('report-images').createSignedUrl(report.image_path,3600)
   .then(({data,error})=>{
    if(error)throw error;
    if(!data?.signedUrl)throw new Error('Could not create a view link for this photo.');
    if(active)setSrc(data.signedUrl);
   })
   .catch(error=>{if(active)setError(error.message)});
  return ()=>{active=false};
 },[report.image_data,report.image_path,session?.user?.id]);
 if(error)return <p className="report-photo-error">{error}</p>;
 if(!src)return null;
 return <figure className="report-photo"><img src={src} alt={`Photo of reported issue: ${report.title}`} onError={()=>{setSrc('');setError('The report photo could not be displayed.')}}/></figure>;
}
