# Firestore schema
| Collection | Document id | Fields |
|---|---|---|
| users | email | passwordHash, createdAt |
| traces | auto | userId -> users, name, request (map), createdAt |
| runs | auto | userId -> users, request (map), result (JSON string), createdAt |

Seed: `cd backend && npm run seed`. Only the backend (Admin SDK) accesses the data.
