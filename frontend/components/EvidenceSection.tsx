'use client'

import { Evidence } from '@/types'

interface EvidenceSectionProps {
  evidence: Evidence
}

export function EvidenceSection({ evidence }: EvidenceSectionProps) {
  return (
    <div className="space-y-4">
      {/* AQI Trend Summary */}
      <div className="bg-gray-50 rounded p-4">
        <h3 className="font-semibold mb-2">📈 AQI Trend Summary</h3>
        <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
          {evidence.aqi_trend_summary}
        </pre>
      </div>

      {/* Confidence Score */}
      <div className="bg-blue-50 rounded p-4">
        <h3 className="font-semibold mb-2">📊 Evidence Confidence</h3>
        <div className="flex items-center space-x-2">
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full"
              style={{ width: `${evidence.confidence_score}%` }}
            />
          </div>
          <span className="text-sm font-semibold">
            {evidence.confidence_score.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Data Sources */}
      <div className="bg-green-50 rounded p-4">
        <h3 className="font-semibold mb-2">📚 Data Sources</h3>
        <ul className="list-disc list-inside text-sm space-y-1">
          {evidence.data_sources.map((source, index) => (
            <li key={index}>{source}</li>
          ))}
        </ul>
      </div>

      {/* Satellite Image Placeholder */}
      {evidence.satellite_image_url ? (
        <div className="bg-gray-50 rounded p-4">
          <h3 className="font-semibold mb-2">🛰️ Satellite View</h3>
          <img
            src={evidence.satellite_image_url}
            alt="Satellite pollution overlay"
            className="w-full rounded"
          />
        </div>
      ) : (
        <div className="bg-gray-50 rounded p-4">
          <h3 className="font-semibold mb-2">🛰️ Satellite View</h3>
          <div className="text-sm text-gray-500 text-center py-8">
            Satellite data not available (requires Google Earth Engine integration)
          </div>
        </div>
      )}

      {/* Reasoning Trace (Collapsible) */}
      <details className="bg-gray-50 rounded p-4">
        <summary className="font-semibold cursor-pointer">
          🔍 Reasoning Trace (Technical)
        </summary>
        <pre className="mt-2 text-xs text-gray-600 overflow-auto max-h-64">
          {JSON.stringify(evidence.reasoning_trace, null, 2)}
        </pre>
      </details>
    </div>
  )
}

