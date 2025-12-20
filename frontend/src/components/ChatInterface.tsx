import { useState, useRef, useEffect } from 'react';
import { Send, Plus, Mic, Sparkles } from 'lucide-react';
import travelApi, { TravelResponse } from '@/lib/api/travel';
import pollutionDetectionApi, { PollutionDetectionResponse } from '@/lib/api/pollution-detection';
import pollutionAnalysisApi, { AnalysisResponse } from '@/lib/api/pollution-analysis';
import WeatherMetrics from './WeatherMetrics';
import PollutionDetectionPanel from './PollutionDetectionPanel';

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
  onRouteUpdate?: (route: TravelResponse) => void;
  onLocationReceived?: (location: { lat: number; lng: number }) => void;
  onPollutionDataUpdate?: (sources: any[]) => void;
}

const ChatInterface = ({ onRouteUpdate, onLocationReceived, onPollutionDataUpdate }: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi! I\'m PollutionAgent, your healthy travel assistant. I can help you find the cleanest routes for your daily commute. Where would you like to go today?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
          
          // Build comprehensive response message
          let responseContent = `📊 **Air Quality Analysis for ${locationName}**\n\n`;
          
          // Pollution data
          if (pollution.aqi) {
            const aqiLevel = pollution.aqi_level || 'Unknown';
            responseContent += `**Air Quality Index:** ${pollution.aqi} (${aqiLevel})\n`;
          }
          
          if (pollution.pm25) {
            responseContent += `**PM2.5:** ${pollution.pm25} µg/m³\n`;
          }
          if (pollution.pm10) {
            responseContent += `**PM10:** ${pollution.pm10} µg/m³\n`;
          }
          if (pollution.no2) {
            responseContent += `**NO₂:** ${pollution.no2} µg/m³\n`;
          }
          
          // Weather data
          if (weather.temperature) {
            responseContent += `\n**Weather:** ${weather.temperature}°C`;
            if (weather.wind_speed) {
              responseContent += `, Wind: ${weather.wind_speed} m/s`;
            }
            if (weather.description) {
              responseContent += `, ${weather.description}`;
            }
            responseContent += `\n`;
          }
          
          // Reasoning
          if (analysisResponse.reasoning) {
            responseContent += `\n**Analysis:**\n${analysisResponse.reasoning.explanation}\n`;
            if (analysisResponse.reasoning.primary_cause) {
              responseContent += `\n**Primary Cause:** ${analysisResponse.reasoning.primary_cause}\n`;
            }
            if (analysisResponse.reasoning.health_advisory) {
              responseContent += `\n⚠️ **Health Advisory:** ${analysisResponse.reasoning.health_advisory}\n`;
            }
          }
          
          // Evidence summary
          if (analysisResponse.evidence) {
            responseContent += `\n**Evidence Summary:**\n${analysisResponse.evidence.aqi_trend_summary}\n`;
          }
          
          // Format weather data for WeatherMetrics component
          const weatherData = {
            current: {
              temperature_2m: weather.temperature || 0,
              apparent_temperature: weather.temperature || 0,
              relative_humidity_2m: weather.humidity || 0,
              wind_speed_10m: (weather.wind_speed || 0) * 3.6, // Convert m/s to km/h
              wind_direction_10m: weather.wind_direction || 0,
              wind_gusts_10m: (weather.wind_speed || 0) * 3.6,
              pressure_msl: weather.pressure || 0,
              surface_pressure: weather.pressure || 0,
              cloud_cover: 0,
              weather_code: 0,
              precipitation: 0,
              is_day: 1,
            },
          };
          
          // Format air quality data for WeatherMetrics component
          const airQualityData = {
            current: {
              us_aqi: pollution.aqi,
              pm2_5: pollution.pm25,
              pm10: pollution.pm10,
              nitrogen_dioxide: pollution.no2,
              ozone: pollution.o3,
              carbon_monoxide: pollution.co,
              sulphur_dioxide: pollution.so2,
            },
          };
          
          const analysisMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: responseContent,
            timestamp: new Date(),
            weatherData,
            airQualityData,
            locationName,
          };
          
          setMessages((prev) => [...prev, analysisMessage]);
          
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

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Check for pollution detection queries
      const pollutionKeywords = ['pollution', 'detect', 'source', 'spill', 'dumping', 'emission', 'contamination', 'hazard'];
      const isPollutionQuery = pollutionKeywords.some(keyword => 
        input.toLowerCase().includes(keyword)
      );

      if (isPollutionQuery) {
        // Try to extract location from query or use a default
        const locationMatch = input.match(/(\d+\.?\d*)[,\s]+(\d+\.?\d*)/);
        let location = { lat: 20.5937, lng: 78.9629 }; // Default to India center
        
        if (locationMatch) {
          location = { lat: parseFloat(locationMatch[1]), lng: parseFloat(locationMatch[2]) };
        }
        
        try {
          const pollutionData = await detectPollution(location, 15);
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `🔍 AI-powered pollution detection analysis complete. Found ${pollutionData.summary.total} source(s) by correlating sensor data, satellite imagery, and municipal records.`,
            timestamp: new Date(),
            pollutionData,
          };

          setMessages(prev => [...prev, assistantMessage]);
          
          // Update map with pollution sources
          if (onPollutionDataUpdate && pollutionData.sources.length > 0) {
            onPollutionDataUpdate(pollutionData.sources);
          }
        } catch (error: any) {
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `Sorry, I couldn't perform pollution detection. ${error.message}`,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, errorMessage]);
        }
        return;
      }

      // Extract start and destination from user message (simple parsing)
      // In a real app, you'd use NLP or structured input
      const query = parseTravelQuery(input.trim());
      
      if (query) {
        const response = await travelApi.query(query);
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.message || `I found ${response.routes.length} route(s). The recommended route takes ${response.recommendedRoute.duration} minutes and has ${response.recommendedRoute.pollutionLevel} pollution exposure.`,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, assistantMessage]);
        
        if (onRouteUpdate) {
          onRouteUpdate(response);
        }
      } else {
        // Fallback response if parsing fails
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'I can help you find the best route based on pollution levels, or detect pollution sources in an area. Try: "detect pollution near me" or "find route from A to B"',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, assistantMessage]);
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or check your connection.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const parseTravelQuery = (text: string): { startLocation: string; destination: string } | null => {
    // Simple parsing - look for "from X to Y" or "X to Y" patterns
    const fromToMatch = text.match(/(?:from|go from)\s+(.+?)\s+(?:to|towards|→)\s+(.+)/i);
    if (fromToMatch) {
      return {
        startLocation: fromToMatch[1].trim(),
        destination: fromToMatch[2].trim(),
      };
    }

    const toMatch = text.match(/(.+?)\s+(?:to|towards|→)\s+(.+)/i);
    if (toMatch) {
      return {
        startLocation: toMatch[1].trim(),
        destination: toMatch[2].trim(),
      };
    }

    return null;
  };

  const detectPollution = async (location: { lat: number; lng: number }, radius: number = 10) => {
    try {
      setIsLoading(true);
      const response = await pollutionDetectionApi.analyze(location, radius);
      return response;
    } catch (error: any) {
      console.error('Error detecting pollution:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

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
              <p className="text-xs leading-relaxed whitespace-pre-wrap mb-2">{message.content}</p>
              {message.weatherData && message.weatherData.current && (
                <div className="mt-2 pt-2 border-t border-slate-200/50">
                  <WeatherMetrics
                    weather={message.weatherData}
                    airQuality={message.airQualityData}
                    locationName={message.locationName}
                  />
                </div>
              )}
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

      {/* Input Area */}
      <div className="p-2 border-t border-slate-200/50">
        <div className="w-full bg-gradient-to-br from-slate-50 to-white backdrop-blur-xl border border-slate-200/50 rounded-2xl shadow-xl flex items-center p-1.5 gap-1.5 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
          <button className="p-1.5 text-slate-500 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-all">
            <Plus className="w-4 h-4" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask for a cleaner route..."
            className="flex-1 bg-transparent border-none text-slate-800 placeholder:text-slate-400 focus:ring-0 px-2 py-1.5 text-sm outline-none"
            disabled={isLoading}
          />
          <button className="p-1.5 text-slate-500 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-all">
            <Mic className="w-4 h-4" />
          </button>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-gradient-to-r from-primary via-primary to-[#0fd693] hover:from-[#0fd693] hover:via-primary hover:to-primary text-black p-1.5 rounded-xl transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;

