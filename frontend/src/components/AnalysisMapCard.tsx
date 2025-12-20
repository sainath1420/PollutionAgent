import { X, Thermometer, Wind, TrendingUp, AlertTriangle } from 'lucide-react';
import { AnalysisResponse } from '@/lib/api/pollution-analysis';

interface AnalysisMapCardProps {
  location: { lat: number; lng: number };
  analysis: AnalysisResponse;
  onClose: () => void;
}

const getAQIColor = (aqi?: number): string => {
  if (!aqi) return 'bg-slate-500';
  if (aqi <= 50) return 'bg-green-500';
  if (aqi <= 100) return 'bg-yellow-500';
  if (aqi <= 150) return 'bg-orange-500';
  if (aqi <= 200) return 'bg-red-500';
  if (aqi <= 300) return 'bg-purple-500';
  return 'bg-red-800';
};

export default function AnalysisMapCard({ location, analysis, onClose }: AnalysisMapCardProps) {
  const pollution = analysis.fused_data.pollution;
  const weather = analysis.fused_data.weather;
  const trend = analysis.fused_data.trend;
  const locationName = analysis.location.address || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;

  const hasSpike = trend === '↑' || analysis.fused_data.anomaly_detected;

  return (
    <div className="absolute top-4 right-4 z-10 w-64 bg-gradient-to-br from-slate-100/70 via-slate-50/60 to-white/50 backdrop-blur-md rounded-lg shadow-2xl border border-slate-200/30 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-50/60 to-white/40 backdrop-blur-sm p-2.5 border-b border-slate-200/30 flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-800 text-xs mb-1 truncate">{locationName}</h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className={`px-1.5 py-0.5 rounded text-[10px] font-medium text-white ${getAQIColor(pollution.aqi)}`}>
              AQI: {pollution.aqi || 'N/A'}
            </div>
            {hasSpike && (
              <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-medium">
                <TrendingUp className="w-2.5 h-2.5" />
                <span>Spike</span>
              </div>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="ml-1.5 p-0.5 hover:bg-slate-100/50 rounded transition-colors flex-shrink-0"
          aria-label="Close"
        >
          <X className="w-3.5 h-3.5 text-slate-500" />
        </button>
      </div>

      {/* Content - Grid of essential metric cards */}
      <div className="p-3">
        <div className="grid grid-cols-2 gap-2">
          {/* Temperature */}
          {weather.temperature !== undefined && (
            <div className="bg-blue-50/80 rounded-md p-2 border border-blue-100/50">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Thermometer className="w-3 h-3 text-blue-600" />
                <div className="text-[10px] text-slate-600 font-medium">Temp</div>
              </div>
              <div className="text-sm font-bold text-slate-800">{weather.temperature.toFixed(1)}°C</div>
            </div>
          )}

          {/* Wind Speed */}
          {weather.wind_speed !== undefined && (
            <div className="bg-green-50/80 rounded-md p-2 border border-green-100/50">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Wind className="w-3 h-3 text-green-600" />
                <div className="text-[10px] text-slate-600 font-medium">Wind</div>
              </div>
              <div className="text-sm font-bold text-slate-800">{weather.wind_speed.toFixed(1)} m/s</div>
            </div>
          )}

          {/* Weather Condition */}
          {weather.description && (
            <div className="bg-slate-50/80 rounded-md p-2 border border-slate-100/50">
              <div className="text-[10px] text-slate-600 font-medium mb-0.5">Condition</div>
              <div className="text-xs font-semibold text-slate-800 capitalize leading-tight">{weather.description}</div>
            </div>
          )}

          {/* PM2.5 */}
          {pollution.pm25 !== undefined && (
            <div className="bg-orange-50/80 rounded-md p-2 border border-orange-100/50">
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
                <div className="text-[10px] text-slate-600 font-medium">PM2.5</div>
              </div>
              <div className="text-sm font-bold text-slate-800">{pollution.pm25.toFixed(1)}</div>
              <div className="text-[9px] text-slate-500">µg/m³</div>
            </div>
          )}

          {/* PM10 */}
          {pollution.pm10 !== undefined && (
            <div className="bg-red-50/80 rounded-md p-2 border border-red-100/50">
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                <div className="text-[10px] text-slate-600 font-medium">PM10</div>
              </div>
              <div className="text-sm font-bold text-slate-800">{pollution.pm10.toFixed(1)}</div>
              <div className="text-[9px] text-slate-500">µg/m³</div>
            </div>
          )}
        </div>

        {/* Health Advisory */}
        {analysis.reasoning?.health_advisory && (
          <div className="mt-2 p-2 bg-red-50/80 border border-red-200/50 rounded-md">
            <div className="flex items-start gap-1.5">
              <AlertTriangle className="w-3 h-3 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-semibold text-red-800 mb-0.5">Health Advisory</div>
                <div className="text-[10px] text-red-700 leading-tight">{analysis.reasoning.health_advisory}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

