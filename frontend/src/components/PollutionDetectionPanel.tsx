import { useState } from 'react';
import { AlertTriangle, MapPin, TrendingUp, Sparkles, Filter } from 'lucide-react';
import { PollutionDetectionResponse, PollutionSource } from '@/lib/api/pollution-detection';
import PollutionSourceCard from './PollutionSourceCard';

interface PollutionDetectionPanelProps {
  detectionData: PollutionDetectionResponse;
  onSourceClick?: (source: PollutionSource) => void;
}

export default function PollutionDetectionPanel({ detectionData, onSourceClick }: PollutionDetectionPanelProps) {
  const [filter, setFilter] = useState<{ type?: string; severity?: string }>({});

  const filteredSources = detectionData.sources.filter(source => {
    if (filter.type && source.type !== filter.type) return false;
    if (filter.severity && source.severity !== filter.severity) return false;
    return true;
  });

  const criticalCount = detectionData.summary.bySeverity.critical || 0;
  const highCount = detectionData.summary.bySeverity.high || 0;

  return (
    <div className="space-y-3">
      {/* Header with Summary */}
      <div className="p-3 bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border border-red-200">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-red-500/30 to-orange-500/20 border border-red-400/40 flex items-center justify-center">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Pollution Detection</h3>
          <span className="ml-auto px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
            {detectionData.summary.total} sources
          </span>
        </div>
        
        {(criticalCount > 0 || highCount > 0) && (
          <div className="flex items-center gap-3 text-xs">
            {criticalCount > 0 && (
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                <span className="text-rose-700 font-semibold">{criticalCount} Critical</span>
              </div>
            )}
            {highCount > 0 && (
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span className="text-red-700 font-semibold">{highCount} High</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Insights */}
      {detectionData.aiInsights && (
        <div className="p-3 bg-gradient-to-br from-primary/10 to-blue-50 rounded-xl border border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h4 className="text-xs font-bold text-slate-800">AI Insights</h4>
          </div>
          {detectionData.aiInsights.patterns.length > 0 && (
            <div className="mb-2">
              <p className="text-[10px] font-semibold text-slate-600 mb-1">Patterns Detected:</p>
              <ul className="space-y-0.5">
                {detectionData.aiInsights.patterns.slice(0, 2).map((pattern, idx) => (
                  <li key={idx} className="text-[10px] text-slate-700 flex items-start gap-1">
                    <span className="text-primary mt-0.5">•</span>
                    <span>{pattern}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {detectionData.aiInsights.recommendations.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-slate-600 mb-1">Recommendations:</p>
              <p className="text-[10px] text-slate-700">{detectionData.aiInsights.recommendations[0]}</p>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2">
        <Filter className="w-3.5 h-3.5 text-slate-500" />
        <select
          value={filter.type || ''}
          onChange={(e) => setFilter({ ...filter, type: e.target.value || undefined })}
          className="flex-1 text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">All Types</option>
          <option value="illegal_dumping">Illegal Dumping</option>
          <option value="chemical_spill">Chemical Spill</option>
          <option value="industrial_emission">Industrial Emission</option>
          <option value="construction_dust">Construction Dust</option>
          <option value="vehicle_emission">Vehicle Emission</option>
        </select>
        <select
          value={filter.severity || ''}
          onChange={(e) => setFilter({ ...filter, severity: e.target.value || undefined })}
          className="flex-1 text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="moderate">Moderate</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Sources List */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredSources.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs">
            No pollution sources found
          </div>
        ) : (
          filteredSources.map((source) => (
            <div
              key={source.id}
              onClick={() => onSourceClick?.(source)}
              className="cursor-pointer transition-transform hover:scale-[1.02]"
            >
              <PollutionSourceCard source={source} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

