import React from 'react';
import { APIProvider, AdvancedMarker, Map as GoogleMap, Pin } from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink } from 'lucide-react';

interface RestaurantMapProps {
  lat: number;
  lng: number;
  name: string;
  address: string;
  quotaExceeded: boolean;
}

export const RestaurantMap: React.FC<RestaurantMapProps> = ({
  lat,
  lng,
  name,
  address,
  quotaExceeded,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;

  if (!apiKey || quotaExceeded) {
    return (
      <div className="w-full h-[360px] rounded-2xl bg-[#24211E] text-[#FAF7F2] flex flex-col items-center justify-center p-8 text-center border border-[#1A1918]/10">
        <MapPin className="w-9 h-9 text-[#B8924A] mb-3" />
        <h3 className="font-serif text-xl font-semibold">{name}</h3>
        <p className="text-sm text-[#D6CFC2] mt-1.5 max-w-sm">{address}</p>
        <p className="text-xs text-[#A89F91] mt-2">
          {quotaExceeded
            ? 'Interactive map temporarily paused due to quota limits.'
            : 'Configure VITE_GOOGLE_MAPS_API_KEY to enable the live interactive map.'}
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B8924A] text-[#1A1918] text-xs font-semibold hover:bg-[#c8a258] transition-colors"
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="w-full h-[360px] rounded-2xl overflow-hidden border border-[#1A1918]/10 bg-[#EAE3D6]">
      <APIProvider apiKey={apiKey} language="en" region="KE">
        <GoogleMap
          style={{ width: '100%', height: '100%' }}
          defaultCenter={{ lat, lng }}
          defaultZoom={15}
          mapId="DEMO_MAP_ID"
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        >
          <AdvancedMarker position={{ lat, lng }} title={name}>
            <Pin background="#B85437" borderColor="#1A1918" glyphColor="#FAF7F2" />
          </AdvancedMarker>
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
