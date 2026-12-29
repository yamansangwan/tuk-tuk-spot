# Models

Mongoose schemas live here:
- `user.model.js` — contributor/admin accounts, bcrypt password hashes, token version, and hashed refresh token
- `spot.model.js` — active/pending auto stands with GeoJSON `2dsphere` search and stable demo seed keys

Planned models:
- `review.model.js` — ratings/comments (unique per `{ spotId, userId }`)
- `report.model.js` — flagged fake/closed stands for admin review
- `transitCache.model.js` — cached Overpass bus stops with TTL index
