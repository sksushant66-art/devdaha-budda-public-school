import React,{useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowLeft,MapPin,CalendarDays,Flag} from 'lucide-react';
import {getReport} from '../lib/data';
import {Status} from '../components/Layout';
import CivicMap from '../components/Map';
import ReportPhoto from '../components/ReportPhoto';
import {supabase,isSupabaseConfigured} from '../lib/supabase';

export default function ReportDetails(){
 const {id}=useParams(),[r,setR]=useState(null),[updates,setUpdates]=useState([]),[loading,setLoading]=useState(true);
 useEffect(()=>{
  setLoading(true);
  getReport(id).then(setR).catch(()=>{}).finally(()=>setLoading(false));
  if(isSupabaseConfigured)supabase.from('report_updates').select('*').eq('report_id',id).order('created_at').then(({data})=>setUpdates(data||[]));
 },[id]);
 if(loading)return <main className="page wrap"><p>Loading report…</p></main>;
 if(!r)return <main className="page wrap"><h1>Report not found</h1><Link className="back-link" to="/explore"><ArrowLeft size={16}/> Back to reports</Link></main>;
 return <main className="page wrap narrow"><Link className="back-link" to="/explore"><ArrowLeft size={16}/> Back to reports</Link><div className="detail-head"><span className="eyebrow">{r.category.toUpperCase()}</span><h1>{r.title}</h1><div className="detail-meta"><span><MapPin size={15}/>{r.location_name}</span><span><CalendarDays size={15}/>{new Date(r.created_at).toLocaleDateString()}</span><Status value={r.status}/></div></div><ReportPhoto report={r}/><div className="detail-grid"><section><h3>About this issue</h3><p className="body-copy">{r.description}</p><div className="detail-facts"><span><Flag/> Priority <b>{r.priority}</b></span><span>Category <b>{r.category}</b></span></div><h3>Progress timeline</h3><div className="timeline"><div><i/><b>Report submitted</b><small>{new Date(r.created_at).toLocaleString()}</small></div>{updates.map(u=><div key={u.id}><i/><b>{u.new_status?.replace('_',' ')}</b><p>{u.note}</p><small>{new Date(u.created_at).toLocaleString()}</small></div>)}{!updates.length&&<p className="muted">No staff updates have been recorded yet.</p>}</div></section><aside className="detail-map"><h3>Reported location</h3><CivicMap reports={[r]}/><small>{r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}</small></aside></div></main>
}
