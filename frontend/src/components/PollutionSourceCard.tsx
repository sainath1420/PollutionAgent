import { AlertTriangle, MapPin, Clock, TrendingUp, Activity } from 'lucide-react';
import { PollutionSource } from '@/lib/api/pollution-detection';

interface PollutionSourceCardProps {
  source: PollutionSource;
  onTrack?: () => void;
}

const typeLabels: Record<PollutionSource['type'], string> = {
  illegal_dumping: 'Illegal Dumping',
  chemical_spill: 'Chemical Spill',
  industrial_emission: 'Industrial Emission',
  construction_dust: 'Construction Dust',
  vehicle_emission: 'Vehicle Emission',
};

const severityColors: Record<PollutionSource['severity'], { bg: string; text: string; border: string }> = {
  low: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  moderate: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  high: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  critical: { bg: 'bg-rose-100', text: 'text-rose-900', border: 'border-rose-300' },
};

export default function PollutionSourceCard({ source, onTrack }: PollutionSourceCardProps) {
  const severityStyle = severityColors[source.severity];
  const typeLabel = typeLabels[source.type];

  return (
    <div className={`p-3 rounded-xl border-2 ${severityStyle.bg} ${severityStyle.border} space-y-2`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className={`w-4 h-4 ${severityStyle.text}`} />
          <div>
            <h4 className={`text-xs font-bold ${severityStyle.text} capitalize`}>{typeLabel}</h4>
            <p className="text-[10px] text-slate-600 mt-0.5">{source.severity} severity</p>
          </div>
        </div>
        <div className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${severityStyle.text} ${severityStyle.bg}`}>
          {source.confidence}% confidence
        </div>
      </div>

      <p className="text-xs text-slate-700 leading-tight">{source.description}</p>

      <div className="flex items-center gap-4 text-[10px] text-slate-600">
        <div className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          <span>{source.location.lat.toFixed(4)}, {source.location.lng.toFixed(4)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>{new Date(source.detectedAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Data Sources */}
      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200">
        {source.sources.sensor && (
          <div className="p-1.5 bg-white/50 rounded-lg">
            <div className="flex items-center gap-1 mb-0.5">
              <Activity className="w-2.5 h-2.5 text-blue-600" />
              <span className="text-[9px] font-semibold text-slate-700">Sensor</span>
            </div>
            {source.sources.sensor.pm25 && (
              <p className="text-[9px] text-slate-600">PM2.5: {source.sources.sensor.pm25.toFixed(1)}</p>
            )}
            <p className="text-[9px] text-slate-500">{source.sources.sensor.confidence}%</p>
          </div>
        )}
        {source.sources.satellite && (
          <div className="p-1.5 bg-white/50 rounded-lg">
            <div className="flex items-center gap-1 mb-0.5">
              <TrendingUp className="w-2.5 h-2.5 text-green-600" />
              <span className="text-[9px] font-semibold text-slate-700">Satellite</span>
            </div>
            <p className="text-[9px] text-slate-600">
              {source.sources.satellite.anomalyDetected ? 'Anomaly' : 'Normal'}
            </p>
            <p className="text-[9px] text-slate-500">{source.sources.satellite.confidence}%</p>
          </div>
        )}
        {source.sources.municipal && (
          <div className="p-1.5 bg-white/50 rounded-lg">
            <div className="flex items-center gap-1 mb-0.5">
              <MapPin className="w-2.5 h-2.5 text-purple-600" />
              <span className="text-[9px] font-semibold text-slate-700">Municipal</span>
            </div>
            <p className="text-[9px] text-slate-600">{source.sources.municipal.status}</p>
            {source.sources.municipal.reportId && (
              <p className="text-[9px] text-slate-500">#{source.sources.municipal.reportId}</p>
            )}
          </div>
        )}
      </div>

      {/* AI Analysis */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center">
            <span className="text-[8px] font-bold text-primary">AI</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-700">AI Analysis</span>
          <span className="text-[9px] text-slate-500 ml-auto">
            Correlation: {source.aiAnalysis.correlationScore}%
          </span>
        </div>
        <p className="text-[10px] text-slate-700 mb-1.5">
          <span className="font-semibold">Risk:</span> {source.aiAnalysis.riskLevel}
        </p>
        {source.aiAnalysis.predictedSpread && (
          <div className="p-1.5 bg-white/50 rounded-lg">
            <p className="text-[9px] text-slate-600 mb-0.5">
              <span className="font-semibold">Predicted spread:</span> {source.aiAnalysis.predictedSpread.direction}
            </p>
            <p className="text-[9px] text-slate-600">
              {source.aiAnalysis.predictedSpread.distance}km • {source.aiAnalysis.predictedSpread.affectedArea.toFixed(2)}km²
            </p>
          </div>
        )}
        {source.aiAnalysis.recommendations.length > 0 && (
          <div className="mt-1.5">
            <p className="text-[9px] font-semibold text-slate-700 mb-1">Recommendations:</p>
            <ul className="space-y-0.5">
              {source.aiAnalysis.recommendations.slice(0, 2).map((rec, idx) => (
                <li key={idx} className="text-[9px] text-slate-600 flex items-start gap-1">
                  <span className="text-primary mt-0.5">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {onTrack && (
        <button
          onClick={onTrack}
          className="w-full mt-2 py-1.5 bg-primary/20 hover:bg-primary/30 text-primary text-xs font-semibold rounded-lg transition-all"
        >
          Track Source
        </button>
      )}
    </div>
  );
}

