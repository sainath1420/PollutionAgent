import axiosInstance from './axios-instance';

export interface PollutionSource {
  id: string;
  type: 'illegal_dumping' | 'chemical_spill' | 'industrial_emission' | 'construction_dust' | 'vehicle_emission';
  severity: 'low' | 'moderate' | 'high' | 'critical';
  location: {
    lat: number;
    lng: number;
  };
  detectedAt: string;
  confidence: number; // 0-100
  description: string;
  sources: {
    sensor?: {
      pm25?: number;
      pm10?: number;
      no2?: number;
      so2?: number;
      confidence: number;
    };
    satellite?: {
      anomalyDetected: boolean;
      imageDate: string;
      confidence: number;
    };
    municipal?: {
      reportId?: string;
      reportDate?: string;
      status: string;
    };
  };
  aiAnalysis: {
    correlationScore: number;
    riskLevel: string;
    recommendations: string[];
    predictedSpread?: {
      direction: string;
      distance: number; // in km
      affectedArea: number; // in km²
    };
  };
}

export interface PollutionDetectionQuery {
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  center?: {
    lat: number;
    lng: number;
  };
  radius?: number; // in km
  types?: PollutionSource['type'][];
  minSeverity?: PollutionSource['severity'];
}

export interface PollutionDetectionResponse {
  sources: PollutionSource[];
  summary: {
    total: number;
    byType: Record<string, number>;
    bySeverity: Record<string, number>;
    criticalAreas: Array<{
      location: { lat: number; lng: number };
      count: number;
      avgSeverity: string;
    }>;
  };
  aiInsights: {
    patterns: string[];
    trends: string[];
    recommendations: string[];
  };
}

// Mock data generator for development
const generateMockPollutionData = (location: { lat: number; lng: number }): PollutionDetectionResponse => {
  const sources: PollutionSource[] = [];
  const types: PollutionSource['type'][] = ['illegal_dumping', 'chemical_spill', 'industrial_emission', 'construction_dust', 'vehicle_emission'];
  const severities: PollutionSource['severity'][] = ['low', 'moderate', 'high', 'critical'];
  
  // Generate 2-4 random sources
  const numSources = Math.floor(Math.random() * 3) + 2;
  
  for (let i = 0; i < numSources; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const offsetLat = (Math.random() - 0.5) * 0.1;
    const offsetLng = (Math.random() - 0.5) * 0.1;
    
    sources.push({
      id: `source-${Date.now()}-${i}`,
      type,
      severity,
      location: {
        lat: location.lat + offsetLat,
        lng: location.lng + offsetLng,
      },
      detectedAt: new Date().toISOString(),
      confidence: Math.floor(Math.random() * 30) + 70,
      description: `Detected ${type.replace('_', ' ')} activity with ${severity} severity. AI analysis correlates sensor anomalies, satellite imagery patterns, and municipal reports.`,
      sources: {
        sensor: {
          pm25: Math.random() * 100 + 20,
          pm10: Math.random() * 150 + 30,
          no2: Math.random() * 80 + 10,
          so2: Math.random() * 50 + 5,
          confidence: Math.floor(Math.random() * 20) + 75,
        },
        satellite: {
          anomalyDetected: true,
          imageDate: new Date().toISOString(),
          confidence: Math.floor(Math.random() * 15) + 80,
        },
        municipal: {
          reportId: `RPT-${Math.floor(Math.random() * 10000)}`,
          reportDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: severity === 'critical' ? 'Under Investigation' : 'Reported',
        },
      },
      aiAnalysis: {
        correlationScore: Math.floor(Math.random() * 20) + 75,
        riskLevel: severity === 'critical' ? 'High Risk' : severity === 'high' ? 'Moderate Risk' : 'Low Risk',
        recommendations: [
          'Monitor air quality sensors in surrounding area',
          'Coordinate with municipal authorities for investigation',
          'Alert nearby residents if severity increases',
        ],
        predictedSpread: {
          direction: ['North', 'South', 'East', 'West', 'Northeast', 'Northwest'][Math.floor(Math.random() * 6)],
          distance: Math.random() * 5 + 1,
          affectedArea: Math.random() * 10 + 2,
        },
      },
    });
  }
  
  const byType: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  
  sources.forEach(source => {
    byType[source.type] = (byType[source.type] || 0) + 1;
    bySeverity[source.severity] = (bySeverity[source.severity] || 0) + 1;
  });
  
  return {
    sources,
    summary: {
      total: sources.length,
      byType,
      bySeverity,
      criticalAreas: sources
        .filter(s => s.severity === 'critical' || s.severity === 'high')
        .map(s => ({
          location: s.location,
          count: 1,
          avgSeverity: s.severity,
        })),
    },
    aiInsights: {
      patterns: [
        'Multiple sources detected in industrial zone',
        'Correlation between sensor spikes and satellite anomalies',
        'Temporal pattern suggests recurring incidents',
      ],
      trends: [
        'Pollution levels increasing over past 7 days',
        'New sources appearing in previously clean areas',
      ],
      recommendations: [
        'Deploy additional sensors in high-risk zones',
        'Schedule satellite imagery review for anomaly confirmation',
        'Coordinate with environmental agencies for rapid response',
      ],
    },
  };
};

const pollutionDetectionApi = {
  detect: async (query: PollutionDetectionQuery): Promise<PollutionDetectionResponse> => {
    try {
      return await axiosInstance.post('/pollution/detect', query);
    } catch (error) {
      // Fallback to mock data if backend is not available
      console.warn('Backend API unavailable, using mock data');
      const location = query.center || { lat: 20.5937, lng: 78.9629 };
      return generateMockPollutionData(location);
    }
  },

  analyze: async (location: { lat: number; lng: number }, radius: number = 5): Promise<PollutionDetectionResponse> => {
    try {
      return await axiosInstance.post('/pollution/analyze', { location, radius });
    } catch (error) {
      // Fallback to mock data if backend is not available
      console.warn('Backend API unavailable, using mock data');
      return generateMockPollutionData(location);
    }
  },

  track: async (sourceId: string): Promise<PollutionSource> => {
    return axiosInstance.get(`/pollution/track/${sourceId}`);
  },
};

export default pollutionDetectionApi;

