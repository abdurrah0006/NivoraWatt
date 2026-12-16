import { getActiveSource, getDataRevision, store } from '../repositories/dataStore.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { DEFAULTS, HISTORY_DAYS } from '../config/constants.js';
import { computeAlerts, computeDashboard, computeForecast, loadContext } from '../services/analytics.js';

const HISTORY_HOURS = Math.max(HISTORY_DAYS, DEFAULTS.forecastLookbackDays + 1) * 24;
const SNAPSHOT_TTL_MS = 10_000;
let dashboardSnapshot;

function getDashboardSnapshot() {
  const revision = getDataRevision();
  const source = getActiveSource();
  if (dashboardSnapshot?.revision === revision && dashboardSnapshot.source === source && dashboardSnapshot.expiresAt > Date.now()) {
    return dashboardSnapshot.result;
  }

  const snapshot = { revision, source, expiresAt: Infinity };
  snapshot.result = Promise.all([loadContext({ historyHours: HISTORY_HOURS }), store.getSettings()])
    .then(([context, settings]) => {
      snapshot.expiresAt = Date.now() + SNAPSHOT_TTL_MS;
      return { context, settings };
    })
    .catch((error) => {
      if (dashboardSnapshot === snapshot) dashboardSnapshot = undefined;
      throw error;
    });
  dashboardSnapshot = snapshot;
  return snapshot.result;
}

export async function getSummary(req, res) {
  const { context, settings } = await getDashboardSnapshot();
  const { tariff = settings.tariff, thresholdMultiplier = settings.thresholdMultiplier } = req.validated.query;
  const data = computeDashboard(context, { tariff, thresholdMultiplier });
  return sendSuccess(res, data, { referenceTime: data.referenceTime, tariffAedPerKwh: tariff, thresholdMultiplier });
}

export async function getForecast(req, res) {
  const { buildingId } = req.validated.query;
  const { context } = await getDashboardSnapshot();
  let building = null;
  if (buildingId && buildingId !== 'all') {
    building = context.buildings.find(({ id, code }) => id === buildingId || code === buildingId.toUpperCase());
    if (!building) throw ApiError.notFound(`Building "${buildingId}" not found`);
  }
  const data = computeForecast(context, { buildingId: building?.id });
  return sendSuccess(res, { ...data, buildingName: building?.name || 'All buildings' }, { referenceTime: context.referenceTime });
}

export async function getAlerts(req, res) {
  const { thresholdMultiplier = (await store.getSettings()).thresholdMultiplier } = req.validated.query;
  const ctx = await loadContext({ historyHours: 24 });
  const { alerts, statuses } = computeAlerts(ctx, { thresholdMultiplier });
  return sendSuccess(
    res,
    { alerts, statuses: statuses.map(({ alert, ...rest }) => rest) },
    { count: alerts.length, referenceTime: ctx.referenceTime },
  );
}
