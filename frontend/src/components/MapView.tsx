import { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleMap, Marker, useJsApiLoader, Circle } from '@react-google-maps/api';
import { Route } from '@/lib/api/travel';
import { Navigation, ZoomIn, ZoomOut, Leaf, Wind, AlertTriangle } from 'lucide-react';
import { PollutionSource } from '@/lib/api/pollution-detection';
import { AnalysisResponse } from '@/lib/api/pollution-analysis';
import AnalysisMapCard from './AnalysisMapCard';
import LoadingSpinner from './LoadingSpinner';

const typeLabels: Record<PollutionSource['type'], string> = {
  illegal_dumping: 'Illegal Dumping',
  chemical_spill: 'Chemical Spill',
  industrial_emission: 'Industrial Emission',
  construction_dust: 'Construction Dust',
  vehicle_emission: 'Vehicle Emission',
};

interface MapViewProps {
  route?: Route;
  routes?: Array<{
    id: string;
    name: string;
    geometry: {
      coordinates: number[][]; // [lng, lat] pairs
    };
    color: string;
    label: string;
    airQuality?: string;
    duration?: string;
    distance?: string;
    trafficLevel?: string;
    isRecommended?: boolean;
  }>;
  startLocation?: { lat: number; lng: number };
  destination?: { lat: number; lng: number };
  startLabel?: string; // Label for start location
  endLabel?: string; // Label for destination
  onMapClick?: (location: { lat: number; lng: number }) => void;
  pollutionSources?: PollutionSource[];
  analysisData?: { location: { lat: number; lng: number }; analysis: AnalysisResponse } | null;
  onAnalysisCardClose?: () => void;
  resetKey?: string | number; // Key to force reset when route changes
  selectedRouteId?: string | null; // Selected route ID to highlight
  travelData?: any; // Full travel data for AQI info
}

const libraries: ("drawing" | "geometry" | "places" | "visualization" | "marker")[] = ['places', 'geometry', 'marker'];

// Constants outside component to prevent recreation on every render
const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 }; // Center of India
const DEFAULT_ZOOM = 5;

