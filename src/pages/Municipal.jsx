import React,{useEffect,useState} from 'react';
import {Link,Navigate,NavLink,useLocation,useParams,useSearchParams} from 'react-router-dom';
import {ArrowRight,Building2,ClipboardList,Clock3,ExternalLink,LayoutDashboard,MapPin} from 'lucide-react';
import {supabase,isSupabaseConfigured} from '../lib/supabase';
import {useApp} from '../context';
import {getReport,getReports} from '../lib/data';
import {Status} from '../components/Layout';
import CivicMap from '../components/Map';
import ReportPhoto from '../components/ReportPhoto';

function accessScreen(session,profile,profileLoading,profileError){
 if(!session)return <Navigate to="/login"/>;
 if(profileLoading)return <main className="page wrap"><p>Loading staff access…</p></main>;
 if(profileError)return <main className="page wrap"><h1>Unable to load your profile</h1><p>{profileError}</p></main>;
 if(profile?.role!=='municipal_staff')return <main className="page wrap"><h1>Municipal access required</h1><p>This area is restricted to authorized municipal staff accounts.</p></main>;
 return null;
}

export function MunicipalOverview(){
 const {session,profile,profileLoading,profileError}=useApp();
 const [rows,setRows]=useState([]),[error,setError]=useState('');
 useEffect(()=>{
  if(!session||profile?.role!=='municipal_staff')return;
  getReports().then(setRows).catch(e=>setError(e.message));
 },[session,profile]);
 const blocked=accessScreen(session,profile,profileLoading,profileError);
 if(blocked)return blocked;
 const reviewCount=rows.filter(r=>['submitted','under_review'].includes(r.status)).length;
 return <MunicipalFrame><div className="staff-page-heading"><div><span className="eyebrow">MUNICIPAL WORKSPACE</span><h1>Operations dashboard</h1><p>Review community issues and track municipal response.</p></div><Link className="btn" to="/municipal/reports">Open report queue <ArrowRight size={17}/></Link></div>{error&&<p className="form-error">{error}</p>}<div className="municipal-stats"><Link to="/municipal/reports" className="municipal-stat"><small>Total reports</small><b>{rows.length}</b><span>All community issues</span></Link><Link to="/municipal/reports?status=review" className="municipal-stat municipal-stat-review"><small>Awaiting review</small><b>{reviewCount}</b><span>Submitted or under review</span></Link><Link to="/municipal/reports?status=in_progress" className="municipal-stat municipal-stat-progress"><small>In progress</small><b>{rows.filter(r=>r.status==='in_progress').length}</b><span>Currently being addressed</span></Link><Link to="/municipal/reports?status=resolved" className="municipal-stat municipal-stat-resolved"><small>Resolved</small><b>{rows.filter(r=>r.status==='resolved').length}</b><span>Completed issues</span></Link></div><section className="municipal-panel"><div className="municipal-panel-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent reports</h2></div><Link className="text-link" to="/municipal/reports">View all reports <ArrowRight size={16}/></Link></div>{rows.length?<div className="report-list">{rows.slice(0,8).map(r=><Link className="report-row" to={'/municipal/reports/'+r.id} key={r.id}><span className="report-main"><b>{r.title}</b><small>{r.category} · {r.location_name}</small></span><small className="report-date">{new Date(r.created_at).toLocaleDateString()}</small><Status value={r.status}/></Link>)}</div>:!error&&<p className="empty">No community reports have been submitted yet.</p>}</section></MunicipalFrame>
}

function MunicipalFrame({children}){
 const location=useLocation(),isQueue=location.pathname.startsWith('/municipal/reports'),isReview=isQueue&&new URLSearchParams(location.search).get('status')==='review';
 return <main className="page wrap municipal"><aside className="municipal-sidebar"><div className="municipal-sidebar-brand"><span><Building2 size={20}/></span><div><b>Butwal Civic</b><small>STAFF WORKSPACE</small></div></div><nav aria-label="Municipal workspace"><small className="municipal-nav-heading">WORKSPACE</small><NavLink end to="/municipal"><LayoutDashboard size={18}/> Overview</NavLink><small className="municipal-nav-heading">REPORTS</small><NavLink to="/municipal/reports" className={({isActive})=>isActive&&!isReview?'active':''}><ClipboardList size={18}/> All reports</NavLink><NavLink to="/municipal/reports?status=review" className={({isActive})=>isActive&&isReview?'active':''}><Clock3 size={18}/> Pending review</NavLink></nav><Link className="municipal-public-link" to="/"><ExternalLink size={16}/> View public site</Link></aside><section>{children}</section></main>
}

export function MunicipalReports(){
 const {session,profile,profileLoading,profileError}=useApp();
 const [searchParams]=useSearchParams(),requestedStatus=searchParams.get('status');
 const [rows,setRows]=useState([]),[error,setError]=useState('');
 useEffect(()=>{
  if(!session||profile?.role!=='municipal_staff')return;
  getReports().then(setRows).catch(e=>setError(e.message));
 },[session,profile]);
 const blocked=accessScreen(session,profile,profileLoading,profileError);
 if(blocked)return blocked;
 const visibleRows=requestedStatus==='review'?rows.filter(r=>['submitted','under_review'].includes(r.status)):requestedStatus?rows.filter(r=>r.status===requestedStatus):rows;
 return <MunicipalFrame><div className="staff-page-heading"><div><span className="eyebrow">REPORT MANAGEMENT</span><h1>{requestedStatus==='review'?'Pending review':'All reports'}</h1><p>Open an issue to review its details and record a status update.</p></div></div>{error&&<p className="form-error">{error}</p>}<section className="municipal-panel"><div className="report-list">{visibleRows.map(r=><Link className="report-row" to={'/municipal/reports/'+r.id} key={r.id}><span className="report-main"><b>{r.title}</b><small>{r.category} · {r.location_name} · {r.priority} priority</small></span><small className="report-date">{new Date(r.created_at).toLocaleDateString()}</small><Status value={r.status}/></Link>)}</div>{!visibleRows.length&&!error&&<p className="empty">{requestedStatus?'No reports match this status.':'No community reports have been submitted yet.'}</p>}</section></MunicipalFrame>
}

