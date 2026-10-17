const { BetaAnalyticsDataClient } = require('@google-analytics/data');

const client = new BetaAnalyticsDataClient();
const ranges = new Map([['7d', 7], ['28d', 28], ['90d', 90]]);

function metricValue(row, index) {
  const value = Number(row?.metricValues?.[index]?.value || 0);
  return Number.isFinite(value) ? value : 0;
}

exports.getAnalyticsReport = async (req, res) => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const range = req.query.range || '28d';
  const days = ranges.get(range);

  if (!propertyId || !/^\d+$/.test(propertyId)) {
    return res.status(503).json({ error: 'Set the numeric GA4_PROPERTY_ID in the backend environment.' });
  }

  if (!days) {
    return res.status(400).json({ error: 'Choose a supported analytics date range.' });
  }

  try {
    const property = `properties/${propertyId}`;
    const dateRanges = [{ startDate: `${days}daysAgo`, endDate: 'today' }];
    const [summaryReports, dailyReports] = await Promise.all([
      client.runReport({
        property,
        dateRanges,
        metrics: [
          { name: 'activeUsers' },
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'engagementRate' },
        ],
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'date' }],
        metrics: [{ name: 'sessions' }],
      }),
    ]);

    const summary = summaryReports[0]?.rows?.[0];
    const dailyRows = (dailyReports[0]?.rows || []).map((row) => ({
      date: row.dimensionValues?.[0]?.value || '',
      sessions: metricValue(row, 0),
    })).sort((left, right) => left.date.localeCompare(right.date));

    return res.json({
      range,
      activeUsers: metricValue(summary, 0),
      sessions: metricValue(summary, 1),
      pageViews: metricValue(summary, 2),
      engagementRate: metricValue(summary, 3),
      dailySessions: dailyRows,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return res.status(502).json({ error: 'Google Analytics is unavailable. Check the Data API and service-account access.' });
  }
};