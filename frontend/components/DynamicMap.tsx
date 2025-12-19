'use client'

import { useCopilotAction } from '@copilotkit/react-core'
import { useEffect, useRef } from 'react'
import { Loader } from '@googlemaps/js-api-loader'

interface MapLocation {
  latitude: number
  longitude: number
  address?: string
}

export function DynamicMap() {
  const mapRef = useRef<HTMLDivElement>(null)

  // Register action for agent to render map
  useCopilotAction({
    name: "renderMap",
    description: "Render a Google Map showing a location for pollution analysis",
    parameters: [
      {
        name: "location",
        type: "object",
        description: "Location to display on map",
        required: true,
      },
    ],
    render: ({ location }: { location: MapLocation }) => {
      useEffect(() => {
        const initMap = async () => {
          const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
          if (!apiKey || !mapRef.current) return

          const loader = new Loader({
            apiKey,
            version: 'weekly',
          })

          try {
            await loader.load()
            
            const map = new google.maps.Map(mapRef.current, {
              center: { lat: location.latitude, lng: location.longitude },
              zoom: 12,
            })

            new google.maps.Marker({
              map,
              position: { lat: location.latitude, lng: location.longitude },
              title: location.address || 'Selected Location',
            })
          } catch (error) {
            console.error('Error loading map:', error)
          }
        }

        initMap()
      }, [location])

      return (
        <div className="bg-white rounded-lg shadow-lg p-4 my-4">
          <h2 className="text-xl font-semibold mb-4">🗺️ Location Map</h2>
          {location.address && (
            <p className="text-sm text-gray-600 mb-2">{location.address}</p>
          )}
          <div ref={mapRef} className="w-full h-64 rounded" />
        </div>
      )
    },
  })

  return null
}

