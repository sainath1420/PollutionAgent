'use client'

import { useCopilotAction } from '@copilotkit/react-core'

interface PollutionData {
  pollution: {
    aqi: number
    aqi_level: string
    pm25?: number
    pm10?: number
    no2?: number
    o3?: number
  }
  weather: {
    temperature: number
    wind_speed: number
    wind_direction: number
    humidity: number
    description: string
  }
  reasoning: {
    explanation: string
    primary_cause: string
    confidence_score: number
    health_advisory?: string
  }
  trend: string
  anomaly_detected: boolean
}

export function DynamicPollutionDashboard() {
  // Register action for agent to render pollution dashboard
  useCopilotAction({
    name: "renderPollutionDashboard",
    description: "Render a pollution dashboard with AQI data, weather, and analysis",
    parameters: [
      {
        name: "data",
        type: "object",
        description: "Pollution analysis data",
        required: true,
      },
    ],
    render: ({ data }: { data: PollutionData }) => {
      const getAQIColor = (aqi?: number) => {
        if (!aqi) return 'bg-gray-200'
        if (aqi <= 50) return 'bg-aqi-good'
        if (aqi <= 100) return 'bg-aqi-moderate'
        if (aqi <= 150) return 'bg-aqi-unhealthy-sensitive'
        if (aqi <= 200) return 'bg-aqi-unhealthy'
        if (aqi <= 300) return 'bg-aqi-very-unhealthy'
        return 'bg-aqi-hazardous'
      }

      return (
        <div className="bg-white rounded-lg shadow-lg p-6 my-4">
          <h2 className="text-2xl font-bold mb-4">📊 Pollution Analysis</h2>
          
          {/* AQI Display */}
          <div className={`${getAQIColor(data.pollution.aqi)} rounded-lg p-6 text-center mb-4`}>
            <div className="text-4xl font-bold mb-2">
              {data.pollution.aqi || 'N/A'}
            </div>
            <div className="text-xl font-semibold">
              {data.pollution.aqi_level || 'Unknown'}
            </div>
            {data.anomaly_detected && (
              <div className="mt-2 text-sm font-semibold">
                ⚠️ Anomaly Detected
              </div>
            )}
          </div>

          {/* Pollution Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {data.pollution.pm25 && (
              <div className="bg-gray-50 rounded p-3">
                <div className="text-sm text-gray-600">PM2.5</div>
                <div className="text-xl font-bold">{data.pollution.pm25.toFixed(1)} µg/m³</div>
              </div>
            )}
            {data.pollution.pm10 && (
              <div className="bg-gray-50 rounded p-3">
                <div className="text-sm text-gray-600">PM10</div>
                <div className="text-xl font-bold">{data.pollution.pm10.toFixed(1)} µg/m³</div>
              </div>
            )}
            {data.pollution.no2 && (
              <div className="bg-gray-50 rounded p-3">
                <div className="text-sm text-gray-600">NO₂</div>
                <div className="text-xl font-bold">{data.pollution.no2.toFixed(1)} µg/m³</div>
              </div>
            )}
            {data.pollution.o3 && (
              <div className="bg-gray-50 rounded p-3">
                <div className="text-sm text-gray-600">O₃</div>
                <div className="text-xl font-bold">{data.pollution.o3.toFixed(1)} µg/m³</div>
              </div>
            )}
          </div>

          {/* Weather */}
          <div className="bg-blue-50 rounded p-4 mb-4">
            <h3 className="font-semibold mb-2">Weather Conditions</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>🌡️ {data.weather.temperature.toFixed(1)}°C</div>
              <div>💨 {data.weather.wind_speed.toFixed(1)} m/s</div>
              <div>🧭 {data.weather.wind_direction}°</div>
              <div>💧 {data.weather.humidity}%</div>
            </div>
            <div className="text-sm mt-2">{data.weather.description}</div>
          </div>

          {/* Reasoning */}
          <div className="bg-yellow-50 rounded p-4 mb-4">
            <h3 className="font-semibold mb-2">🧠 AI Analysis</h3>
            <p className="text-sm mb-2">{data.reasoning.explanation}</p>
            <div className="text-sm">
              <strong>Primary Cause:</strong> {data.reasoning.primary_cause}
            </div>
            <div className="text-sm mt-2">
              <strong>Confidence:</strong> {data.reasoning.confidence_score.toFixed(1)}%
            </div>
          </div>

          {/* Health Advisory */}
          {data.reasoning.health_advisory && (
            <div className="bg-red-50 border-l-4 border-red-500 rounded p-4">
              <h3 className="font-semibold mb-2 text-red-800">⚠️ Health Advisory</h3>
              <p className="text-sm text-red-700">{data.reasoning.health_advisory}</p>
            </div>
          )}
        </div>
      )
    },
  })

  return null // This component doesn't render anything itself
}

