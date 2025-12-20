import { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleMap, Marker, Polyline, useJsApiLoader, Circle } from '@react-google-maps/api';
import { Route } from '@/lib/api/travel';
import { Navigation, ZoomIn, ZoomOut } from 'lucide-react';
import { PollutionSource } from '@/lib/api/pollution-detection';
import { AnalysisResponse } from '@/lib/api/pollution-analysis';
import AnalysisMapCard from './AnalysisMapCard';

const typeLabels: Record<PollutionSource['type'], string> = {
  illegal_dumping: 'Illegal Dumping',
  chemical_spill: 'Chemical Spill',
  industrial_emission: 'Industrial Emission',
  construction_dust: 'Construction Dust',
  vehicle_emission: 'Vehicle Emission',
};

interface MapViewProps {
  route?: Route;
  startLocation?: { lat: number; lng: number };
  destination?: { lat: number; lng: number };
  onMapClick?: (location: { lat: number; lng: number }) => void;
  pollutionSources?: PollutionSource[];
  analysisData?: { location: { lat: number; lng: number }; analysis: AnalysisResponse } | null;
  onAnalysisCardClose?: () => void;
  resetKey?: string | number; // Key to force reset when route changes
}

const libraries: ("drawing" | "geometry" | "places" | "visualization")[] = ['places'];

// Constants outside component to prevent recreation on every render
const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 }; // Center of India
const DEFAULT_ZOOM = 5;

const MapView = ({ route, startLocation, destination, onMapClick, pollutionSources = [], analysisData, onAnalysisCardClose, resetKey }: MapViewProps) => {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [currentLocation, setCurrentLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [clickedPin, setClickedPin] = useState<google.maps.LatLngLiteral | null>(null);
  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>(DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState<number>(DEFAULT_ZOOM);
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

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  // Handle map click to drop a pin (only one pin at a time)
  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const location = {
        lat: e.latLng.lat(),
        lng: e.latLng.lng(),
      };
      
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
    }
  }, [onMapClick]);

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

  const routePath = route?.waypoints.map((wp) => ({
    lat: wp.lat,
    lng: wp.lng,
  })) || [];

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
        {/* Start Location Marker */}
        {startLocation && (
          <Marker
            position={{ lat: startLocation.lat, lng: startLocation.lng }}
            label="S"
            title="Start Location"
          />
        )}

        {/* Destination Marker */}
        {destination && (
          <Marker
            position={{ lat: destination.lat, lng: destination.lng }}
            label="D"
            title="Destination"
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

        {/* Route Polyline */}
        {routePath.length > 0 && (
          <Polyline
            path={routePath}
            options={{
              strokeColor: '#13eca4',
              strokeWeight: 4,
              strokeOpacity: 0.8,
            }}
          />
        )}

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

      {/* Analysis Card */}
      {analysisData && (
        <AnalysisMapCard
          location={analysisData.location}
          analysis={analysisData.analysis}
          onClose={() => onAnalysisCardClose?.()}
        />
      )}

      {/* Map Controls (Bottom Right) - Compact */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-1.5 items-center">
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
