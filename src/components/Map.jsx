import React,{useEffect} from 'react';
import {MapContainer,TileLayer,Marker,Popup,useMap,useMapEvents} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
 iconRetinaUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
 iconUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
 shadowUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

const defaultCenter=[27.7000,83.4480];
const hasCoordinates=report=>report.latitude!==null&&report.latitude!==undefined&&report.latitude!==''&&report.longitude!==null&&report.longitude!==undefined&&report.longitude!==''&&Number.isFinite(Number(report.latitude))&&Number.isFinite(Number(report.longitude))&&Number(report.latitude)>=-90&&Number(report.latitude)<=90&&Number(report.longitude)>=-180&&Number(report.longitude)<=180;

function MapViewport({reports}){
 const map=useMap();
 const locations=reports.filter(hasCoordinates).map(report=>[Number(report.latitude),Number(report.longitude)]);
 const locationKey=locations.map(location=>location.join(',')).join('|');
 useEffect(()=>{
  if(locations.length===1)map.setView(locations[0],15,{animate:false});
  else if(locations.length>1)map.fitBounds(L.latLngBounds(locations),{padding:[28,28],maxZoom:15,animate:false});
 },[map,locationKey]);
 return null;
}

function Picker({position,onPick}){
 useMapEvents({click(event){onPick?.([event.latlng.lat,event.latlng.lng])}});
 return position?<Marker position={position}/>:null;
}

export default function CivicMap({reports=[],selectable=false,position,onPick}){
 const validReports=reports.filter(hasCoordinates);
 const first=validReports[0];
 const center=position||(first?[Number(first.latitude),Number(first.longitude)]:defaultCenter);
 return <MapContainer center={center} zoom={validReports.length===1?15:13} scrollWheelZoom className="map">
  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
  <MapViewport reports={validReports}/>
  {validReports.map(report=><Marker key={report.id} position={[Number(report.latitude),Number(report.longitude)]}><Popup><b>{report.title}</b><br/>{report.location_name}<br/><a href={'/report/'+report.id}>View report</a></Popup></Marker>)}
  {selectable&&<Picker position={position} onPick={onPick}/>}
 </MapContainer>
}