export function MunicipalReport(){
 const {id}=useParams(),{session,profile,profileLoading,profileError}=useApp();
 const [r,setR]=useState(null),[status,setStatus]=useState('under_review'),[priority,setPriority]=useState('Medium'),[note,setNote]=useState(''),[error,setError]=useState(''),[reporterName,setReporterName]=useState(''),[reporterError,setReporterError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{
  if(!session||profile?.role!=='municipal_staff')return;
  let active=true;
  setLoading(true);
  setError('');
  setR(null);
  getReport(id).then(report=>{
   if(!active)return;
   setR(report);
   if(report){setStatus(report.status);setPriority(report.priority)}
  }).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});
  return ()=>{active=false};
 },[id,session,profile]);
 useEffect(()=>{
  if(!r?.reporter_id)return;
  let active=true;
  setReporterName('');
  setReporterError('');
  supabase.from('profiles').select('full_name').eq('id',r.reporter_id).single()
   .then(({data,error:queryError})=>{
    if(!active)return;
    if(queryError){setReporterError(queryError.message);return}
    setReporterName(data?.full_name||'Name not provided');
   })
   .catch(queryError=>{if(active)setReporterError(queryError.message)});
  return ()=>{active=false};
 },[r?.reporter_id]);
 const blocked=accessScreen(session,profile,profileLoading,profileError);
 if(blocked)return blocked;
 async function update(e){
  e.preventDefault();
  setError('');
  if(!note.trim())return setError('A staff note is required.');
  if(!isSupabaseConfigured)return setError('Supabase is not configured.');
  setBusy(true);
  try{
   const {error:rpcError}=await supabase.rpc('staff_update_report',{p_report_id:id,p_new_status:status,p_new_priority:priority,p_note:note});
   if(rpcError)throw rpcError;
   const updated=await getReport(id);
   setR(updated);
   setNote('');
  }catch(e){setError(e.message)}
  finally{setBusy(false)}
 }
 if(loading)return <main className="page wrap"><p>Loading report…</p></main>;
 if(error&&!r)return <main className="page wrap"><h1>Could not load report</h1><p className="form-error">{error}</p></main>;
 if(!r)return <main className="page wrap"><h1>Report not found</h1><Link to="/municipal/reports">Back to all reports</Link></main>;
 return <MunicipalFrame>
  <div className="staff-page-heading"><div><span className="eyebrow">REPORT DETAILS</span><h1>{r.title}</h1><p>{r.category} · {r.location_name}</p></div><Link className="text-link" to="/municipal/reports">Back to report queue <ArrowRight size={16}/></Link></div>
  <div className="staff-report-layout">
   <div className="staff-report-main">
    <section className="municipal-panel">
     <div className="municipal-panel-heading"><div><span className="eyebrow">SUBMISSION</span><h2>Report information</h2></div><Status value={r.status}/></div>
     <div className="staff-report-facts">
      <div><small>Category</small><b>{r.category}</b></div>
      <div><small>Priority</small><b>{r.priority}</b></div>
      <div><small>Submitted by</small><b>{reporterName||'Loading…'}</b>{reporterError&&<small className="form-error">{reporterError}</small>}</div>
      <div><small>Submitted</small><b>{new Date(r.created_at).toLocaleString()}</b></div>
      <div><small>Last updated</small><b>{new Date(r.updated_at||r.created_at).toLocaleString()}</b></div>
      <div><small>Report reference</small><b>{r.id}</b></div>
     </div>
     <div className="staff-report-description"><h3>Description</h3><p>{r.description}</p></div>
    </section>
    <ReportPhoto report={r}/>
    <section className="municipal-panel staff-report-map">
     <div className="municipal-panel-heading"><div><span className="eyebrow">LOCATION</span><h2>Reported location</h2></div></div>
     <p className="staff-location-name">{r.location_name}</p>
     <CivicMap reports={[r]}/>
     <div className="staff-coordinate"><MapPin size={17}/><span><small>Coordinates</small><b>{Number(r.latitude).toFixed(5)}, {Number(r.longitude).toFixed(5)}</b></span></div>
    </section>
   </div>
   <aside className="municipal-panel staff-review-panel">
    <span className="eyebrow">MUNICIPAL ACTION</span><h2>Update report</h2>
    <form className="report-form" onSubmit={update}>
     <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}>{['under_review','in_progress','resolved','rejected'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></label>
     <label>Priority<select value={priority} onChange={e=>setPriority(e.target.value)}>{['Low','Medium','High'].map(p=><option key={p}>{p}</option>)}</select></label>
     <label>Staff note<textarea required value={note} onChange={e=>setNote(e.target.value)} rows="4" placeholder="Describe the action taken or next steps."/></label>
     {error&&<p className="form-error">{error}</p>}
     <button className="btn full" disabled={busy}>{busy?'Saving…':'Save update'}</button>
    </form>
   </aside>
  </div>
 </MunicipalFrame>
}
