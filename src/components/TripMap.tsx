import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPinned, Route } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface RouteResponse {
  origin: { name: string; latitude: number; longitude: number; admin1?: string }
  destination: { name: string; latitude: number; longitude: number; admin1?: string }
  distanceKm: number
  durationMinutes: number
  geometry: { type: 'LineString'; coordinates: Array<[number, number]> }
  trafficNote: string
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[character] || character))
}

export default function TripMap({ cities }: { cities: string[] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const [routes, setRoutes] = useState<RouteResponse[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const element = containerRef.current
    if (!element || cities.length === 0) return

    const map = L.map(element, { zoomControl: false, attributionControl: true }).setView([34.2, 108.9], 4)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
      subdomains: '1234',
      attribution: '&copy; 高德地图',
      maxZoom: 18,
    }).addTo(map)
    mapRef.current = map
    const bounds: L.LatLngExpression[] = []

    const markerFor = (name: string, latitude: number, longitude: number) => {
      const icon = L.divIcon({
        className: 'trip-map-marker-wrap',
        html: `<span class="trip-map-marker">${escapeHtml(name)}</span>`,
        iconSize: [72, 28],
        iconAnchor: [36, 14],
      })
      L.marker([latitude, longitude], { icon }).addTo(map)
      bounds.push([latitude, longitude])
    }

    const load = async () => {
      try {
        if (cities.length === 1) {
          const response = await fetch(`/api/geocode?name=${encodeURIComponent(cities[0])}`)
          if (!response.ok) throw new Error('城市定位失败')
          const location = await response.json()
          markerFor(location.name, location.latitude, location.longitude)
          map.setView([location.latitude, location.longitude], 10)
          setStatus('ready')
          return
        }

        const nextRoutes: RouteResponse[] = []
        for (let index = 0; index < cities.length - 1; index += 1) {
          const params = new URLSearchParams({ origin: cities[index], destination: cities[index + 1], mode: 'driving' })
          const response = await fetch(`/api/route?${params.toString()}`)
          if (!response.ok) throw new Error('路线服务暂时不可用')
          const route = await response.json() as RouteResponse
          nextRoutes.push(route)
          const points = route.geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude] as [number, number])
          points.forEach((point) => bounds.push(point))
          L.polyline(points, { color: '#b64a31', weight: 4, opacity: 0.82 }).addTo(map)
          markerFor(route.origin.name, route.origin.latitude, route.origin.longitude)
          if (index === cities.length - 2) {
            markerFor(route.destination.name, route.destination.latitude, route.destination.longitude)
          }
        }
        setRoutes(nextRoutes)
        if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), { padding: [34, 34] })
        setStatus('ready')
      } catch (error) {
        setMessage((error as Error).message)
        setStatus('error')
      }
    }

    void load()
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [cities])

  return (
    <div className="trip-map-card">
      <div className="trip-map-head">
        <span><MapPinned size={15} /> 城市联游路线</span>
        {routes.length > 0 && (
          <small><Route size={13} /> {routes.reduce((sum, route) => sum + route.distanceKm, 0).toFixed(1)} km · 驾车约 {Math.round(routes.reduce((sum, route) => sum + route.durationMinutes, 0) / 60)} 小时</small>
        )}
      </div>
      <div className="trip-map" ref={containerRef} aria-label={`${cities.join('到')}路线地图`} />
      {status === 'loading' && <div className="trip-map-overlay">正在计算路线…</div>}
      {status === 'error' && <div className="trip-map-overlay">地图暂时不可用：{message}</div>}
      {routes.length > 0 && <p className="trip-map-note">{routes[0].trafficNote}</p>}
    </div>
  )
}

