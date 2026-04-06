# Finance Dashboard Backend

A secure, scalable, and thoughtfully designed backend for a Finance Dashboard system. This API handles user authentication, Role-Based Access Control (RBAC), and provides functionalities to manage financial records and generate aggregated dashboard summaries.

## 🚀 Key Features

*   **Role-Based Access Control (RBAC):** Hierarchical permissions (`VIEWER`, `ANALYST`, `ADMIN`) governing resource access tightly.
*   **Financial Records Management:** Complete CRUD system protected by data validation constraints.
*   **Analytics Summarization:** Specific endpoint summarizing categorical expenditures, income, net balance, and tracking recent activities.
*   **Secure Authentication:** JWT-based access and refresh token mechanisms, complete with HTTP-only cookie strategy and automatic token rotation.
*   **Data Validation:** Strict input sanitization via `express-validator` to guarantee schema integrity.

## 🛠️ Tech Stack

*   **Runtime:** Node.js
*   **Framework:** Express.js
*   **Language:** TypeScript
*   **Database ORM:** Prisma
*   **Database:** SQLite (Used for standalone simplicity; easily portable to PostgreSQL (docker-compose.yml))
*   **Security:** Argon2 (Password hashing), Form Validation (express-validator)

## 📋 Architectural Decisions & Trade-offs

1.  **RBAC via JWTs:** User roles are baked into the JWT upon login and verified natively inside `src/middleware/auth.ts`. This avoids incurring a database read-penalty on every authorized request, vastly improving performance while keeping the payload cryptographically signed.
2.  **SQLite over Postgres:** For the scope of this assignment, SQLite was chosen to eliminate external dependency setup (Docker/local instances), allowing evaluators to pull and run the project immediately. Prisma abstracts the DB layer, meaning pivoting to PostgreSQL/MySQL requires only changing a single provider string in the schema.
3.  **Hard Deletes vs Soft Deletes:** Standard hard deletes are implemented for database hygiene and simplicity. Since an explicit requirement for soft-deletes wasn't fully scoped, avoiding them prevents query pollution (having to add `deletedAt: null` on all `where` objects).
4.  **Middleware Composition:** Route handlers are protected by composed middleware chains (Auth Verification -> Role Check (`rbac.ts`) -> Payload Validation -> Execution). This adheres to the Single Responsibility Principle.

## 📦 Setup Instructions

### Prerequisites
*   Node.js (v18+)

### 1. Installation
```bash
git clone <repository_url>
cd finance-dashboard
npm install
```

### 2. Environment Configuration
Create a `.env` file based off standard configuration:
```env
# Database
DATABASE_URL="file:./dev.db" (SQLite) or "postgresql://user:password@host:port/database" (PostgreSQL)

# JWT Config
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_ACCESS_EXP="15m"

# Server Settings
PORT=4000
NODE_ENV=development

# Cookie Settings
COOKIE_DOMAIN=localhost
REFRESH_TOKEN_EXP_DAYS=30
```

### 3. Database Initialization
```bash
npx prisma db push --force-reset
npx prisma generate
```

### 4. Running the Application
```bash
# Start in development mode (hot-reloading)
npm run dev

# Or build for production
npm run build
npm start
```

## 🗺️ API Documentation

### Authentication (`/api/auth`)
*   `POST /register`: Register a new user account.
*   `POST /login`: Receives Access/Refresh tokens (via HTTP-Only Cookies).
*   `POST /refresh`: Rotates Refresh tokens and grants a new Access token.
*   `POST /logout`: Revokes tokens and clears cookies.

### Users (`/api/users`)
*   `GET /me`: Returns the current authenticated user's profile.
*   `PUT /me`: Modifies the current user's profile fields.
*   `GET /`: List all users **(ADMIN only)**.
*   `PUT /:id/role`: Change a user's permission level **(ADMIN only)**.
*   `PUT /:id/status`: Deactivate/activate a user **(ADMIN only)**.

### Financial Records (`/api/records`)
*   `POST /`: Create a new record **(ADMIN only)**.
*   `GET /`: Fetch records with optional `startDate`, `endDate`, `category`, `type` filters **(ADMIN, ANALYST)**.
*   `GET /:id`: Fetch specific record details **(ADMIN, ANALYST)**.
*   `PUT /:id`: Update record fields **(ADMIN only)**.
*   `DELETE /:id`: Permanently delete a record **(ADMIN only)**.

### Dashboard (`/api/dashboard`)
*   `GET /summary`: Returns total income, expenses, net balance, category aggregations, and top 5 recent records. Supports time-series filtering via `startDate` and `endDate` **(ADMIN, ANALYST, VIEWER)**.


## Postman Collection for testing

* [Postman Collection](./finance-dashboard.postman_collection.json)

## 🤝 Assumptions Made
*   A user with a `VIEWER` scope is restricted only to aggregated visualization points (`/summary`) restricting raw data access. 
*   `ANALYST` profile can pull underlying record constraints globally but cannot perform mutations (PUT/DELETE/POST).
*   It is assumed emails will act as the native identifier for uniqueness verification constraint across internal domains.

---

**Built with ❤️ by [Arunabh](https://github.com/arunabh-a)**