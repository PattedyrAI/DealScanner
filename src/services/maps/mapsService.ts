import { Linking, Platform } from 'react-native';
import { API_CONFIG, GEOCODING_API_ENDPOINT } from '../../config/api';
import { GoogleMapsGeocodingResponse } from '../../types/api';

interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Geocodes an address to get coordinates
 * @param address Address string to geocode
 * @returns Coordinates or null if not found
 */
export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  const encodedAddress = encodeURIComponent(address);
  const url = `${GEOCODING_API_ENDPOINT}?address=${encodedAddress}&key=${API_CONFIG.GOOGLE_MAPS_API_KEY}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      console.error('Geocoding API error:', response.status);
      return null;
    }

    const data: GoogleMapsGeocodingResponse = await response.json();

    if (data.status !== 'OK' || !data.results.length) {
      console.log('Geocoding returned no results for:', address);
      return null;
    }

    const location = data.results[0].geometry.location;
    return {
      latitude: location.lat,
      longitude: location.lng,
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Reverse geocodes coordinates to get an address
 * @param latitude Latitude
 * @param longitude Longitude
 * @returns Formatted address or null
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  const url = `${GEOCODING_API_ENDPOINT}?latlng=${latitude},${longitude}&key=${API_CONFIG.GOOGLE_MAPS_API_KEY}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      console.error('Reverse geocoding API error:', response.status);
      return null;
    }

    const data: GoogleMapsGeocodingResponse = await response.json();

    if (data.status !== 'OK' || !data.results.length) {
      return null;
    }

    return data.results[0].formatted_address;
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
}

/**
 * Opens Google Maps with directions to a destination
 * @param destination Destination address or coordinates
 * @param mode Travel mode (driving, walking, transit, bicycling)
 */
export async function openDirections(
  destination: string | Coordinates,
  mode: 'driving' | 'walking' | 'transit' | 'bicycling' = 'driving'
): Promise<boolean> {
  let destinationParam: string;

  if (typeof destination === 'string') {
    destinationParam = encodeURIComponent(destination);
  } else {
    destinationParam = `${destination.latitude},${destination.longitude}`;
  }

  // Build the URL based on platform
  let url: string;

  if (Platform.OS === 'ios') {
    // Try Google Maps app first, fall back to Apple Maps
    const googleMapsUrl = `comgooglemaps://?daddr=${destinationParam}&directionsmode=${mode}`;
    const appleMapsUrl = `maps://?daddr=${destinationParam}&dirflg=${getMapsDirectionFlag(mode)}`;

    const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
    url = canOpenGoogleMaps ? googleMapsUrl : appleMapsUrl;
  } else {
    // Android - use Google Maps
    url = `google.navigation:q=${destinationParam}&mode=${mode.charAt(0)}`;
  }

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      // Fall back to web URL
      url = `https://www.google.com/maps/dir/?api=1&destination=${destinationParam}&travelmode=${mode}`;
    }

    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.error('Error opening directions:', error);

    // Try web fallback
    try {
      const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationParam}&travelmode=${mode}`;
      await Linking.openURL(webUrl);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Opens a location in Google Maps
 * @param location Address or coordinates
 * @param label Optional label for the location
 */
export async function openLocation(
  location: string | Coordinates,
  label?: string
): Promise<boolean> {
  let url: string;

  if (typeof location === 'string') {
    const encodedLocation = encodeURIComponent(location);

    if (Platform.OS === 'ios') {
      const googleMapsUrl = `comgooglemaps://?q=${encodedLocation}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
      url = canOpenGoogleMaps ? googleMapsUrl : `maps://?q=${encodedLocation}`;
    } else {
      url = `geo:0,0?q=${encodedLocation}`;
    }
  } else {
    const { latitude, longitude } = location;
    const labelParam = label ? `(${encodeURIComponent(label)})` : '';

    if (Platform.OS === 'ios') {
      const googleMapsUrl = `comgooglemaps://?q=${latitude},${longitude}${labelParam}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
      url = canOpenGoogleMaps ? googleMapsUrl : `maps://?ll=${latitude},${longitude}&q=${labelParam || 'Location'}`;
    } else {
      url = `geo:${latitude},${longitude}?q=${latitude},${longitude}${labelParam}`;
    }
  }

  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.error('Error opening location:', error);

    // Fallback to web
    try {
      let webUrl: string;
      if (typeof location === 'string') {
        webUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
      } else {
        webUrl = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
      }
      await Linking.openURL(webUrl);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Searches for nearby stores
 * @param storeName Name of the store to search
 * @param nearLocation Optional location to search near
 */
export async function searchNearbyStore(
  storeName: string,
  nearLocation?: Coordinates
): Promise<boolean> {
  let url: string;
  const encodedStore = encodeURIComponent(storeName);

  if (Platform.OS === 'ios') {
    if (nearLocation) {
      const googleMapsUrl = `comgooglemaps://?q=${encodedStore}&center=${nearLocation.latitude},${nearLocation.longitude}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
      url = canOpenGoogleMaps ? googleMapsUrl : `maps://?q=${encodedStore}&near=${nearLocation.latitude},${nearLocation.longitude}`;
    } else {
      const googleMapsUrl = `comgooglemaps://?q=${encodedStore}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
      url = canOpenGoogleMaps ? googleMapsUrl : `maps://?q=${encodedStore}`;
    }
  } else {
    if (nearLocation) {
      url = `geo:${nearLocation.latitude},${nearLocation.longitude}?q=${encodedStore}`;
    } else {
      url = `geo:0,0?q=${encodedStore}`;
    }
  }

  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.error('Error searching nearby store:', error);

    // Fallback to web
    try {
      let webUrl = `https://www.google.com/maps/search/?api=1&query=${encodedStore}`;
      if (nearLocation) {
        webUrl += `&center=${nearLocation.latitude},${nearLocation.longitude}`;
      }
      await Linking.openURL(webUrl);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Calculates distance between two coordinates (in miles)
 */
export function calculateDistance(
  coord1: Coordinates,
  coord2: Coordinates
): number {
  const R = 3959; // Earth's radius in miles

  const lat1 = toRadians(coord1.latitude);
  const lat2 = toRadians(coord2.latitude);
  const deltaLat = toRadians(coord2.latitude - coord1.latitude);
  const deltaLon = toRadians(coord2.longitude - coord1.longitude);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Formats distance for display
 */
export function formatDistance(miles: number): string {
  if (miles < 0.1) {
    return 'Nearby';
  } else if (miles < 1) {
    return `${Math.round(miles * 10) / 10} mi`;
  } else {
    return `${Math.round(miles)} mi`;
  }
}

// Helper functions

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

function getMapsDirectionFlag(mode: string): string {
  switch (mode) {
    case 'driving':
      return 'd';
    case 'walking':
      return 'w';
    case 'transit':
      return 'r';
    default:
      return 'd';
  }
}
