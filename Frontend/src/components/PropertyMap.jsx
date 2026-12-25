import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const pin = new L.Icon({ iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png', shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41] })
function FitMarkers({ points }) {
  const map=useMap()
  useEffect(()=>{ if(points.length>1) map.fitBounds(points.map((p)=>[p.latitude,p.longitude]),{padding:[24,24],maxZoom:13}); else if(points.length) map.setView([points[0].latitude,points[0].longitude],13) },[map,points])
  return null
}
export default function PropertyMap({ properties }) {
  const points=properties.filter((p)=>p.latitude!=null&&p.longitude!=null&&Number.isFinite(Number(p.latitude))&&Number.isFinite(Number(p.longitude)))
  const center=points.length?[Number(points[0].latitude),Number(points[0].longitude)]:[23.0225,72.5714]
  return <div>
    {!points.length&&<p className="mb-3 rounded-xl bg-forest-50 p-3 text-sm text-stone-600">No matching listings have map coordinates yet. Add latitude and longitude when listing a property.</p>}
    <MapContainer center={center} zoom={5} scrollWheelZoom className="h-[520px] w-full rounded-2xl">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitMarkers points={points} />
      {points.map((p)=><Marker key={p.id} position={[Number(p.latitude),Number(p.longitude)]} icon={pin}><Popup><a href={`/properties/${p.id}`} className="font-semibold">{p.title}</a><br/>{p.city} · {p.locality}<br/>₹{Number(p.price).toLocaleString('en-IN')}</Popup></Marker>)}
    </MapContainer>
  </div>
}
