import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Send, MapPin, User } from 'lucide-react';
import { PollutionDetectionResponse } from '@/lib/api/pollution-detection';
import { AnalysisResponse } from '@/lib/api/pollution-analysis';
import PollutionDetectionPanel from './PollutionDetectionPanel';
import MarkdownRenderer from './MarkdownRenderer';
import travelApi from '@/lib/api/travel';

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
  analysisData?: { location: { lat: number; lng: number }; analysis: AnalysisResponse } | null;
  onTravelDataUpdate?: (travelData: any) => void;
  pendingLocation?: { lat: number; lng: number } | null; // Location being analyzed
}

const ChatInterface = ({ analysisData, onTravelDataUpdate, pendingLocation }: ChatInterfaceProps) => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi! I\'m PollutionAtlas, your healthy travel assistant. I can help you find the cleanest routes for your daily commute. Breathe easier, travel smarter. Where would you like to go today?',
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputEnabled, setInputEnabled] = useState(false);
  const [input, setInput] = useState('');
  const [userGpsLocation, setUserGpsLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showSuggestedQuestion, setShowSuggestedQuestion] = useState(false);
  const [isAnalyzingLocation, setIsAnalyzingLocation] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [chatLoadingMessageIndex, setChatLoadingMessageIndex] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastProcessedLocationRef = useRef<{ lat: number; lng: number } | null>(null); // Tracks processed analysis
  const lastPendingLocationRef = useRef<{ lat: number; lng: number } | null>(null); // Tracks shown location messages
  const loadingIntervalRef = useRef<number | null>(null);
  const chatLoadingIntervalRef = useRef<number | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Get user's GPS location on component mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserGpsLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Error getting user location:', error);
          // Don't show alert, just log the error
        }
      );
    }
  }, []);

  // Handle pending location - show coordinates and cycling loading message
  useEffect(() => {
    if (pendingLocation) {
      // Check if this is a new location using separate ref for location messages
      const locationKey = `${pendingLocation.lat.toFixed(6)},${pendingLocation.lng.toFixed(6)}`;
      const lastPendingKey = lastPendingLocationRef.current 
        ? `${lastPendingLocationRef.current.lat.toFixed(6)},${lastPendingLocationRef.current.lng.toFixed(6)}`
        : null;
      
      if (locationKey !== lastPendingKey) {
        // New location - mark as shown and add coordinates message
        lastPendingLocationRef.current = { lat: pendingLocation.lat, lng: pendingLocation.lng };
        setIsAnalyzingLocation(true);
        setLoadingMessageIndex(0);
        
        // Add location coordinates message
        const locationMessage: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: `📍 Location: ${pendingLocation.lat.toFixed(6)}, ${pendingLocation.lng.toFixed(6)}`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, locationMessage]);
        
        // Start cycling loading messages
        loadingIntervalRef.current = window.setInterval(() => {
          setLoadingMessageIndex((prev) => (prev + 1) % 2); // Cycle between 0 and 1
        }, 1500); // Change message every 1.5 seconds
      }
    } else {
      // No pending location - stop loading
      setIsAnalyzingLocation(false);
      if (loadingIntervalRef.current) {
        window.clearInterval(loadingIntervalRef.current);
        loadingIntervalRef.current = null;
      }
    }
    
    return () => {
      if (loadingIntervalRef.current) {
        window.clearInterval(loadingIntervalRef.current);
      }
    };
  }, [pendingLocation]);

  // Listen for analysis data updates from App.tsx
  useEffect(() => {
    if (analysisData) {
      const location = analysisData.location;
      const analysisResponse = analysisData.analysis;
      
      // Check if this is the same location we already processed (avoid duplicates)
      const locationKey = `${location.lat.toFixed(6)},${location.lng.toFixed(6)}`;
      const lastLocationKey = lastProcessedLocationRef.current 
        ? `${lastProcessedLocationRef.current.lat.toFixed(6)},${lastProcessedLocationRef.current.lng.toFixed(6)}`
        : null;
      
      if (locationKey === lastLocationKey) {
        // Same location, skip processing to avoid duplicates
        return;
      }
      
      // Mark this location as processed
      lastProcessedLocationRef.current = location;
      
      // Stop loading animation
      setIsAnalyzingLocation(false);
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
        loadingIntervalRef.current = null;
      }
      
      // Reset state for new location
      setInputEnabled(false);
      setShowSuggestedQuestion(false);
      
      // Format response for display - only show analysis, metrics are on map
      const locationName = analysisResponse.location.address || 
        `${analysisResponse.location.latitude.toFixed(4)}, ${analysisResponse.location.longitude.toFixed(4)}`;
      
      // Build response message - only analysis section (metrics shown on map)
      let responseContent = `## 📊 Air Quality Analysis for ${locationName}\n\n`;
      
      // Check if we have valid analysis data
      const hasReasoning = analysisResponse.reasoning && analysisResponse.reasoning.explanation;
      const hasEvidence = analysisResponse.evidence?.aqi_trend_summary;
      
      if (!hasReasoning && !hasEvidence) {
        // Fallback message if no analysis data available
        responseContent += `Analysis data is being processed. Please check the map for air quality metrics.\n\n`;
        if (analysisResponse.fused_data?.pollution?.aqi) {
          responseContent += `Current AQI: ${analysisResponse.fused_data.pollution.aqi}\n`;
        }
      } else {
        // Analysis
        if (analysisResponse.reasoning) {
          responseContent += `## Analysis\n\n`;
          if (analysisResponse.reasoning.explanation) {
            responseContent += `${analysisResponse.reasoning.explanation}\n\n`;
          }
          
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
      }
      
      const analysisMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
        locationName,
      };
      
      setMessages((prev) => [...prev, analysisMessage]);
      
      // Enable input field and show suggested question after successful response
      setInputEnabled(true);
      setShowSuggestedQuestion(true);
      
      // Focus input field after a short delay
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [analysisData]);

  // Handle sending chat messages
  const handleSend = async () => {
    if (!input.trim() || isLoading || !inputEnabled) return;
    
    let messageText = input.trim();
    
    // If the message is "Plan my travel for this location" and we have user GPS location and analysis data,
    // format it with coordinates
    if (messageText.toLowerCase().includes('plan my travel') && userGpsLocation && analysisData) {
      const fromLat = userGpsLocation.lat;
      const fromLng = userGpsLocation.lng;
      const toLat = analysisData.location.lat;
      const toLng = analysisData.location.lng;
      const locationName = analysisData.analysis.location.address || 
        `${toLat.toFixed(6)}, ${toLng.toFixed(6)}`;
      messageText = `Plan my travel from (${fromLat}, ${fromLng}) to ${locationName}`;
    } else if (messageText.toLowerCase().includes('plan my travel') && analysisData) {
      // Fallback: if no GPS location, use clicked location
      const toLat = analysisData.location.lat;
      const toLng = analysisData.location.lng;
      const locationName = analysisData.analysis.location.address || 
        `${toLat.toFixed(6)}, ${toLng.toFixed(6)}`;
      messageText = `Plan my travel to ${locationName}`;
    }
    
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setShowSuggestedQuestion(false);
    setIsLoading(true);
    setChatLoadingMessageIndex(0);
    
    // Start cycling chat loading messages
    chatLoadingIntervalRef.current = window.setInterval(() => {
      setChatLoadingMessageIndex((prev) => (prev + 1) % 3); // Cycle between 0, 1, 2
    }, 1500); // Change message every 1.5 seconds
    
    try {
      // Call travel API with session management
      // Include user GPS location if available
      const response = await travelApi.query(
        messageText,
        userGpsLocation?.lat,
        userGpsLocation?.lng
      );
      
      // Handle different response types
      let responseContent: string;
      
      if (response.type === 'chat' && response.response) {
        // Chat response
        responseContent = response.response;
      } else if (response.routes && Array.isArray(response.routes)) {
        // Route planning response - format for display
        const routeSummary = response.routes.map((r: any) => 
          `**${r.label} - ${r.name}**: ${r.duration} (${r.distance}), Air Quality: ${r.airQuality}`
        ).join('\n');
        responseContent = `## Route Options Found\n\n${routeSummary}\n\nRoutes have been displayed on the map. Check the travel panel for detailed explanations.`;
        
        // Pass to parent for map display
        if (onTravelDataUpdate) {
          onTravelDataUpdate(response);
        }
      } else {
        // Fallback
        responseContent = response.message || 'I apologize, but I couldn\'t process that request.';
      }
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      let errorContent = `Sorry, I couldn't process that request.`;
      
      if (error.isTimeoutError) {
        errorContent = `The request is taking longer than expected. This can happen when fetching routes and air quality data. Please wait a moment and try again, or the request may still be processing in the background.`;
      } else if (error.message) {
        errorContent = `Sorry, I couldn't process that request. ${error.message}`;
      }
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: errorContent,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      if (chatLoadingIntervalRef.current) {
        window.clearInterval(chatLoadingIntervalRef.current);
        chatLoadingIntervalRef.current = null;
      }
      inputRef.current?.focus();
    }
  };

  // Handle suggested question click
  const handleSuggestedQuestion = async () => {
    // Build query: "Plan my travel from [my coords] to pinned location"
    if (!analysisData) {
      return; // Can't proceed without pinned location
    }
    
    // Always try to get user location first if not available
    let currentUserLocation = userGpsLocation;
    
    if (!currentUserLocation && navigator.geolocation) {
      // Try to get location with a promise
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000, enableHighAccuracy: false });
        });
        currentUserLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        // Update state for future use
        setUserGpsLocation(currentUserLocation);
      } catch (error) {
        console.error('Error getting user location:', error);
        // If we can't get location, we can't proceed with "from" coordinates
        alert('Unable to get your location. Please enable location permissions and try again.');
        return;
      }
    }
    
    if (!currentUserLocation) {
      // If still no location, we can't create the query
      alert('Your location is required. Please enable location permissions.');
      return;
    }
    
    // Format: "Plan my travel from (userLat, userLng) to [pinned location address/name]"
    const fromLat = currentUserLocation.lat;
    const fromLng = currentUserLocation.lng;
    const pinnedLocationName = analysisData.analysis.location.address || 
      'pinned location';
    const question = `Plan my travel from (${fromLat}, ${fromLng}) to ${pinnedLocationName}`;
    
    setInput(question);
    setShowSuggestedQuestion(false);
    
    // Create user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setChatLoadingMessageIndex(0);
    
    // Start cycling chat loading messages
    chatLoadingIntervalRef.current = window.setInterval(() => {
      setChatLoadingMessageIndex((prev) => (prev + 1) % 3); // Cycle between 0, 1, 2
    }, 1500); // Change message every 1.5 seconds
    
    try {
      // Call travel API with session management
      // Include user GPS location if available
      const response = await travelApi.query(
        question,
        userGpsLocation?.lat,
        userGpsLocation?.lng
      );
      
      // Handle different response types
      let responseContent: string;
      
      if (response.type === 'chat' && response.response) {
        // Chat response
        responseContent = response.response;
      } else if (response.routes && Array.isArray(response.routes)) {
        // Route planning response - format for display
        const routeSummary = response.routes.map((r: any) => 
          `**${r.label} - ${r.name}**: ${r.duration} (${r.distance}), Air Quality: ${r.airQuality}`
        ).join('\n');
        responseContent = `## Route Options Found\n\n${routeSummary}\n\nRoutes have been displayed on the map. Check the travel panel for detailed explanations.`;
        
        // Pass to parent for map display
        if (onTravelDataUpdate) {
          onTravelDataUpdate(response);
        }
        
        // Navigate to travel route to show routes on map
        navigate('/travel');
      } else {
        // Fallback
        responseContent = response.message || 'I apologize, but I couldn\'t process that request.';
      }
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      let errorContent = `Sorry, I couldn't process that request.`;
      
      if (error.isTimeoutError) {
        errorContent = `The request is taking longer than expected. This can happen when fetching routes and air quality data. Please wait a moment and try again, or the request may still be processing in the background.`;
      } else if (error.message) {
        errorContent = `Sorry, I couldn't process that request. ${error.message}`;
      }
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: errorContent,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  // Handle Enter key press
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
                <User className="w-3.5 h-3.5 text-black" />
              </div>
            )}
          </div>
        ))}
        
        {/* Cycling loading message for location analysis */}
        {isAnalyzingLocation && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
            </div>
            <div className="bg-gradient-to-br from-slate-50 to-white backdrop-blur-md border border-slate-200/50 text-slate-800 px-4 py-3 rounded-2xl rounded-bl-none shadow-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {loadingMessageIndex === 0 ? 'Fetching routes' : 'Analysing weather'}
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Regular loading for chat messages with cycling messages and 3-dot animation */}
        {isLoading && !isAnalyzingLocation && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
            </div>
            <div className="bg-gradient-to-br from-slate-50 to-white backdrop-blur-md border border-slate-200/50 text-slate-800 px-4 py-3 rounded-2xl rounded-bl-none shadow-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {(() => {
                    const messages = [
                      'Loading routes',
                      'Analysing healthy route',
                      'Checking air quality',
                    ];
                    return messages[chatLoadingMessageIndex] || messages[0];
                  })()}
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1 h-1 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Question */}
      {showSuggestedQuestion && (
        <div className="px-3 pb-2">
          <button
            onClick={handleSuggestedQuestion}
            className="w-full px-3 py-2 text-xs text-left bg-gradient-to-r from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border border-primary/20 rounded-xl transition-all flex items-center gap-2 text-primary"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Plan my travel for this location</span>
          </button>
        </div>
      )}

      {/* Input Field */}
      <div className="p-3 border-t border-slate-200/50">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={inputEnabled ? "Ask me anything about this location..." : "Click on the map to analyze a location"}
            disabled={!inputEnabled || isLoading}
            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || !inputEnabled}
            className="p-2 bg-gradient-to-r from-primary via-primary to-[#0fd693] hover:from-[#0fd693] hover:via-primary hover:to-primary text-black rounded-xl transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;

