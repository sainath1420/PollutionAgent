import { Cloud, Wind, Droplets, Gauge, Thermometer, Sun, Moon, Eye } from 'lucide-react';

interface WeatherData {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
    pressure_msl: number;
    surface_pressure: number;
    is_day: number;
    rain?: number;
    snowfall?: number;
  };
  daily?: {
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    precipitation_sum: number[];
    rain_sum: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
    uv_index_max: number[];
    daylight_duration: number[];
    sunshine_duration: number[];
    sunrise: string[];
    sunset: string[];
    et0_fao_evapotranspiration: number[];
  };
}

interface AirQualityData {
  current: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
    dust?: number;
    uv_index?: number;
    ammonia?: number;
  };
}

interface WeatherMetricsProps {
  weather: WeatherData;
  airQuality?: AirQualityData;
  locationName?: string;
}

const getWeatherDescription = (code: number): string => {
  const codes: { [key: number]: string } = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
    55: 'Dense drizzle', 56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain', 66: 'Light freezing rain',
    67: 'Heavy freezing rain', 71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    77: 'Snow grains', 80: 'Slight rain showers', 81: 'Moderate rain showers',
    82: 'Violent rain showers', 85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
  };
  return codes[code] || 'Unknown';
};

const getAQILevel = (aqi: number) => {
  if (aqi <= 50) return { level: 'Good', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' };
  if (aqi <= 100) return { level: 'Moderate', color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' };
  if (aqi <= 150) return { level: 'Unhealthy for Sensitive', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' };
  if (aqi <= 200) return { level: 'Unhealthy', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' };
  if (aqi <= 300) return { level: 'Very Unhealthy', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' };
  return { level: 'Hazardous', color: 'text-rose-900', bg: 'bg-rose-100', border: 'border-rose-300' };
};

export default function WeatherMetrics({ weather, airQuality, locationName }: WeatherMetricsProps) {
  const aqiInfo = airQuality?.current?.us_aqi ? getAQILevel(airQuality.current.us_aqi) : null;

  return (
    <div className="space-y-3">
      {locationName && (
        <div className="text-xs font-semibold text-slate-600 mb-2">{locationName}</div>
      )}
      
      {/* Current Weather Cards */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border border-orange-100">
          <div className="flex items-center gap-1.5 mb-1">
            <Thermometer className="w-3.5 h-3.5 text-orange-600" />
            <span className="text-[10px] font-medium text-slate-600">Temperature</span>
          </div>
          <p className="text-lg font-bold text-slate-800">{weather.current.temperature_2m}°C</p>
          <p className="text-[10px] text-slate-600">Feels like {weather.current.apparent_temperature}°C</p>
        </div>

        <div className="p-2.5 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border border-blue-100">
          <div className="flex items-center gap-1.5 mb-1">
            <Cloud className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[10px] font-medium text-slate-600">Conditions</span>
          </div>
          <p className="text-xs font-bold text-slate-800 leading-tight">{getWeatherDescription(weather.current.weather_code)}</p>
          <p className="text-[10px] text-slate-600">Cloud: {weather.current.cloud_cover}%</p>
        </div>

        <div className="p-2.5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-indigo-100">
          <div className="flex items-center gap-1.5 mb-1">
            <Wind className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-[10px] font-medium text-slate-600">Wind</span>
          </div>
          <p className="text-base font-bold text-slate-800">{weather.current.wind_speed_10m} km/h</p>
          <p className="text-[10px] text-slate-600">{weather.current.wind_direction_10m}° • {weather.current.wind_gusts_10m} km/h gusts</p>
        </div>

        <div className="p-2.5 bg-gradient-to-br from-teal-50 to-green-50 rounded-xl border border-teal-100">
          <div className="flex items-center gap-1.5 mb-1">
            <Droplets className="w-3.5 h-3.5 text-teal-600" />
            <span className="text-[10px] font-medium text-slate-600">Humidity</span>
          </div>
          <p className="text-lg font-bold text-slate-800">{weather.current.relative_humidity_2m}%</p>
          <p className="text-[10px] text-slate-600">Precip: {weather.current.precipitation} mm</p>
        </div>
      </div>

      {/* Air Quality - Prominent Display */}
      {airQuality?.current && (
        <div className="space-y-2">
          {airQuality.current.us_aqi !== undefined && (
            <div className={`p-3 rounded-xl border-2 ${aqiInfo?.bg} ${aqiInfo?.border}`}>
              <div className="flex items-center gap-2 mb-1">
                <Eye className={`w-4 h-4 ${aqiInfo?.color}`} />
                <span className="text-[10px] font-semibold text-slate-600">Air Quality Index</span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className={`text-2xl font-bold ${aqiInfo?.color}`}>
                  {airQuality.current.us_aqi}
                </p>
                <p className={`text-xs font-semibold ${aqiInfo?.color}`}>
                  {aqiInfo?.level}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {airQuality.current.pm2_5 !== undefined && (
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[10px] text-slate-600 mb-0.5">PM2.5</p>
                <p className="text-sm font-bold text-slate-800">{airQuality.current.pm2_5.toFixed(1)} µg/m³</p>
              </div>
            )}
            {airQuality.current.pm10 !== undefined && (
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[10px] text-slate-600 mb-0.5">PM10</p>
                <p className="text-sm font-bold text-slate-800">{airQuality.current.pm10.toFixed(1)} µg/m³</p>
              </div>
            )}
            {airQuality.current.ozone !== undefined && (
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[10px] text-slate-600 mb-0.5">Ozone</p>
                <p className="text-sm font-bold text-slate-800">{airQuality.current.ozone.toFixed(1)} µg/m³</p>
              </div>
            )}
            {airQuality.current.nitrogen_dioxide !== undefined && (
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[10px] text-slate-600 mb-0.5">NO₂</p>
                <p className="text-sm font-bold text-slate-800">{airQuality.current.nitrogen_dioxide.toFixed(1)} µg/m³</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Additional Metrics */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Gauge className="w-3 h-3 text-slate-600" />
            <span className="text-[10px] text-slate-600">Pressure</span>
          </div>
          <p className="text-xs font-bold text-slate-800">{weather.current.pressure_msl} hPa</p>
        </div>

        {weather.daily && (
          <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center gap-1.5 mb-0.5">
              {weather.current.is_day ? <Sun className="w-3 h-3 text-yellow-600" /> : <Moon className="w-3 h-3 text-slate-600" />}
              <span className="text-[10px] text-slate-600">UV Index</span>
            </div>
            <p className="text-xs font-bold text-slate-800">{weather.daily.uv_index_max[0]?.toFixed(1) || 'N/A'}</p>
          </div>
        )}

        {weather.daily && (
          <>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-600">Temp Range</span>
              <p className="text-xs font-bold text-slate-800">
                {weather.daily.temperature_2m_min[0]}° - {weather.daily.temperature_2m_max[0]}°C
              </p>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-600">Max Wind</span>
              <p className="text-xs font-bold text-slate-800">{weather.daily.wind_speed_10m_max[0]} km/h</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

