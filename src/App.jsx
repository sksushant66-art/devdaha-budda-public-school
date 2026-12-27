import React,{useEffect} from 'react';
import {BrowserRouter,Routes,Route,useLocation} from 'react-router-dom';
import {AppProvider} from './context';
import {Shell} from './components/Layout';
import Home from './pages/Home';
import Explore from './pages/Explore';
import ReportDetails from './pages/ReportDetails';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import NewReport from './pages/NewReport';
import {MunicipalOverview,MunicipalReports,MunicipalReport} from './pages/Municipal';

function RouteScroll(){
 const {pathname,search,hash}=useLocation();
 useEffect(()=>{
  if(hash){
   document.querySelector(hash)?.scrollIntoView({behavior:'smooth'});
   return;
  }
  window.scrollTo({top:0,behavior:'smooth'});
 },[pathname,search,hash]);
 return null;
}

export default function App(){return <BrowserRouter><AppProvider><RouteScroll/><Shell><Routes><Route path="/" element={<Home/>}/><Route path="/explore" element={<Explore/>}/><Route path="/report/new" element={<NewReport/>}/><Route path="/report/:id" element={<ReportDetails/>}/><Route path="/login" element={<Auth/>}/><Route path="/register" element={<Auth register/>}/><Route path="/dashboard/*" element={<Dashboard/>}/><Route path="/municipal" element={<MunicipalOverview/>}/><Route path="/municipal/reports" element={<MunicipalReports/>}/><Route path="/municipal/reports/:id" element={<MunicipalReport/>}/><Route path="*" element={<main className="page wrap"><h1>Page not found</h1></main>}/></Routes></Shell></AppProvider></BrowserRouter>}
