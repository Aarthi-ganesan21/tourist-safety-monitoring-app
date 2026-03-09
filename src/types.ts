export interface User {
  id: number;
  name: string;
  email: string;
  role: 'Tourist' | 'Authority' | 'Admin';
}

export interface UnsafeZone {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  description: string;
}

export interface Incident {
  id: number;
  user_id: number;
  tourist_name?: string;
  description: string;
  latitude: number;
  longitude: number;
  status: string;
  timestamp: string;
}

export interface EmergencyAlert {
  id: number;
  user_id: number;
  tourist_name?: string;
  latitude: number;
  longitude: number;
  status: string;
  timestamp: string;
}

export interface Location {
  lat: number;
  lng: number;
}

export interface TouristProfile {
  user_id: number;
  phone: string;
  emergency_contact: string;
}
