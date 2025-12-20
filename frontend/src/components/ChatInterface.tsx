import { useState, useRef, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { PollutionDetectionResponse } from '@/lib/api/pollution-detection';
import pollutionAnalysisApi, { AnalysisResponse } from '@/lib/api/pollution-analysis';
import PollutionDetectionPanel from './PollutionDetectionPanel';
import MarkdownRenderer from './MarkdownRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  weatherData?: any;
  airQualityData?: any;
  locationName?: string;
  pollutionData?: PollutionDetectionResponse;
}

interface ChatInterfaceProps {
  onLocationReceived?: (location: { lat: number; lng: number }) => void;
  onAnalysisDataUpdate?: (location: { lat: number; lng: number }, analysis: AnalysisResponse) => void;
}

const ChatInterface = ({ onLocationReceived, onAnalysisDataUpdate }: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi! I\'m PollutionAtlas, your healthy travel assistant. I can help you find the cleanest routes for your daily commute. Breathe easier, travel smarter. Where would you like to go today?',
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Listen for location updates from map
  useEffect(() => {
    if (onLocationReceived) {
      // This will be called from App.tsx when map is clicked
      const handleLocationMessage = async (location: { lat: number; lng: number }) => {
        const locationMessage: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: `📍 Location pinned: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, locationMessage]);
        
        // Call backend /api/analyze endpoint
        try {
          setIsLoading(true);
          
          // Call backend analyze API
          const analysisResponse = await pollutionAnalysisApi.analyze(location);
          
          // Extract data from fused_data (backend structure)
          const pollution = analysisResponse.fused_data.pollution;
          const weather = analysisResponse.fused_data.weather;
          
          // Format response for display
          const locationName = analysisResponse.location.address || 
            `${analysisResponse.location.latitude.toFixed(4)}, ${analysisResponse.location.longitude.toFixed(4)}`;
          
          // Build comprehensive response message with proper markdown formatting
          let responseContent = `## 📊 Air Quality Analysis for ${locationName}\n\n`;
          
          // Air Quality Index
          if (pollution.aqi) {
            const aqiLevel = pollution.aqi_level || 'Unknown';
            responseContent += `### Air Quality Index\n`;
            responseContent += `**AQI:** ${pollution.aqi} (${aqiLevel})\n\n`;
          }
          
          // Pollution Metrics
          if (pollution.pm25 || pollution.pm10 || pollution.no2 || pollution.o3 || pollution.co || pollution.so2) {
            responseContent += `### Pollution Metrics\n`;
            if (pollution.pm25) {
              responseContent += `- **PM2.5:** ${pollution.pm25.toFixed(2)} µg/m³\n`;
            }
            if (pollution.pm10) {
              responseContent += `- **PM10:** ${pollution.pm10.toFixed(2)} µg/m³\n`;
            }
            if (pollution.no2) {
              responseContent += `- **NO₂:** ${pollution.no2.toFixed(2)} µg/m³\n`;
            }
            if (pollution.o3) {
              responseContent += `- **O₃:** ${pollution.o3.toFixed(2)} µg/m³\n`;
            }
            if (pollution.co) {
              responseContent += `- **CO:** ${pollution.co.toFixed(2)} µg/m³\n`;
            }
            if (pollution.so2) {
              responseContent += `- **SO₂:** ${pollution.so2.toFixed(2)} µg/m³\n`;
            }
            responseContent += `\n`;
          }
          
          // Weather Conditions
          if (weather.temperature !== undefined || weather.humidity !== undefined || weather.wind_speed !== undefined) {
            responseContent += `### Weather Conditions\n`;
            if (weather.temperature !== undefined) {
              responseContent += `- **Temperature:** ${weather.temperature.toFixed(1)}°C\n`;
            }
            if (weather.humidity !== undefined) {
              responseContent += `- **Humidity:** ${weather.humidity}%\n`;
            }
            if (weather.wind_speed !== undefined) {
              responseContent += `- **Wind Speed:** ${weather.wind_speed.toFixed(2)} m/s`;
              if (weather.wind_direction !== undefined) {
                responseContent += ` (${weather.wind_direction}°)`;
              }
              responseContent += `\n`;
            }
            if (weather.pressure !== undefined) {
              responseContent += `- **Pressure:** ${weather.pressure.toFixed(1)} hPa\n`;
            }
            if (weather.visibility !== undefined) {
              responseContent += `- **Visibility:** ${(weather.visibility / 1000).toFixed(1)} km\n`;
            }
            if (weather.description) {
              responseContent += `- **Condition:** ${weather.description}\n`;
            }
            responseContent += `\n`;
          }
          
          // Trend and Anomaly
          if (analysisResponse.fused_data.trend || analysisResponse.fused_data.anomaly_detected) {
            responseContent += `### Status\n`;
            if (analysisResponse.fused_data.trend) {
              const trendEmoji = analysisResponse.fused_data.trend === '↑' ? '📈' : 
                                analysisResponse.fused_data.trend === '↓' ? '📉' : '➡️';
              responseContent += `- **Trend:** ${trendEmoji} ${analysisResponse.fused_data.trend === '↑' ? 'Spike detected' : 
                                analysisResponse.fused_data.trend === '↓' ? 'Decreasing' : 'Stable'}\n`;
            }
            if (analysisResponse.fused_data.anomaly_detected) {
              responseContent += `- **Anomaly:** ⚠️ Detected\n`;
            }
            responseContent += `\n`;
          }
          
          // Baseline Comparison
          if (analysisResponse.fused_data.baseline_comparison) {
            const baseline = analysisResponse.fused_data.baseline_comparison;
            responseContent += `### Baseline Comparison\n`;
            if (baseline.pm25) {
              const change = baseline.pm25.percentage_change > 0 ? '+' : '';
              responseContent += `- **PM2.5:** ${change}${baseline.pm25.percentage_change.toFixed(1)}% from baseline\n`;
            }
            if (baseline.pm10) {
              const change = baseline.pm10.percentage_change > 0 ? '+' : '';
              responseContent += `- **PM10:** ${change}${baseline.pm10.percentage_change.toFixed(1)}% from baseline\n`;
            }
            if (baseline.no2) {
              const change = baseline.no2.percentage_change > 0 ? '+' : '';
              responseContent += `- **NO₂:** ${change}${baseline.no2.percentage_change.toFixed(1)}% from baseline\n`;
            }
            responseContent += `\n`;
          }
          
          // Analysis
          if (analysisResponse.reasoning) {
            responseContent += `## Analysis\n\n`;
            responseContent += `${analysisResponse.reasoning.explanation}\n\n`;
            
            if (analysisResponse.reasoning.primary_cause) {
              responseContent += `### Primary Cause\n`;
              responseContent += `${analysisResponse.reasoning.primary_cause}\n\n`;
            }
            
            if (analysisResponse.reasoning.secondary_factors && analysisResponse.reasoning.secondary_factors.length > 0) {
              responseContent += `### Contributing Factors\n`;
              analysisResponse.reasoning.secondary_factors.forEach(factor => {
                responseContent += `- ${factor}\n`;
              });
              responseContent += `\n`;
            }
            
            if (analysisResponse.reasoning.sources && analysisResponse.reasoning.sources.length > 0) {
              responseContent += `### Identified Sources\n`;
              analysisResponse.reasoning.sources.forEach(source => {
                responseContent += `- ${source}\n`;
              });
              responseContent += `\n`;
            }
            
            if (analysisResponse.reasoning.health_advisory) {
              responseContent += `### ⚠️ Health Advisory\n`;
              responseContent += `${analysisResponse.reasoning.health_advisory}\n\n`;
            }
          }
          
          // Evidence Summary
          if (analysisResponse.evidence?.aqi_trend_summary) {
            responseContent += `## Evidence Summary\n\n`;
            responseContent += `${analysisResponse.evidence.aqi_trend_summary}\n`;
          }
          
          const analysisMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: responseContent,
            timestamp: new Date(),
            locationName,
          };
          
          setMessages((prev) => [...prev, analysisMessage]);
          
          // Pass analysis data to parent for map display
          if (onAnalysisDataUpdate) {
            onAnalysisDataUpdate(location, analysisResponse);
          }
          
        } catch (error: any) {
          console.error('Error analyzing location:', error);
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `Sorry, I couldn't analyze this location. ${error.message || 'Please try again.'}`,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, errorMessage]);
        } finally {
          setIsLoading(false);
        }
      };
      
      // Store handler for App.tsx to call
      (window as any).handleMapLocationMessage = handleLocationMessage;
    }
  }, [onLocationReceived]);



  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-end gap-2 ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
              </div>
            )}
            <div
              className={`px-3 py-2 rounded-2xl shadow-lg max-w-[85%] ${
                message.role === 'user'
                  ? 'bg-gradient-to-br from-primary via-primary to-[#0fd693] text-black rounded-br-none shadow-lg shadow-primary/20'
                  : 'bg-gradient-to-br from-slate-50 to-white backdrop-blur-md border border-slate-200/50 text-slate-800 rounded-bl-none'
              }`}
            >
              <div className="text-xs leading-relaxed">
                <MarkdownRenderer content={message.content} />
              </div>
              {message.pollutionData && (
                <div className="mt-2 pt-2 border-t border-slate-200/50">
                  <PollutionDetectionPanel detectionData={message.pollutionData} />
                </div>
              )}
            </div>
            {message.role === 'user' && (
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary to-[#0fd693] flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                <span className="text-black text-[10px] font-bold">U</span>
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="bg-gradient-to-br from-slate-50 to-white backdrop-blur-md border border-slate-200/50 text-slate-800 px-3 py-2 rounded-2xl rounded-bl-none shadow-lg">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-lg shadow-primary/50" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-lg shadow-primary/50" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-lg shadow-primary/50" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

    </div>
  );
};

export default ChatInterface;