const MapView = ({ route, routes, startLocation, destination, startLabel, endLabel, onMapClick, pollutionSources = [], analysisData, onAnalysisCardClose, resetKey, selectedRouteId, travelData }: MapViewProps) => {
  const mapRef = useRef<google.maps.Map | null>(null);
  const directionsServiceRef = useRef<google.maps.DirectionsService | null>(null);
  const directionsRenderersRef = useRef<google.maps.DirectionsRenderer[]>([]);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [currentLocation, setCurrentLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [clickedPin, setClickedPin] = useState<google.maps.LatLngLiteral | null>(null);
  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>(DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState<number>(DEFAULT_ZOOM);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
  const [routesCalculated, setRoutesCalculated] = useState(false);
  const [isProcessingClick, setIsProcessingClick] = useState(false); // Prevent multiple clicks
  const shouldUpdateZoom = useRef(false); // Flag to control when to update zoom prop
  const lastResetKey = useRef<number | string | undefined>(undefined); // Track last reset key to prevent duplicate resets

  // Reset map state when resetKey changes (route change)
  useEffect(() => {
    // Only reset if resetKey has actually changed
    if (resetKey !== undefined && resetKey !== lastResetKey.current) {
      lastResetKey.current = resetKey;
      
      // Reset all map state
      setClickedPin(null);
      setMapCenter(DEFAULT_CENTER);
      setMapZoom(DEFAULT_ZOOM);
      setCurrentLocation(null);
      
      // Reset map view
      if (mapRef.current) {
        mapRef.current.setCenter(DEFAULT_CENTER);
        mapRef.current.setZoom(DEFAULT_ZOOM);
      }
      
      // Close analysis card if open
      if (onAnalysisCardClose) {
        onAnalysisCardClose();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]); // Only depend on resetKey

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries,
  });

  const clearRenderers = useCallback(() => {
    directionsRenderersRef.current.forEach(renderer => renderer.setMap(null));
    directionsRenderersRef.current = [];
    markersRef.current.forEach(marker => {
      if (marker.map) {
        marker.map = null;
      }
    });
    markersRef.current = [];
  }, []);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    directionsServiceRef.current = new google.maps.DirectionsService();
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  // Handle map click to drop a pin (only one pin at a time)
  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    // Prevent multiple clicks while processing
    if (isProcessingClick) {
      return;
    }

    if (e.latLng) {
      const location = {
        lat: e.latLng.lat(),
        lng: e.latLng.lng(),
      };
      
      // Set processing flag
      setIsProcessingClick(true);
      
      // Replace previous pin with new one (only one pin at a time)
      setClickedPin(location);
      
      // Zoom in to the clicked location - do this directly on the map
      if (mapRef.current) {
        shouldUpdateZoom.current = true;
        setMapZoom(15); // Update state first
        mapRef.current.setCenter(location);
        mapRef.current.setZoom(15); // Zoom level 15 for detailed view
        // State will be updated by onZoomChanged handler
        setTimeout(() => {
          shouldUpdateZoom.current = false;
        }, 200);
      }
      
      // Send coordinates to chat
      if (onMapClick) {
        onMapClick(location);
      }
      
      // Reset processing flag after a delay to allow analysis to complete
      setTimeout(() => {
        setIsProcessingClick(false);
      }, 2000); // 2 second cooldown
    }
  }, [onMapClick, isProcessingClick]);

  // Sync clickedPin with analysisData location
  useEffect(() => {
    if (analysisData && analysisData.location) {
      const location = analysisData.location;
      setClickedPin(location);
      
      if (mapRef.current) {
        shouldUpdateZoom.current = true;
        setMapCenter(location);
        setMapZoom(15);
        mapRef.current.setCenter(location);
        mapRef.current.setZoom(15);
        setTimeout(() => {
          shouldUpdateZoom.current = false;
        }, 200);
      }
    }
  }, [analysisData]);

  // Legacy single route handling removed - using DirectionsRenderer now

  // Calculate and render routes using DirectionsRenderer
  const calculateRoutes = useCallback(async () => {
    if (!routes || routes.length === 0 || !startLocation || !destination || !directionsServiceRef.current || !mapRef.current) {
      setIsLoadingRoutes(false);
      setRoutesCalculated(false);
      return;
    }

    clearRenderers();
    setIsLoadingRoutes(true);
    setRoutesCalculated(false);

    try {
      const request: google.maps.DirectionsRequest = {
        origin: startLocation,
        destination: destination,
        travelMode: google.maps.TravelMode.DRIVING,
        provideRouteAlternatives: true,
      };

      const result = await new Promise<google.maps.DirectionsResult>((resolve, reject) => {
        if (!directionsServiceRef.current) {
          reject(new Error('Directions service not initialized'));
          return;
        }
        
        directionsServiceRef.current.route(request, (result, status) => {
          if (status === google.maps.DirectionsStatus.OK && result) {
            resolve(result);
          } else {
            reject(new Error(`Directions request failed: ${status}`));
          }
        });
      });

      if (result.routes.length === 0) {
        console.error('No routes found');
        setIsLoadingRoutes(false);
        return;
      }

      // Create renderers for each route (up to 3, matching our routes array)
      const routesToShow = result.routes.slice(0, Math.min(routes.length, 3));

      routesToShow.forEach((_googleRoute, index) => {
        if (index >= routes.length) return;
        
        const routeConfig = routes[index];
        const isSelected = routeConfig.id === selectedRouteId;

        // Assign distinct colors to each route if not provided
        let routeColor = routeConfig.color;
        if (!routeColor) {
          const colorMap: Record<string, string> = {
            'A': '#10b981', // Green for route A (recommended)
            'B': '#f59e0b', // Amber for route B
            'C': '#ef4444', // Red for route C
          };
          routeColor = colorMap[routeConfig.label] || '#13eca4';
        }

        const renderer = new google.maps.DirectionsRenderer({
          map: mapRef.current,
          directions: result,
          routeIndex: index,
          suppressMarkers: true, // We'll use custom markers
          polylineOptions: {
            strokeColor: routeColor,
            strokeWeight: isSelected ? 8 : 5,
            strokeOpacity: isSelected ? 1 : 0.6,
            zIndex: isSelected ? 10 : 1,
          },
        });

        directionsRenderersRef.current.push(renderer);
      });

      // Add custom start marker with pulse animation
      if (routesToShow.length > 0) {
        const startLocationPoint = routesToShow[0].legs[0].start_location;
        const endLocationPoint = routesToShow[0].legs[0].end_location;

        // Start marker
        const startMarkerContent = document.createElement('div');
        startMarkerContent.className = 'start-marker-container';
        startMarkerContent.innerHTML = `
          <div style="position: relative;">
            <div style="
              position: absolute;
              width: 60px;
              height: 60px;
              left: -6px;
              top: -6px;
              background: rgba(16, 185, 129, 0.3);
              border-radius: 50%;
              animation: pulse 2s ease-in-out infinite;
            "></div>
            <div style="
              width: 48px; 
              height: 48px; 
              background: linear-gradient(135deg, #10b981 0%, #059669 100%);
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 20px rgba(16, 185, 129, 0.5);
              border: 3px solid white;
              position: relative;
              z-index: 1;
            ">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
              </svg>
            </div>
          </div>
          <style>
            @keyframes pulse {
              0%, 100% { transform: scale(1); opacity: 0.6; }
              50% { transform: scale(1.2); opacity: 0.3; }
            }
          </style>
        `;

        const startMarker = new google.maps.marker.AdvancedMarkerElement({
          map: mapRef.current,
          position: startLocationPoint,
          content: startMarkerContent,
          title: startLabel || "Start Location",
        });
        markersRef.current.push(startMarker);

        // End marker with flag design
        const endMarkerContent = document.createElement('div');
        endMarkerContent.innerHTML = `
          <div style="position: relative;">
            <div style="
              width: 48px; 
              height: 48px; 
              background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 20px rgba(239, 68, 68, 0.5);
              border: 3px solid white;
            ">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3" fill="#ef4444"></circle>
              </svg>
            </div>
            <div style="
              position: absolute;
              bottom: -8px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 8px solid transparent;
              border-right: 8px solid transparent;
              border-top: 8px solid #dc2626;
            "></div>
          </div>
        `;

        const endMarker = new google.maps.marker.AdvancedMarkerElement({
          map: mapRef.current,
          position: endLocationPoint,
          content: endMarkerContent,
          title: endLabel || "Destination",
        });
        markersRef.current.push(endMarker);

        // Add route label markers with AQI indicator
        routesToShow.forEach((googleRoute, index) => {
          if (index >= routes.length) return;
          
          const routeConfig = routes[index];
          const isSelected = routeConfig.id === selectedRouteId;
          const path = googleRoute.overview_path;
          const midPoint = path[Math.floor(path.length / 2)];
          const aqiData = travelData?.aqi?.routes?.find((r: any) => r.routeId === routeConfig.id);
          
          // Assign distinct colors
          let routeColor = routeConfig.color;
          if (!routeColor) {
            const colorMap: Record<string, string> = {
              'A': '#10b981',
              'B': '#f59e0b',
              'C': '#ef4444',
            };
            routeColor = colorMap[routeConfig.label] || '#13eca4';
          }

          const labelContent = document.createElement('div');
          labelContent.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            cursor: pointer;
            transition: all 0.3s ease;
            transform: scale(${isSelected ? 1.15 : 1});
          `;
          
          const aqiValue = aqiData?.aqi || 0;
          labelContent.innerHTML = `
            <div style="
              background: ${routeColor};
              color: white;
              width: 36px;
              height: 36px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 16px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
              border: 3px solid white;
              ${isSelected ? 'box-shadow: 0 0 0 4px ' + routeColor + '40, 0 4px 12px rgba(0,0,0,0.3);' : ''}
            ">${routeConfig.label}</div>
            <div style="
              background: white;
              padding: 4px 8px;
              border-radius: 12px;
              margin-top: 4px;
              font-size: 10px;
              font-weight: 600;
              color: ${routeColor};
              box-shadow: 0 2px 8px rgba(0,0,0,0.15);
              white-space: nowrap;
            ">AQI ${aqiValue}</div>
          `;
          labelContent.onclick = () => {
            // Could trigger route selection if needed
          };

          const labelMarker = new google.maps.marker.AdvancedMarkerElement({
            map: mapRef.current,
            position: midPoint,
            content: labelContent,
          });
          markersRef.current.push(labelMarker);
        });

        // Fit bounds to show all routes
        const bounds = new google.maps.LatLngBounds();
        routesToShow.forEach((route) => {
          route.overview_path.forEach((point) => bounds.extend(point));
        });
        if (mapRef.current) {
          mapRef.current.fitBounds(bounds, { top: 80, right: 180, bottom: 100, left: 200 });
        }
      }

      setRoutesCalculated(true);
    } catch (error) {
      console.error('Error calculating routes:', error);
    } finally {
      setIsLoadingRoutes(false);
    }
  }, [routes, startLocation, destination, selectedRouteId, travelData, startLabel, endLabel, clearRenderers]);

  // Calculate routes when dependencies change
  useEffect(() => {
    if (mapRef.current && directionsServiceRef.current) {
      calculateRoutes();
    }
  }, [calculateRoutes]);

  // Handle route bounds (only when route changes, not on every click)
  useEffect(() => {
    if (route && route.waypoints.length > 0 && mapRef.current && !clickedPin) {
      // Only fit bounds if no pin is clicked (to avoid interfering with click zoom)
      const bounds = new google.maps.LatLngBounds();
      route.waypoints.forEach((wp) => {
        bounds.extend({ lat: wp.lat, lng: wp.lng });
      });
      mapRef.current.fitBounds(bounds);
    }
  }, [route, clickedPin]);

  // Get current location
  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setCurrentLocation(location);
          if (mapRef.current) {
            shouldUpdateZoom.current = true;
            setMapCenter(location);
            setMapZoom(15);
            mapRef.current.setCenter(location);
            mapRef.current.setZoom(15);
            setTimeout(() => {
              shouldUpdateZoom.current = false;
            }, 200);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please enable location services.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  if (loadError) {
    return (
      <div className="w-full h-full relative rounded-3xl overflow-hidden bg-slate-100 flex items-center justify-center flex-col gap-2 p-4">
        <div className="text-red-600 font-semibold">Error loading Google Maps</div>
        <div className="text-slate-600 text-sm text-center">
          {!apiKey 
            ? 'Please add VITE_GOOGLE_MAPS_API_KEY to your .env file'
            : 'Invalid API key or API not enabled. Please check your Google Maps API key.'}
        </div>
        <div className="text-slate-500 text-xs text-center mt-2">
          Get your API key from{' '}
          <a 
            href="https://console.cloud.google.com/google/maps-apis" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            Google Cloud Console
          </a>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-full relative rounded-3xl overflow-hidden bg-slate-100 flex items-center justify-center">
        <div className="text-slate-500">Loading map...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative rounded-3xl overflow-hidden">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%', borderRadius: '1.5rem' }}
        center={mapCenter}
        zoom={mapZoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={handleMapClick}
        onZoomChanged={() => {
          // Sync state with actual map zoom - but don't interfere with programmatic zoom
          if (!shouldUpdateZoom.current && mapRef.current) {
            const currentZoom = mapRef.current.getZoom();
            if (currentZoom !== null && currentZoom !== undefined) {
              setMapZoom(currentZoom);
            }
          }
        }}
        options={{
          disableDefaultUI: true, // Disable all default UI controls
          zoomControl: false, // Custom zoom controls
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
          rotateControl: false,
          scaleControl: false,
          // Explicitly disable any remaining controls
          panControl: false,
          gestureHandling: 'cooperative',
        }}
      >
        {/* Start Location Marker - Enhanced */}
        {startLocation && (
          <Marker
            position={{ lat: startLocation.lat, lng: startLocation.lng }}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 16,
              fillColor: '#10b981', // Green for start
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 4,
            }}
            title={startLabel || "Start Location"}
            zIndex={1000}
          />
        )}

        {/* Destination Marker - Enhanced */}
        {destination && (
          <Marker
            position={{ lat: destination.lat, lng: destination.lng }}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 16,
              fillColor: '#ef4444', // Red for destination
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 4,
            }}
            title={endLabel || "Destination"}
            zIndex={1000}
          />
        )}

        {/* Current Location Marker */}
        {currentLocation && (
          <Marker
            position={currentLocation}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#4285F4',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
            }}
            title="Your Location"
          />
        )}

        {/* Clicked Pin (only one at a time) */}
        {clickedPin && (
          <Marker
            position={clickedPin}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#EF4444',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 3,
            }}
            title="Selected Location"
            zIndex={1000}
            animation={google.maps.Animation.DROP}
          />
        )}

        {/* Routes are rendered using DirectionsRenderer in calculateRoutes - no Polyline needed */}

        {/* Pollution Sources */}
        {pollutionSources.map((source) => {
          const severityColors: Record<PollutionSource['severity'], string> = {
            low: '#fbbf24',
            moderate: '#f97316',
            high: '#ef4444',
            critical: '#dc2626',
          };
          
          return (
            <div key={source.id}>
              <Marker
                position={{ lat: source.location.lat, lng: source.location.lng }}
                icon={{
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: source.severity === 'critical' ? 10 : source.severity === 'high' ? 8 : 6,
                  fillColor: severityColors[source.severity],
                  fillOpacity: 0.9,
                  strokeColor: '#ffffff',
                  strokeWeight: 2,
                }}
                title={`${typeLabels[source.type] || source.type} - ${source.severity} severity`}
              />
              {source.aiAnalysis.predictedSpread && (
                <Circle
                  center={{ lat: source.location.lat, lng: source.location.lng }}
                  radius={source.aiAnalysis.predictedSpread.distance * 1000}
                  options={{
                    fillColor: severityColors[source.severity],
                    fillOpacity: 0.1,
                    strokeColor: severityColors[source.severity],
                    strokeOpacity: 0.3,
                    strokeWeight: 2,
                  }}
                />
              )}
            </div>
          );
        })}
      </GoogleMap>

      {/* Loading Overlay for Route Paths */}
      {isLoadingRoutes && routes && routes.length > 0 && (
        <div className="absolute inset-0 z-20 bg-black/20 backdrop-blur-sm flex items-center justify-center rounded-3xl">
          <div className="bg-white/95 backdrop-blur-md rounded-xl p-6 shadow-xl border border-slate-200/50">
            <LoadingSpinner size="lg" text="Loading route paths..." />
          </div>
        </div>
      )}

      {/* Analysis Card */}
      {analysisData && (
        <AnalysisMapCard
          location={analysisData.location}
          analysis={analysisData.analysis}
          onClose={() => onAnalysisCardClose?.()}
        />
      )}

      {/* Route Legend - Bottom Left */}
      {routes && routes.length > 0 && routesCalculated && (
        <div className="absolute bottom-4 left-4 z-10 bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-slate-200/50 min-w-[220px]">
          <p className="text-xs font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <span>Route Options</span>
            <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full">{routes.length}</span>
          </p>
          <div className="flex flex-col gap-2.5">
            {routes.map((routeConfig) => {
              const isSelected = selectedRouteId === routeConfig.id;
              const aqiData = travelData?.aqi?.routes?.find((r: any) => r.routeId === routeConfig.id);
              
              // Assign distinct colors
              let routeColor = routeConfig.color;
              if (!routeColor) {
                const colorMap: Record<string, string> = {
                  'A': '#10b981',
                  'B': '#f59e0b',
                  'C': '#ef4444',
                };
                routeColor = colorMap[routeConfig.label] || '#13eca4';
              }

              return (
                <div
                  key={routeConfig.id}
                  className={`flex flex-col gap-1.5 p-2.5 rounded-lg transition-all cursor-pointer border ${
                    isSelected 
                      ? 'bg-slate-50 border-slate-300 shadow-sm' 
                      : 'bg-transparent border-transparent hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-1.5 rounded-full flex-shrink-0 shadow-sm"
                      style={{ backgroundColor: routeColor }}
                    />
                    <span className="font-bold text-slate-800 text-xs">{routeConfig.label}</span>
                    {routeConfig.isRecommended && (
                      <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-600 ml-7">
                    <span>{routeConfig.duration || 'N/A'}</span>
                    <span>•</span>
                    <span>{routeConfig.distance || 'N/A'}</span>
                    {aqiData && (
                      <>
                        <span>•</span>
                        <span className="font-medium">AQI {aqiData.aqi}</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live AQI Panel - Top Right */}
      {selectedRouteId && travelData && (
        <div className="absolute top-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-xl p-3 shadow-lg border border-slate-200/50 min-w-[160px]">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <p className="text-xs font-semibold text-slate-700">Live AQI Data</p>
          </div>
          {(() => {
            const route = routes?.find(r => r.id === selectedRouteId);
            const aqiData = travelData?.aqi?.routes?.find((r: any) => r.routeId === selectedRouteId);
            if (!aqiData || !route) return <p className="text-xs text-slate-500">Select a route</p>;
            
            const aqiLevel = (aqiData.level || 'caution') as 'healthy' | 'moderate' | 'caution';
            const aqiConfigMap = {
              healthy: { icon: Leaf, label: 'Good', bgColor: 'bg-green-50', textColor: 'text-green-700' },
              moderate: { icon: Wind, label: 'Moderate', bgColor: 'bg-yellow-50', textColor: 'text-yellow-700' },
              caution: { icon: AlertTriangle, label: 'Unhealthy', bgColor: 'bg-orange-50', textColor: 'text-orange-700' },
            };
            const aqiConfig = aqiConfigMap[aqiLevel] || aqiConfigMap.caution;
            const Icon = aqiConfig.icon;
            
            return (
              <div className={`${aqiConfig.bgColor} rounded-lg p-2.5`}>
                <div className="flex items-center gap-2 mb-1">
                  <Icon className={`w-4 h-4 ${aqiConfig.textColor}`} />
                  <span className={`text-2xl font-bold ${aqiConfig.textColor}`}>{aqiData.aqi}</span>
                </div>
                <p className={`text-xs ${aqiConfig.textColor}`}>{aqiConfig.label} Air Quality</p>
                <p className="text-xs text-slate-600 mt-1 truncate">{route.name}</p>
              </div>
            );
          })()}
        </div>
      )}

      {/* AQI Scale - Bottom Right */}
      {routes && routes.length > 0 && routesCalculated && (
        <div className="absolute bottom-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-xl p-3 shadow-lg border border-slate-200/50">
          <p className="text-xs font-semibold text-slate-700 mb-2">AQI Scale</p>
          <div className="flex gap-1">
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-2 rounded-full bg-green-500" />
              <span className="text-[10px] text-slate-600">0-50</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-2 rounded-full bg-yellow-500" />
              <span className="text-[10px] text-slate-600">51-100</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-2 rounded-full bg-orange-500" />
              <span className="text-[10px] text-slate-600">101+</span>
            </div>
          </div>
        </div>
      )}

      {/* Map Controls (Above AQI Scale) - Compact */}
      <div className="absolute bottom-20 right-4 z-10 flex flex-col gap-1.5 items-center">
        {/* Current Location Button - At Top */}
        <button
          onClick={handleGetCurrentLocation}
          className="w-7 h-7 bg-white/90 hover:bg-white rounded-lg shadow-md border border-slate-300/50 flex items-center justify-center transition-all hover:shadow-lg active:scale-95 backdrop-blur-sm"
          title="Get current location"
          aria-label="Get current location"
        >
          <Navigation className="w-3.5 h-3.5 text-slate-700" />
        </button>

        {/* Zoom In */}
        <button
          onClick={() => {
            if (mapRef.current) {
              const currentZoom = mapRef.current.getZoom() || 10;
              const newZoom = Math.min(currentZoom + 1, 20);
              mapRef.current.setZoom(newZoom);
              // State will be updated by onZoomChanged handler
            }
          }}
          className="w-7 h-7 bg-white/90 hover:bg-white rounded-lg shadow-md border border-slate-300/50 flex items-center justify-center transition-all hover:shadow-lg active:scale-95 backdrop-blur-sm"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5 text-slate-700" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={() => {
            if (mapRef.current) {
              const currentZoom = mapRef.current.getZoom() || 10;
              const newZoom = Math.max(currentZoom - 1, 1);
              mapRef.current.setZoom(newZoom);
              // State will be updated by onZoomChanged handler
            }
          }}
          className="w-7 h-7 bg-white/90 hover:bg-white rounded-lg shadow-md border border-slate-300/50 flex items-center justify-center transition-all hover:shadow-lg active:scale-95 backdrop-blur-sm"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5 text-slate-700" />
        </button>
      </div>
    </div>
  );
};

export default MapView;