'use client'

import { FusedData } from '@/types'

interface PollutionDashboardProps {
  data: FusedData
}

export function PollutionDashboard({ data }: PollutionDashboardProps) {
  const { pollution, weather, trend, anomaly_detected } = data

  const getAQIColor = (aqi?: number) => {
    if (!aqi) return 'bg-gray-200'
    if (aqi <= 50) return 'bg-aqi-good'
    if (aqi <= 100) return 'bg-aqi-moderate'
    if (aqi <= 150) return 'bg-aqi-unhealthy-sensitive'
    if (aqi <= 200) return 'bg-aqi-unhealthy'
    if (aqi <= 300) return 'bg-aqi-very-unhealthy'
    return 'bg-aqi-hazardous'
  }

  const getAQILabel = (aqi?: number) => {
    if (!aqi) return 'Unknown'
    if (aqi <= 50) return 'Good'
    if (aqi <= 100) return 'Moderate'
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups'
    if (aqi <= 200) return 'Unhealthy'
    if (aqi <= 300) return 'Very Unhealthy'
    return 'Hazardous'
  }

  const getTrendIcon = () => {
    if (trend === '↑') return '📈'
    if (trend === '↓') return '📉'
    return '➡️'
  }

  return (
    <div className="space-y-4">
      {/* Overall AQI */}
      <div className={`${getAQIColor(pollution.aqi)} rounded-lg p-4 text-center`}>
        <div className="text-3xl font-bold mb-2">
          {pollution.aqi || 'N/A'}
        </div>
        <div className="text-lg font-semibold">
          {getAQILabel(pollution.aqi)}
        </div>
        {anomaly_detected && (
          <div className="mt-2 text-sm font-semibold">
            ⚠️ Anomaly Detected
          </div>
        )}
      </div>

      {/* Trend Indicator */}
      <div className="flex items-center justify-center space-x-2 text-2xl">
        <span>{getTrendIcon()}</span>
        <span className="text-lg font-semibold">
          {trend === '↑' && 'Spike Detected'}
          {trend === '↓' && 'Normal Levels'}
          {trend === '→' && 'Stable'}
        </span>
      </div>

      {/* Pollution Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-50 rounded p-3">
          <div className="text-sm text-gray-600">PM2.5</div>
          <div className="text-xl font-bold">
            {pollution.pm25 ? `${pollution.pm25.toFixed(1)} µg/m³` : 'N/A'}
          </div>
        </div>
        <div className="bg-gray-50 rounded p-3">
          <div className="text-sm text-gray-600">PM10</div>
          <div className="text-xl font-bold">
            {pollution.pm10 ? `${pollution.pm10.toFixed(1)} µg/m³` : 'N/A'}
          </div>
        </div>
        <div className="bg-gray-50 rounded p-3">
          <div className="text-sm text-gray-600">NO₂</div>
          <div className="text-xl font-bold">
            {pollution.no2 ? `${pollution.no2.toFixed(1)} µg/m³` : 'N/A'}
          </div>
        </div>
        <div className="bg-gray-50 rounded p-3">
          <div className="text-sm text-gray-600">O₃</div>
          <div className="text-xl font-bold">
            {pollution.o3 ? `${pollution.o3.toFixed(1)} µg/m³` : 'N/A'}
          </div>
        </div>
      </div>

      {/* Weather Info */}
      <div className="bg-blue-50 rounded p-3">
        <div className="text-sm font-semibold mb-2">Weather Conditions</div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>🌡️ {weather.temperature.toFixed(1)}°C</div>
          <div>💨 {weather.wind_speed.toFixed(1)} m/s</div>
          <div>🧭 {weather.wind_direction}°</div>
          <div>💧 {weather.humidity}%</div>
        </div>
        <div className="text-sm mt-2">
          {weather.description}
        </div>
      </div>
    </div>
  )
}

