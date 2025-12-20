'use client'

import { useCopilotReadable } from '@copilotkit/react-core'
import { useState, useEffect } from 'react'
import { Location } from '@/types'
import { DynamicPollutionDashboard } from '@/components/DynamicPollutionDashboard'
import { DynamicMap } from '@/components/DynamicMap'

export default function Home() {
  const [location, setLocation] = useState<Location | null>(null)

  useEffect(() => {
    // Auto-detect current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
        },
        (err) => {
          console.error('Geolocation error:', err)
          // Default to Hyderabad
          setLocation({
            latitude: 17.3850,
            longitude: 78.4867,
          })
        }
      )
    } else {
      // Default to Hyderabad
      setLocation({
        latitude: 17.3850,
        longitude: 78.4867,
      })
    }
  }, [])

  // Make location available to CopilotKit agent
  useCopilotReadable({
    description: 'Current user location for pollution analysis',
    value: location,
  })

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            🌍 PollutionAgent
          </h1>
          <p className="text-lg text-gray-600 mb-4">
            AI-Powered Environmental Travel Companion
          </p>
          <p className="text-sm text-gray-500 max-w-2xl mx-auto">
            Find healthier routes for your daily commute! Ask me: "Find the healthiest route from my location to [destination]"
            or "Compare routes to my office" or "Why is Route A showing high pollution?"
          </p>
        </header>

        {/* Chat-driven UI - CopilotKit will dynamically render components based on agent responses */}
        <div className="max-w-4xl mx-auto">
          {/* Register dynamic components */}
          <DynamicPollutionDashboard />
          <DynamicMap />
          
          <div className="bg-white rounded-lg shadow-lg p-6 min-h-[600px]">
            <div className="text-center text-gray-500 py-20">
              <p className="text-lg mb-4">💬 Start a conversation to find healthier routes</p>
              <p className="text-sm mb-4">
                The AI agent will analyze multiple routes, compare pollution exposure, and recommend 
                the healthiest option for your commute.
              </p>
              <div className="text-xs text-gray-400 space-y-1">
                <p>Try asking:</p>
                <p>"Find me the healthiest route from my location to Hyderabad Airport"</p>
                <p>"Compare routes to my office"</p>
                <p>"Show me pollution data for Hyderabad"</p>
                <p>"Why is Route A showing high pollution?"</p>
                <p>"What's the best route to avoid pollution?"</p>
              </div>
              {location && (
                <p className="text-xs mt-4 text-gray-400">
                  Current location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
