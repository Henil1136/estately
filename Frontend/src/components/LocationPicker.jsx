import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import { useMemo } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const pin = new L.Icon({ iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png', shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41] })
const cityCenters = {
  Ahmedabad: [23.0225,72.5714], Mumbai: [19.0760,72.8777], Pune: [18.5204,73.8567],
  Surat: [21.1702,72.8311], Bengaluru: [12.9716,77.5946],
}
function PickOnClick({ onPick }) {
  useMapEvents({ click(event) { onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng }) } })
  return null
}
export default function LocationPicker({ latitude, longitude, city, onPick }) {
  const marker = useMemo(() => latitude !== '' && longitude !== '' && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) ? [Number(latitude), Number(longitude)] : null, [latitude, longitude])
  const cityCenter=cityCenters[city]||[20.5937,78.9629]
  return <MapContainer center={marker || cityCenter} zoom={marker ? 14 : cityCenters[city]?11:5} scrollWheelZoom className="h-72 w-full rounded-xl">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <PickOnClick onPick={onPick} />
    {marker && <Marker position={marker} icon={pin} />}
  </MapContainer>
}
