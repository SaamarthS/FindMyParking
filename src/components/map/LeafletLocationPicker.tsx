import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LeafletLocationPickerProps {
  value?: { lat: number; lng: number };
  onChange: (location: { lat: number; lng: number; address?: string }) => void;
  className?: string;
}

export function LeafletLocationPicker({ value, onChange, className }: LeafletLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Reverse geocode using Nominatim
  const reverseGeocode = async (lat: number, lng: number): Promise<string | undefined> => {
    try {
      setIsGeocoding(true);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        {
          headers: {
            'User-Agent': 'FindMyParking/1.0'
          }
        }
      );
      const data = await response.json();
      return data.display_name;
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return undefined;
    } finally {
      setIsGeocoding(false);
    }
  };

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const defaultCenter: [number, number] = value?.lat && value?.lng 
      ? [value.lat, value.lng] 
      : [12.9716, 77.5946]; // Bangalore default
    
    mapInstanceRef.current = L.map(mapRef.current).setView(defaultCenter, 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapInstanceRef.current);

    // Create draggable marker
    const markerIcon = L.divIcon({
      html: `
        <div style="
          width: 32px;
          height: 32px;
          background: hsl(var(--primary));
          border: 3px solid white;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        "></div>
      `,
      className: 'location-picker-marker',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    markerRef.current = L.marker(defaultCenter, { 
      icon: markerIcon,
      draggable: true 
    }).addTo(mapInstanceRef.current);

    // Handle marker drag
    markerRef.current.on('dragend', async () => {
      const position = markerRef.current?.getLatLng();
      if (position) {
        const address = await reverseGeocode(position.lat, position.lng);
        onChange({ lat: position.lat, lng: position.lng, address });
      }
    });

    // Handle map click
    mapInstanceRef.current.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      markerRef.current?.setLatLng([lat, lng]);
      const address = await reverseGeocode(lat, lng);
      onChange({ lat, lng, address });
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update marker position when value changes externally
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current && value?.lat && value?.lng) {
      markerRef.current.setLatLng([value.lat, value.lng]);
      mapInstanceRef.current.setView([value.lat, value.lng], 15);
    }
  }, [value?.lat, value?.lng]);

  return (
    <div className={`relative ${className}`}>
      <div ref={mapRef} className="w-full h-full rounded-xl" />
      
      {/* Instruction overlay */}
      <div className="absolute bottom-2 left-2 right-2 z-[1000] bg-background/90 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-muted-foreground text-center">
        {isGeocoding ? 'Getting address...' : 'Click or drag the marker to set location'}
      </div>
    </div>
  );
}
