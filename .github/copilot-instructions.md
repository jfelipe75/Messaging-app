# Copilot Instructions for Messaging App

## Architecture Overview

This is a **full-stack authentication-enabled web app** using:
- **Frontend**: React 18 + Vite, React Router v6, Context API for global state
- **Backend**: Express.js with cookie-session authentication
- **Database**: PostgreSQL with Knex.js for migrations/queries
- **Auth**: bcrypt password hashing, cookie-based sessions (not JWT)

The app uses a **monorepo structure** with separate `frontend/` and `server/` directories. In production, Express serves the built React app from `frontend/dist` as static assets.

## Critical Setup Requirements

### Database Configuration
1. Create a PostgreSQL database
2. Copy `server/.env.template` → `server/.env`
3. Set `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASS`, `PG_DB` for local Postgres connection
4. Generate random `SESSION_SECRET` (e.g., from randomkeygen.com) - this encrypts cookie `userId`
5. Run migrations: `cd server && npm run migrate`
6. Seed data: `npm run seed`

### Build & Start (from root)
```bash
# Full build: install deps, build frontend, migrate & seed DB
cd frontend && npm i && npm run build && cd ../server && npm i && npm run migrate && npm run seed && cd ..

# Start server (serves API + static React build)
cd server && npm start
```

### Development Mode
- **Frontend dev server** (with API proxy): `cd frontend && npm run dev` (Vite runs on http://localhost:5173)
- **Backend dev server**: `cd server && npm run dev` (nodemon on http://localhost:3000)
- Vite proxies `/api/*` requests to Express backend (see `frontend/vite.config.js`)

## Authentication Flow

**Session-based auth** using `cookie-session` (NOT localStorage or JWT):
1. User logs in → Express controller validates credentials → sets `req.session.userId`
2. Cookie automatically sent on subsequent requests (due to `credentials: 'include'` in fetch options)
3. Protected routes use `checkAuthentication` middleware to verify `req.session.userId` exists
4. Frontend checks auth status on mount via `GET /api/auth/me` (see `App.jsx` useEffect)
5. Current user stored in React Context (`CurrentUserContext`) for global access

**Key files**:
- `server/middleware/handleCookieSessions.js` - configures cookie-session with `SESSION_SECRET`
- `server/middleware/checkAuthentication.js` - simple middleware that checks `req.session.userId`
- `frontend/src/contexts/CurrentUserContextProvider.jsx` - React Context provider for `currentUser` state

## Code Patterns & Conventions

### Backend (Express)

**Controllers pattern**: All route handlers in `server/controllers/` (e.g., `authControllers.js`, `userControllers.js`)
- Export named functions (not arrow functions): `exports.registerUser = async (req, res) => { ... }`
- Always validate request body/params before processing
- Return appropriate HTTP status codes (400 bad request, 401 unauthorized, 403 forbidden, 404 not found)

**Model pattern** (`server/models/User.js`):
- Class-based models with static methods for CRUD operations
- Use Knex raw queries with `?` placeholders: `knex.raw('SELECT * FROM users WHERE id = ?', [id])`
- Constructor hides sensitive data (e.g., `#passwordHash` is private)
- Password hashing handled in `User.create()` method using bcrypt

**Middleware ordering** (see `server/index.js`):
1. `handleCookieSessions` - adds `req.session`
2. `logRoutes` - logs incoming requests
3. `express.json()` - parses JSON bodies
4. `express.static()` - serves built frontend
5. Route handlers (auth routes, then user routes)
6. Fallback: API 404 or serve `index.html` for React Router

**Authorization example** (from `userControllers.updateUser`):
```javascript
const userToModify = Number(req.params.id);
const userRequestingChange = Number(req.session.userId);
if (userRequestingChange !== userToModify) {
  return res.status(403).send({ message: "Unauthorized." });
}
```

### Frontend (React)

**Adapter pattern** (`frontend/src/adapters/`):
- All API calls abstracted into adapter functions (e.g., `auth-adapter.js`, `user-adapter.js`)
- Use `fetchHandler` from `utils/fetchingUtils.js` which returns `[data, error]` tuple
- Always include `credentials: 'include'` in fetch options to send cookies

**Error handling pattern**:
```javascript
const [data, error] = await getAllUsers();
if (error) setError(error);
else if (data) setUsers(data);
```

**Route protection**: Use `<Navigate to="/path" />` redirect for authenticated-only pages (see `LoginPage.jsx`):
```javascript
if (currentUser) return <Navigate to={`/users/${currentUser.id}`} />;
```

**Context usage**:
- Import context object: `import CurrentUserContext from '../contexts/current-user-context'`
- Use in components: `const { currentUser, setCurrentUser } = useContext(CurrentUserContext)`

**localStorage utilities** (`frontend/src/utils/localStorage.js`):
- Use for client-side persistence (e.g., dismissed notifications per device)
- Key functions: `dismissNotification()`, `isNotificationDismissed()`, `filterDismissedNotifications()`
- Handles both ID-based and composite key notifications via `getNotificationId()`
- Always wrap in try/catch for localStorage quota/privacy errors

### Database (Knex)

**Migrations** (`server/db/migrations/`):
- Create: `cd server && npm run migrate:make <name>`
- Run: `npm run migrate`
- Rollback: `npm run migrate:rollback`

**Seeds** (`server/db/seeds/`):
- Create: `cd server && npm run seed:make <name>`
- Run: `npm run seed`

**Query style**: Use Knex raw queries with `?` placeholders for SQL injection protection:
```javascript
const query = 'SELECT * FROM users WHERE id = ?';
const result = await knex.raw(query, [id]);
return result.rows[0];
```

## Testing & Linting

- **ESLint**: Uses Airbnb style guide (configured in `package.json`)
- **Frontend lint**: `cd frontend && npm run lint`
- **Backend lint**: `cd server && npm run lint` (with `--fix` flag)
- No test framework currently configured

## Git Workflow (from CONTRIBUTING.md)

- **Never work directly on `main`** - always create feature branches
- Branch naming: `<yourname>-feature-description` (e.g., `ben-feature-A`)
- Before pushing: `git checkout main && git pull`, then `git checkout <your-branch> && git merge main`
- Always merge `main` into your branch before creating PR to avoid conflicts

## Common Pitfalls

1. **Forgetting `credentials: 'include'`** in fetch options → cookies not sent, auth fails
2. **Not awaiting bcrypt operations** in User model → password validation breaks
3. **Missing `.env` file** in server → connection errors, session secret undefined
4. **Working on `main` branch** → merge conflicts with team
5. **Not rolling back migrations before re-running** → duplicate column errors
6. **Case sensitivity in routes** → `/api/users/:id` params are strings, convert with `Number(req.params.id)`
