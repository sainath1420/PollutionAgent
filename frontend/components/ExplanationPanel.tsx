'use client'

import { ReasoningResult } from '@/types'

interface ExplanationPanelProps {
  reasoning: ReasoningResult
}

export function ExplanationPanel({ reasoning }: ExplanationPanelProps) {
  return (
    <div className="space-y-4">
      {/* Explanation */}
      <div className="bg-gray-50 rounded p-4">
        <h3 className="font-semibold mb-2">Explanation</h3>
        <p className="text-sm text-gray-700 whitespace-pre-wrap">
          {reasoning.explanation}
        </p>
      </div>

      {/* Primary Cause */}
      <div className="bg-yellow-50 rounded p-4">
        <h3 className="font-semibold mb-2">🔍 Primary Cause</h3>
        <p className="text-sm">{reasoning.primary_cause}</p>
      </div>

      {/* Secondary Factors */}
      {reasoning.secondary_factors.length > 0 && (
        <div className="bg-blue-50 rounded p-4">
          <h3 className="font-semibold mb-2">📋 Secondary Factors</h3>
          <ul className="list-disc list-inside text-sm space-y-1">
            {reasoning.secondary_factors.map((factor, index) => (
              <li key={index}>{factor}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Sources */}
      {reasoning.sources.length > 0 && (
        <div className="bg-green-50 rounded p-4">
          <h3 className="font-semibold mb-2">🏭 Identified Sources</h3>
          <div className="flex flex-wrap gap-2">
            {reasoning.sources.map((source, index) => (
              <span
                key={index}
                className="bg-green-200 text-green-800 px-2 py-1 rounded text-xs"
              >
                {source}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Confidence Score */}
      <div className="bg-purple-50 rounded p-4">
        <h3 className="font-semibold mb-2">📊 Confidence Score</h3>
        <div className="flex items-center space-x-2">
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full"
              style={{ width: `${reasoning.confidence_score}%` }}
            />
          </div>
          <span className="text-sm font-semibold">
            {reasoning.confidence_score.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Health Advisory */}
      {reasoning.health_advisory && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded p-4">
          <h3 className="font-semibold mb-2 text-red-800">⚠️ Health Advisory</h3>
          <p className="text-sm text-red-700">{reasoning.health_advisory}</p>
        </div>
      )}
    </div>
  )
}

