import React,{useEffect,useState} from 'react';
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom';
import {MapPin,Plus,LogOut,Menu,X,LayoutDashboard} from 'lucide-react';
import {useApp} from '../context';
import {supabase} from '../lib/supabase';

export function Header(){
 const {session,profile,profileLoading,profileError}=useApp();
 const nav=useNavigate();
 const location=useLocation();
 const [menuOpen,setMenuOpen]=useState(false);
 const isStaff=profile?.role==='municipal_staff';
 useEffect(()=>setMenuOpen(false),[location.pathname,location.search,location.hash]);
 useEffect(()=>{
  if(!menuOpen)return;
  const closeOnEscape=e=>{if(e.key==='Escape')setMenuOpen(false)};
  window.addEventListener('keydown',closeOnEscape);
  return ()=>window.removeEventListener('keydown',closeOnEscape);
 },[menuOpen]);
 async function logout(){await supabase?.auth.signOut();nav('/')}
 return <header className="header">
  <Link className="brand" to="/"><span className="brand-mark"><MapPin size={19}/></span><span>butwal<span className="brand-light"> civic</span></span></Link>
  <button className="menu-toggle" type="button" aria-label={menuOpen?'Close navigation menu':'Open navigation menu'} aria-expanded={menuOpen} aria-controls="site-menu" onClick={()=>setMenuOpen(open=>!open)}>{menuOpen?<X size={22}/>:<Menu size={22}/>}</button>
  <div id="site-menu" className={`header-menu${menuOpen?' is-open':''}`}>
   <nav aria-label="Main navigation">
    {session&&profileLoading?null:<><NavLink end to="/">Home</NavLink><NavLink to="/explore">Explore reports</NavLink><Link to="/#how">How it works</Link></>}
   </nav>
   <div className="nav-actions">
    {session?(profileLoading?<span className="text-link">Loading account…</span>:profileError?<><span className="text-link">Profile unavailable</span><button className="icon-btn" onClick={logout}><LogOut size={17}/> Sign out</button></>:isStaff?<><Link className="btn btn-small staff-dashboard-action" to="/municipal"><LayoutDashboard size={16}/> Staff dashboard</Link><button className="icon-btn" onClick={logout}><LogOut size={17}/> Sign out</button></>:<><Link className="text-link" to="/dashboard">Dashboard</Link><button className="icon-btn" onClick={logout}><LogOut size={17}/> Sign out</button><Link className="btn btn-small" to="/report/new"><Plus size={16}/> Report an issue</Link></>):<><Link className="text-link" to="/login">Sign in</Link><Link className="btn btn-small" to="/login"><Plus size={16}/> Report an issue</Link></>}
   </div>
  </div>
 </header>
}

export function Footer(){return <footer className="footer"><div><b>butwal civic</b><p>A better Butwal starts with being heard.</p></div><div className="footer-links"><Link to="/explore">Explore reports</Link><Link to="/#how">How it works</Link><span>Aligned with UN SDG 11</span></div><small>Community reporting prototype. Not an official municipal government service.</small></footer>}
export function Shell({children}){return <><Header/>{children}<Footer/></>}
export function Status({value}){const label=({submitted:'Submitted',under_review:'Under review',in_progress:'In progress',resolved:'Resolved',rejected:'Rejected'})[value]||value;return <span className={'status status-'+value}>{label}</span>}
