import React,{useState} from 'react';
import {Navigate,useNavigate} from 'react-router-dom';
import {useApp} from '../context';
import {supabase,isSupabaseConfigured} from '../lib/supabase';
import {categories} from '../data/reportOptions';
import CivicMap from '../components/Map';

function readImageAsDataUrl(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{
   if(typeof reader.result!=='string'){
    reject(new Error('Could not read the selected image.'));
    return;
   }
   resolve(reader.result);
  };
  reader.onerror=()=>reject(reader.error||new Error('Could not read the selected image.'));
  reader.readAsDataURL(file);
 });
}

export default function NewReport(){
 const {session}=useApp(),nav=useNavigate();
 const [form,setForm]=useState({title:'',category:categories[0],description:'',location_name:'',priority:'Medium'});
 const [pos,setPos]=useState([27.7000,83.4480]),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!session)return <Navigate to="/login"/>;
 const change=e=>setForm({...form,[e.target.name]:e.target.value});
 async function submit(e){
  e.preventDefault();
  setBusy(true);
  setError('');
  try{
   if(!isSupabaseConfigured)throw new Error('Supabase is not configured. Connect a project to submit a real report.');
   let image_data=null;
   if(file){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use JPG, PNG, or WebP images.');
    if(file.size>5*1024*1024)throw new Error('Image must be smaller than 5 MB.');
    image_data=await readImageAsDataUrl(file);
   }
   const {data,error:dbErr}=await supabase.from('reports').insert({...form,latitude:pos[0],longitude:pos[1],image_data,reporter_id:session.user.id,status:'submitted'}).select().single();
   if(dbErr)throw dbErr;
   nav('/report/'+data.id);
  }catch(e){setError(e.message)}
  finally{setBusy(false)}
 }
 return <main className="page wrap narrow"><div className="page-intro"><span className="eyebrow">MAKE YOUR VOICE COUNT</span><h1>Report an issue</h1><p>Give municipal staff the details they need to understand the problem.</p></div><form className="report-form" onSubmit={submit}><label>Issue title<input name="title" required maxLength="120" value={form.title} onChange={change} placeholder="e.g. Pothole near the school entrance"/></label><label>Category<select name="category" value={form.category} onChange={change}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Description<textarea name="description" required minLength="15" rows="4" value={form.description} onChange={change} placeholder="Describe what happened and why it needs attention…"/></label><label>Neighbourhood / location<input name="location_name" required value={form.location_name} onChange={change} placeholder="e.g. Traffic Chowk, Butwal"/></label><div className="form-label">Pin the exact location <small>Click the map to move the marker.</small></div><CivicMap selectable position={pos} onPick={setPos}/><small className="muted">Latitude {pos[0].toFixed(5)} · Longitude {pos[1].toFixed(5)}</small><label>Priority<select name="priority" value={form.priority} onChange={change}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Photograph <small>JPG, PNG or WebP · max 5 MB</small><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0]||null)}/></label>{file&&<small>{file.name}</small>}{error&&<p className="form-error">{error}</p>}<button className="btn full" disabled={busy}>{busy?'Submitting…':'Submit report'}</button></form></main>
}
