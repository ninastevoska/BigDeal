type Coordinates = {
  latitude: number;
  longitude: number;
};

type TravelMode = 'walking' | 'driving';

type RouteRequest = {
  start: Coordinates;
  destination: Coordinates;
  mode: TravelMode;
};

type RouteResult = {
  coordinates: Coordinates[];
  distanceMeters: number;
  durationSeconds: number;
};

// Struktura odgovora zunanjega API-ja.
type OpenRouteServiceResponse = {
  features?: {
    geometry?: {
      coordinates?: number[][];
    };
    properties?: {
      summary?: {
        distance: number;
        duration: number;
      };
    };
  }[];
};

const API_URL =
  'https://api.heigit.org/openrouteservice/v2/directions';

const REQUEST_TIMEOUT_MS = 15000;

// Podprta načina potovanja in pripadajoča profila API-ja.
const profiles: Record<TravelMode, string> = {
  walking: 'foot-walking',
  driving: 'driving-car',
};

// Omogoča klice tudi iz spletne različice aplikacije.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Enotna oblika odgovorov funkcije.
function jsonResponse(
  data: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

// Preveri, ali so geografske koordinate veljavne.
function isValidCoordinates(
  value: unknown
): value is Coordinates {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const coordinates = value as Partial<Coordinates>;

  const { latitude, longitude } = coordinates;

  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

// Preveri vse zahtevane vhodne podatke.
function isValidRequest(
  value: unknown
): value is RouteRequest {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const request = value as Partial<RouteRequest>;

  return (
    isValidCoordinates(request.start) &&
    isValidCoordinates(request.destination) &&
    (
      request.mode === 'walking' ||
      request.mode === 'driving'
    )
  );
}

// Pridobivanje poti iz OpenRouteService.
Deno.serve(async (request: Request) => {
  // Predhodna zahteva spletnega brskalnika.
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  if (request.method !== 'POST') {
    return jsonResponse(
      { error: 'METHOD_NOT_ALLOWED' },
      405
    );
  }

  const apiKey = Deno.env.get('ORS_API_KEY');

  if (!apiKey) {
    console.error('ORS_API_KEY is missing.');

    return jsonResponse(
      { error: 'ROUTING_UNAVAILABLE' },
      503
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { error: 'INVALID_REQUEST' },
      400
    );
  }

  if (!isValidRequest(body)) {
    return jsonResponse(
      { error: 'INVALID_REQUEST' },
      400
    );
  }

  const { start, destination, mode } = body;

  const profile = profiles[mode];

  try {
    const response = await fetch(
      `${API_URL}/${profile}/geojson`,
      {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/geo+json',
        },
        body: JSON.stringify({
          coordinates: [
            [start.longitude, start.latitude],
            [
              destination.longitude,
              destination.latitude,
            ],
          ],

          // Podrobnih navigacijskih navodil ne potrebujemo.
          instructions: false,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      console.error(
        'Routing API HTTP status:',
        response.status
      );

      if (response.status === 404) {
        return jsonResponse(
          { error: 'ROUTE_NOT_FOUND' },
          404
        );
      }

      return jsonResponse(
        { error: 'ROUTING_UNAVAILABLE' },
        503
      );
    }

    const data =
      await response.json() as OpenRouteServiceResponse;

    const route = data.features?.[0];

    const geometry = route?.geometry?.coordinates;
    const summary = route?.properties?.summary;

    if (!Array.isArray(geometry) || geometry.length < 2) {
      return jsonResponse(
        { error: 'ROUTE_NOT_FOUND' },
        404
      );
    }

    if (
      !summary ||
      !Number.isFinite(summary.distance) ||
      !Number.isFinite(summary.duration) ||
      summary.distance < 0 ||
      summary.duration < 0
    ) {
      return jsonResponse(
        { error: 'ROUTING_UNAVAILABLE' },
        503
      );
    }

    // GeoJSON uporablja vrstni red [longitude, latitude].
    // Pretvorimo ga v obliko, ki jo uporablja aplikacija.
    const coordinates: Coordinates[] = geometry.map(
      ([longitude, latitude]) => ({
        latitude,
        longitude,
      })
    );

    if (!coordinates.every(isValidCoordinates)) {
      return jsonResponse(
        { error: 'ROUTING_UNAVAILABLE' },
        503
      );
    }

    const result: RouteResult = {
      coordinates,
      distanceMeters: summary.distance,
      durationSeconds: summary.duration,
    };

    return jsonResponse(result);
  } catch {
    console.error('Routing request failed.');

    return jsonResponse(
      { error: 'ROUTING_UNAVAILABLE' },
      503
    );
  }
});