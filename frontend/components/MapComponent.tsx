'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { Location } from '@/types'

interface MapComponentProps {
  location: Location | null
  onLocationSelect: (location: Location) => void
}

export function MapComponent({ location, onLocationSelect }: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [marker, setMarker] = useState<google.maps.Marker | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initMap = async () => {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
      if (!apiKey) {
        console.error('Google Maps API key not found')
        setLoading(false)
        return
      }

      const loader = new Loader({
        apiKey,
        version: 'weekly',
        libraries: ['places'],
      })

      try {
        await loader.load()
        
        if (mapRef.current) {
          const defaultLocation = location || { latitude: 17.3850, longitude: 78.4867 }
          
          const mapInstance = new google.maps.Map(mapRef.current, {
            center: { lat: defaultLocation.latitude, lng: defaultLocation.longitude },
            zoom: 12,
            mapTypeControl: true,
            streetViewControl: false,
          })

          const markerInstance = new google.maps.Marker({
            map: mapInstance,
            position: { lat: defaultLocation.latitude, lng: defaultLocation.longitude },
            draggable: true,
          })

          // Handle marker drag
          markerInstance.addListener('dragend', (e: any) => {
            const newLocation: Location = {
              latitude: e.latLng.lat(),
              longitude: e.latLng.lng(),
            }
            onLocationSelect(newLocation)
          })

          // Handle map click
          mapInstance.addListener('click', (e: any) => {
            const newLocation: Location = {
              latitude: e.latLng.lat(),
              longitude: e.latLng.lng(),
            }
            markerInstance.setPosition(e.latLng)
            onLocationSelect(newLocation)
          })

          setMap(mapInstance)
          setMarker(markerInstance)
          setLoading(false)
        }
      } catch (error) {
        console.error('Error loading Google Maps:', error)
        setLoading(false)
      }
    }

    initMap()
  }, [])

  useEffect(() => {
    if (map && marker && location) {
      const newPosition = { lat: location.latitude, lng: location.longitude }
      map.setCenter(newPosition)
      marker.setPosition(newPosition)
    }
  }, [location, map, marker])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-100 rounded">
        <div className="text-gray-600">Loading map...</div>
      </div>
    )
  }

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-100 rounded">
        <div className="text-red-600">Google Maps API key not configured</div>
      </div>
    )
  }

  return (
    <div className="relative">
      <div ref={mapRef} className="w-full h-64 rounded" />
      <div className="mt-2 text-sm text-gray-600">
        Click on the map or drag the marker to select a location
      </div>
    </div>
  )
}

