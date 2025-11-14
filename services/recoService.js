const db = require("../config/db");
const normalizeDistanceScore = require("../utils/normalizer").normalizeDistanceScore;
const normalizeRatingScore = require("../utils/normalizer").normalizeRatingScore;

// Tambahan: fungsi kategori jarak
function getDistanceCategory(distance) {
  const d = Number(distance);

  if (d <= 1) return "Sangat Dekat";
  if (d <= 2) return "Dekat";
  if (d <= 4) return "Sedang";
  return "Jauh";
}

exports.getRecommendations = async (userId, lat, lon, maxDistance) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        r.*, 
        (
          6371 * acos(
            cos(radians(?)) * cos(radians(r.latitude)) *
            cos(radians(r.longitude) - radians(?)) +
            sin(radians(?)) * sin(radians(r.latitude))
          )
        ) AS distance_km
      FROM restaurants r
      HAVING distance_km <= ?
      ORDER BY distance_km ASC
    `;

    db.query(query, [lat, lon, lat, maxDistance], (err, results) => {
      if (err) return reject(err);

      if (results.length === 0) {
        return resolve([]);
      }

      const preferenceQuery = `
        SELECT category, preference_score 
        FROM user_preferences 
        WHERE user_id = ?
      `;

      db.query(preferenceQuery, [userId], (prefErr, prefResults) => {
        if (prefErr) return reject(prefErr);

        const userPreferences = {};
        prefResults.forEach(p => {
          userPreferences[p.category] = p.preference_score;
        });

        const scored = results.map(item => {
          const distScore = normalizeDistanceScore(item.distance_km);
          const ratingScore = normalizeRatingScore(item.avg_rating);
          const prefScore = userPreferences[item.category] || 1;

          const finalScore =
            (0.5 * distScore) +
            (0.3 * ratingScore) +
            (0.2 * (prefScore / 5));

          return {
            ...item,
            finalScore: finalScore.toFixed(4)
          };
        });

        scored.sort((a, b) => b.finalScore - a.finalScore);

        const finalResults = scored.map(item => ({
          id: item.id,
          name: item.name,
          latitude: item.latitude,
          longitude: item.longitude,
          avg_rating: item.avg_rating,
          category: item.category,
          distance_km: item.distance_km.toFixed(2),
          distance_category: getDistanceCategory(item.distance_km), // Tambahan kategori jarak
          finalScore: item.finalScore
        }));

        resolve(finalResults);
      });
    });
  });
};
