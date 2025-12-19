export interface Location {
  latitude: number
  longitude: number
  address?: string
  city?: string
  country?: string
}

export interface PollutionData {
  pm25?: number
  pm10?: number
  no2?: number
  o3?: number
  co?: number
  so2?: number
  aqi?: number
  aqi_level?: string
  timestamp: string
}

export interface WeatherData {
  temperature: number
  humidity: number
  wind_speed: number
  wind_direction: number
  pressure: number
  visibility?: number
  description: string
  timestamp: string
}

export interface FusedData {
  location: Location
  pollution: PollutionData
  weather: WeatherData
  trend: string
  anomaly_detected: boolean
  baseline_comparison?: Record<string, any>
  timestamp: string
}

export interface ReasoningResult {
  explanation: string
  primary_cause: string
  secondary_factors: string[]
  confidence_score: number
  sources: string[]
  health_advisory?: string
}

export interface Evidence {
  aqi_trend_summary: string
  satellite_image_url?: string
  reasoning_trace: Record<string, any>
  confidence_score: number
  data_sources: string[]
  timestamp: string
}

export interface AnalysisResponse {
  location: Location
  fused_data: FusedData
  reasoning: ReasoningResult
  evidence: Evidence
  timestamp: string
}

