import { Response, NextFunction } from 'express';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { getDistanceFromLatLonInM } from '../utils/geo';

// ─── Safety Score Formula (rule-based fallback) ──────────────
// TODO: Replace with ML model inference from AI service
async function computeZoneScore(lat: number, lng: number): Promise<number> {
  const radiusKm = 0.5;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

  // Approx bbox filter (±0.005 deg ≈ 500m)
  const reports = await db('incident_reports')
    .whereBetween('lat', [lat - 0.005, lat + 0.005])
    .whereBetween('lng', [lng - 0.005, lng + 0.005])
    .where('reported_at', '>=', thirtyDaysAgo)
    .whereIn('status', ['active', 'verified']);

  const recentReports = reports.filter(r => new Date(r.reported_at) >= sevenDaysAgo);
  const hour = new Date().getHours();
  const isNight = hour >= 20 || hour < 5;

  let score = 100;
  score -= Math.min(reports.length * 5, 50);
  score -= Math.min(recentReports.length * 3, 30);
  if (isNight) score -= 10;
  score -= reports.filter(r => r.status !== 'verified').length > 0 ? 5 : 0;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function generateMockRoute(
  originLat: number, originLng: number,
  destLat: number, destLng: number,
  routeIndex: number
): Array<[number, number]> {
  const points: Array<[number, number]> = [[originLat, originLng]];
  const steps = 5;
  const jitter = [0, 0.002, -0.002][routeIndex];

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    points.push([
      originLat + (destLat - originLat) * t + jitter * Math.sin(t * Math.PI),
      originLng + (destLng - originLng) * t + jitter * Math.cos(t * Math.PI),
    ]);
  }
  points.push([destLat, destLng]);
  return points;
}

export async function getSafeRoutes(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { origin, destination } = req.body;
    if (!origin?.lat || !destination?.lat) {
      return next(new AppError(400, 'origin and destination with lat/lng required'));
    }

    // In production: call Mapbox Directions API for real routes
    // TODO: Replace mock routes with real Mapbox API call
    const routeOptions = await Promise.all(
      [0, 1, 2].map(async (i) => {
        const points = generateMockRoute(origin.lat, origin.lng, destination.lat, destination.lng, i);
        const midPoint = points[Math.floor(points.length / 2)];
        const safetyScore = await computeZoneScore(midPoint[0], midPoint[1]);

        const distanceM = getDistanceFromLatLonInM(
          origin.lat, origin.lng, destination.lat, destination.lng
        ) * (1 + i * 0.1);

        const walkingSpeedMs = 1.4; // m/s
        const durationS = Math.round(distanceM / walkingSpeedMs * (1 + i * 0.05));

        return {
          route_id: `r${i + 1}`,
          polyline: points,
          distance_m: Math.round(distanceM),
          duration_s: durationS,
          safety_score: i === 0 ? safetyScore : Math.max(0, safetyScore - i * 8),
          label: ['Recommended', 'Alternative 1', 'Alternative 2'][i],
        };
      })
    );

    // Sort by safety score descending
    routeOptions.sort((a, b) => b.safety_score - a.safety_score);

    return res.json({ routes: routeOptions });
  } catch (err) { next(err); }
}
