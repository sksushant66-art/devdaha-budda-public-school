import React,{useEffect,useState} from 'react';
import {Link,Navigate} from 'react-router-dom';
import {Plus,ArrowUpRight} from 'lucide-react';
import {useApp} from '../context';
import {getMyReports} from '../lib/data';
import {Status} from '../components/Layout';

export default function Dashboard(){
 const {session,profile,profileLoading,profileError}=useApp();
 const [rows,setRows]=useState([]),[error,setError]=useState('');
 useEffect(()=>{
  if(session?.user&&!profileLoading&&profile?.role!=='municipal_staff'){
   getMyReports(session.user.id).then(setRows).catch(e=>setError(e.message));
  }
 },[session,profile,profileLoading]);
 if(!session)return <Navigate to="/login"/>;
 if(profileLoading)return <main className="page wrap"><p>Loading account…</p></main>;
 if(profileError)return <main className="page wrap"><h1>Unable to load your profile</h1><p>{profileError}</p></main>;
 if(profile?.role==='municipal_staff')return <Navigate to="/municipal" replace/>;
 return <main className="page wrap"><div className="dashboard-head"><div><span className="eyebrow">YOUR CIVIC WORKSPACE</span><h1>Good to see you, {(profile?.full_name||session.user.email||'neighbour').split(' ')[0]}.</h1><p>Here's what's happening with your reports.</p></div><Link className="btn" to="/report/new"><Plus size={17}/> Submit a report</Link></div>{error&&<p className="form-error">{error}</p>}<div className="summary-strip"><div><small>Reports submitted</small><b>{rows.length}</b></div><div><small>Under review</small><b>{rows.filter(r=>['submitted','under_review'].includes(r.status)).length}</b></div><div><small>In progress</small><b>{rows.filter(r=>r.status==='in_progress').length}</b></div><div><small>Resolved</small><b>{rows.filter(r=>r.status==='resolved').length}</b></div></div><h2 className="subheading">My reports</h2>{rows.length?<div className="report-list">{rows.map(r=><Link className="report-row" to={'/report/'+r.id} key={r.id}><span className="report-main"><b>{r.title}</b><small>{r.location_name} · {r.category}</small></span><Status value={r.status}/><ArrowUpRight/></Link>)}</div>:<div className="empty-state"><h3>No reports yet</h3><p>When you submit an issue, you can follow its progress here.</p><Link className="text-link" to="/report/new">Submit your first report <ArrowUpRight size={16}/></Link></div>}</main>
}
