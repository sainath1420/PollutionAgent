import { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleMap, Marker, Polyline, useJsApiLoader, Circle } from '@react-google-maps/api';
import { Route } from '@/lib/api/travel';
import { Navigation } from 'lucide-react';
import { PollutionSource } from '@/lib/api/pollution-detection';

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
}

const libraries: ("drawing" | "geometry" | "localContext" | "places" | "visualization")[] = ['places'];

const MapView = ({ route, startLocation, destination, onMapClick, pollutionSources = [] }: MapViewProps) => {
  const defaultCenter = { lat: 20.5937, lng: 78.9629 }; // Center of India
  const defaultZoom = 5;
  
  const mapRef = useRef<google.maps.Map | null>(null);
  const [currentLocation, setCurrentLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [clickedPin, setClickedPin] = useState<google.maps.LatLngLiteral | null>(null);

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
      
      // Send coordinates to chat
      if (onMapClick) {
        onMapClick(location);
      }
    }
  }, [onMapClick]);

  // Handle route bounds
  useEffect(() => {
    if (route && route.waypoints.length > 0 && mapRef.current) {
      const bounds = new google.maps.LatLngBounds();
      route.waypoints.forEach((wp) => {
        bounds.extend({ lat: wp.lat, lng: wp.lng });
      });
      mapRef.current.fitBounds(bounds);
    }
  }, [route]);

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
            mapRef.current.setCenter(location);
            mapRef.current.setZoom(15);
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
        center={currentLocation || defaultCenter}
        zoom={currentLocation ? 15 : defaultZoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={handleMapClick}
        options={{
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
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
              url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
            }}
            title="Selected Location"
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

      {/* Current Location Button (Bottom Right) - Google Maps Style */}
      <button
        onClick={handleGetCurrentLocation}
        className="absolute bottom-4 right-4 z-10 w-11 h-11 bg-white hover:bg-slate-50 rounded-full shadow-md border border-slate-300 flex items-center justify-center transition-all hover:shadow-lg active:scale-95"
        title="Get current location"
        aria-label="Get current location"
      >
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Grey dotted circle background */}
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-slate-400 opacity-40"></div>
          {/* Navigation icon */}
          <Navigation className="w-5 h-5 text-slate-700 relative z-10" />
        </div>
      </button>
    </div>
  );
};

export default MapView;
