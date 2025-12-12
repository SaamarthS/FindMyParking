import { useState, useCallback, useEffect, forwardRef } from 'react';
import { GoogleMap, Marker } from '@react-google-maps/api';
import { MapPin } from 'lucide-react';

interface LocationPickerProps {
  value: { lat: number; lng: number };
  onChange: (location: { lat: number; lng: number; address?: string }) => void;
  className?: string;
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = {
  lat: 19.076,
  lng: 72.8777, // Mumbai
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: false,
};

export const LocationPicker = forwardRef<HTMLDivElement, LocationPickerProps>(
  function LocationPicker({ value, onChange, className }, ref) {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number }>(
    value.lat && value.lng ? value : defaultCenter
  );

  useEffect(() => {
    if (value.lat && value.lng) {
      setMarkerPosition(value);
    }
  }, [value]);

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setMarkerPosition({ lat, lng });
      
      // Reverse geocode to get address
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results?.[0]) {
          onChange({ lat, lng, address: results[0].formatted_address });
        } else {
          onChange({ lat, lng });
        }
      });
    }
  }, [onChange]);

  const handleMarkerDrag = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setMarkerPosition({ lat, lng });
      
      // Reverse geocode to get address
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results?.[0]) {
          onChange({ lat, lng, address: results[0].formatted_address });
        } else {
          onChange({ lat, lng });
        }
      });
    }
  }, [onChange]);

  return (
    <div className={`relative rounded-xl overflow-hidden border border-border ${className}`}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={markerPosition}
        zoom={15}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={mapOptions}
        onClick={handleMapClick}
      >
        <Marker
          position={markerPosition}
          draggable
          onDragEnd={handleMarkerDrag}
          icon={{
            url: `data:image/svg+xml,${encodeURIComponent(`
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="#2B9B82" stroke="#fff" stroke-width="1.5">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3" fill="#fff"/>
              </svg>
            `)}`,
            scaledSize: new google.maps.Size(40, 40),
            anchor: new google.maps.Point(20, 40),
          }}
        />
      </GoogleMap>
      
      {/* Instructions overlay */}
      <div className="absolute top-2 left-2 right-2 bg-background/90 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-muted-foreground flex items-center gap-2">
        <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
        <span>Click on the map or drag the marker to set your parking location</span>
      </div>
    </div>
  );
});
