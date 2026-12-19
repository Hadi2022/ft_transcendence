# Application Architecture 

**Version:** Teide 
**Date:** 2026-12-17 

## 1. Overview

ft_transcendence is being developed as a web application with a React frontend, an Express backend and a PostgreSQL database. The application is being developed as a social platform with user accounts, authentication, profiles, image-based publications, comments, likes, follower relationships, friendships, online presence, and search. 

The repository separates frontend, backend and Nginx configurations, with Docker Compose coordinating the available services. A local `shared/` package provides common validation schemas and error definitions to both frontend and backend.

The architecture follows a layered backend design, uses REST-oriented API communication, and relies on Prisma for database access. Socket.IO provides real-time friend presence, while Nginx serves the compiled frontend and uploaded images.

## 2. Technology Stack

| Area | Technology | Current status |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite 8 | Authentication, profiles, feed, posts, social interactions, and search implemented |
| Routing | React Router 8 | Client-side routes and layouts implemented |
| Styling | Tailwind CSS 4 | integrated into the frontend project |
| Backend | Express 5, TypeScript | Layered HTTP API and Socket.IO server implemented |
| Database | PostgreSQL 17 | Docker Compose service with persistent storage |
| ORM | Prisma 7 | Client, schema, migrations, and repositories implemented |
| Validation | Zod 4 | Shared frontend and backend schemas and backend-specific validation |
| API documentation | OpenAPI 3.1.2 | HTTP API contracts for authentication, users, social relationships, and posts documented |
| Infrastructure | Docker Compose and Nginx | HTTPS reverse proxy, static frontend and image hosting; backend and database services configured |
| Internationalization | i18next, react-i18next | Translation resources and initialization implemented |
| Password hashing | Argon2id | Implemented in backend services |
| Error handling | Custom HTTP errors, Express middleware | Centralized error handling implemented |
| External authentication | Google OAuth 2.0, google-auth-library | Google sign-in and local session creation implemented |
| Real-time communication | Socket.IO 4, socket.io-client | Authenticated friend presence implemented |
| Image processing | Multer, Sharp | Avatar and post image validation, resizing, and storage implemented |

## 3. High-Level Architecture

The application is organized into three main areas:

- **Frontend**: React application responsible for the user interface and client-side navigation.

- **Backend**: Express API responsible for request processing, validation, business logic, authentication, and database operations.

- **Database**: PostgreSQL, accessed through Prisma ORM.

The intended request flow is:

```mermaid
flowchart TD
    Browser[Browser / React frontend]
    Nginx[Nginx reverse proxy]
    Frontend[Compiled React assets]
    API[Express API]
    Routes[Routes and controllers]
    Services[Services]
    Repositories[Repositories]
    Prisma[Prisma ORM]
    DB[(PostgreSQL)]
    Socket[Socket.IO]
    Uploads[(Shared uploads directory)]

    Browser -->|HTTPS :443| Nginx
    Nginx -->|Static files / SPA fallback| Frontend
    Nginx -->|HTTP internal /api| API
    Nginx <-->|Socket.IO /api/socket.io| Socket
    Nginx -->|Read-only /uploads| Uploads
    API --> Routes
    Routes --> Services
    Services --> Repositories
    Repositories --> Prisma
    Prisma -.-> DB
    Services -->|Write images| Uploads
    Socket -->|Session and friendship lookup| Repositories
```
Nginx terminates HTTPS connections using a locally generated self-signed TLS certificate. Communication between Nginx and the Express backend takes place over the Docker network using HTTP.

The browser accesses the frontend, API, Socket.IO connection and uploaded images through the same HTTPS origin. Express and Socket.IO share the same backend HTTP server. The shared validation package is a source-level dependency, not an additional running service.

## 4. Frontend Architecture

The frontend is implemented using React, TypeScript, Vite, React Router, Tailwind CSS, and i18next for internationalization.

It follows a page-based structure with shared layouts and client-side routing.

### Main Components

| Component | Responsibility |
|---|---|
| `src/app/router.tsx` | Defines client-side routes and layout hierarchy |
| `src/layouts/AuthLayout.tsx` | Shared layout for authentication pages |
| `src/layouts/MainLayout.tsx` | Main application layout, navigation, session state, and shared providers |
| `src/layouts/SettingsLayout.tsx` | Shared layout for account settings |
| `src/components/GuestRoute.tsx`, `src/components/ProtectedRoute.tsx` | Client-side authentication guards |
| `src/pages/auth/LoginPage.tsx` | Login interface |
| `src/pages/auth/RegisterPage.tsx` | Registration interface |
| `src/pages/home/HomePage.tsx` | Initial home page |
| `src/pages/profile/ProfilePage.tsx` | User profile, publications, and social interactions |
| `src/pages/settings/EditProfilePage.tsx` | Profile and avatar editing |
| `src/pages/feed/FeedPage.tsx` | Paginated publication feed |
| `src/pages/posts/` | Post creation and detail pages |
| `src/pages/follows/FollowListPage.tsx` | Followers and following lists |
| `src/pages/friends/FriendsPage.tsx` | Friend requests, friendships, and presence |
| `src/pages/search/SearchPage.tsx` | User and publication search |
| `src/services/` | HTTP API clients and Socket.IO connection |
| `src/hooks/` | Reusable state and logic for pagination, comments, relationships, and search |
| `src/contexts/` | Shared state for presence, post likes, and comment counts |
| `src/main.tsx` | Frontend application entry point |
| `src/app/i18n.ts` | Internationalization configuration and initialization |
| `src/locales/en.json` | English translations |
| `src/locales/es.json` | Spanish translations |
| `src/locales/nl.json` | Dutch translations |

### Application Routes

| Route | Page | Layout | Access |
|---|---|---|---|
| `/` | HomePage | MainLayout | Public |
| `/login` | LoginPage | AuthLayout | Guest |
| `/register` | RegisterPage | AuthLayout | Guest |
| `/users/:username` | ProfilePage | MainLayout | Public |
| `/feed` | FeedPage | MainLayout | Authenticated |
| `/search` | SearchPage | MainLayout | Authenticated |
| `/posts/new` | CreatePostPage | MainLayout | Authenticated |
| `/posts/:id` | PostPage | MainLayout | Authenticated |
| `/users/:username/followers` | FollowListPage | MainLayout | Authenticated |
| `/users/:username/following` | FollowListPage | MainLayout | Authenticated |
| `/friends` | FriendsPage | MainLayout | Authenticated |
| `/settings` | Redirect to `/settings/profile` | MainLayout / SettingsLayout | Authenticated |
| `/settings/profile` | EditProfilePage | MainLayout / SettingsLayout | Authenticated |

Client-side route guards control navigation, but authorization for protected operations is enforced by the backend. Public profile pages can be visited without a session; post retrieval and social actions still require authentication.

### API Integration and Shared State

Frontend services communicate with the backend using relative `/api` URLs. Authentication uses the session cookie rather than storing a bearer token in the frontend. API errors are converted into `ApiError` objects for use by UI components and localized messages.

`MainLayout` retrieves the current user on mount and when the window regains focus. It provides the application with shared providers for friend presence, post likes, and comment counts.

Search criteria are represented in the URL, with hooks responsible for requesting results, pagination, and discarding obsolete responses. The like and comment count providers keep repeated representations of posts consistent within the current client; they do not provide real-time updates between different users.

## 5. Backend Architecture

The backend uses Express 5 and TypeScript and follows a layered architecture:

```text
routes -> controllers -> services -> repositories -> database
```

The server is initialized in `backend/src/index.ts`. Express trusts one reverse proxy hop and applies JSON parsing, cookie parsing, session loading, API routing, and centralized error handling. Socket.IO is initialized on the same HTTP server.

### Layer Responsibilities

**Routes**

Define HTTP endpoints and connect them to controllers. Resource routes are grouped under `src/routes/api/` and registered through `src/routes/apiRoutes.ts`.

**Controllers**

Handle HTTP requests, validate incoming data, invoke services, and construct HTTP responses.

**Services**

Implement business logic independently of HTTP handling. Current services include user registration, credential verification, password hashing, Google authentication, user profile and avatar management, session management, follows, friendships, posts, likes, comments, and Socket.IO coordination.

**Repositories**

Encapsulate database access and separate business logic from persistence operations. User, session, follow, friend, post, post-like, and comment repositories are implemented using Prisma.

**Database**

Provides PostgreSQL connectivity through the Prisma client.

### Supporting Components

| Directory | Responsibility |
|---|---|
| `schemas/` | Backend-specific validation with Zod |
| `shared/` (repository root) | Shared Zod schemas and error definitions (local `@transcendence/shared` package) |
| `middleware/` | Cookie parsing, authentication checks, user loading, JSON parsing, multipart image handling, and centralized error handling |
| `errors/` | Application-specific error definitions |
| `types/` | Shared TypeScript types and interfaces |
| `constants/` | Shared configuration values |
| `utils/` | Reusable utility functions, session cookies, image validation and storage |
| `socket/` | Socket.IO initialization, session authentication, and presence events |
| `jobs/` | Periodic expired-session cleanup |
| `db/` | Database configuration, Prisma schema, migrations, and seed data |

### Implemented Route Definitions

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/status` | API status |
| POST | `/api/users` | User registration |
| GET | `/api/users` | List and search users |
| GET | `/api/users/me` | Retrieve the current user's profile or indicate no active session |
| PATCH | `/api/users/me` | Update the authenticated user's profile |
| PUT | `/api/users/me/avatar` | Upload or replace the current user's avatar |
| DELETE | `/api/users/me/avatar` | Remove the current user's avatar |
| GET | `/api/users/:id` | Retrieve a user's public profile |
| GET | `/api/users/by-username/:username` | Retrieve a user's public profile by username |
| GET | `/api/users/:id/following` | List users followed by a user |
| GET | `/api/users/:id/followers` | List a user's followers |
| POST | `/api/users/:id/followers` | Follow a user |
| DELETE | `/api/users/:id/followers` | Unfollow a user |
| GET | `/api/users/:id/follow-info` | Retrieve follow counts and relationship information |
| GET | `/api/users/:id/friend-info` | Retrieve friendship information |
| POST | `/api/sessions` | Create a session |
| GET | `/api/sessions` | List user sessions |
| DELETE | `/api/sessions/current` | Close the current session |
| DELETE | `/api/sessions/:id` | Close a specific session |
| DELETE | `/api/sessions` | Close all user sessions |
| GET | `/api/auth/google` | Initiate Google authentication |
| GET | `/api/auth/google/callback` | Process the Google authentication callback |
| POST | `/api/friend-requests` | Send a request or accept an existing reciprocal request |
| GET | `/api/friend-requests` | List received pending friend requests |
| PATCH | `/api/friend-requests/:id` | Accept a friend request |
| DELETE | `/api/friend-requests/:id` | Decline a received pending friend request |
| GET | `/api/friends` | List accepted friendships |
| DELETE | `/api/friends/:id` | Remove a friendship |
| GET | `/api/posts` | List and search posts |
| POST | `/api/posts` | Create a post with an image |
| GET | `/api/posts/:id` | Retrieve a post |
| PATCH | `/api/posts/:id` | Update a post caption |
| DELETE | `/api/posts/:id` | Delete a post |
| POST | `/api/posts/:id/likes` | Like a post |
| DELETE | `/api/posts/:id/likes` | Unlike a post |
| GET | `/api/posts/:id/comments` | List comments on a post |
| POST | `/api/posts/:id/comments` | Create a comment |
| DELETE | `/api/posts/:id/comments/:commentId` | Delete a comment |

User profile responses distinguish between public and authenticated user data. Public profiles exclude sensitive fields such as email addresses and password hashes, while authenticated users can access their own profile information.

### Real-time Presence

Socket.IO is attached to the same HTTP server as Express, using the `/api/socket.io` path. The connection is authenticated using the existing session cookie.

Connected users are tracked in memory by user ID and socket ID, allowing multiple concurrent connections for the same user. Sockets join user-specific and session-specific rooms. Presence information is restricted to accepted friends.

The server sends `user:online-list` to synchronize the initial list of online friends and to refresh it when friendships are accepted or removed. `user:online` and `user:offline` communicate changes when the account becomes connected or loses its last socket connection. The frontend treats presence as unknown until it receives the initial list. Session revocation and expiry disconnect the corresponding sockets.

Presence is process-local: no distributed Socket.IO adapter or persistent presence storage is configured. Private messaging is not implemented.

## 6. API Communication and Contracts

The application uses a REST-oriented API with resource-based endpoints and standard HTTP methods.

Application endpoints are grouped under the `/api` base path.

The team follows conventions for endpoint naming, request validation, HTTP status codes, and JSON response structures.

### API Documentation

The API contract is maintained in [`docs/openapi.yaml`](./openapi.yaml), using OpenAPI 3.1.2.

The current specification documents the resource endpoints listed in section 5, including:

- Status, sessions, and Google authentication.
- User registration, profiles, avatar management, and user search.
- Followers, following, friend requests, and friendships.
- Posts, post search, likes, and comments.

The `/api/health` endpoint is used for backend health checks and is not currently documented in OpenAPI. Socket.IO uses a separate event-based contract at `/api/socket.io` (see section 5).

### Response Conventions

The agreed API conventions use a `data` envelope for successful JSON responses.

```json
{"data": {"status": "ok"}}
```

```json
{"error": {"code": "VALIDATION_ERROR", "message": "The request contains invalid fields.", "details": {"name": "Name is required."}}}
```

These examples describe the implemented response conventions. Error codes and validation detail codes are shared between the backend and frontend.

Paginated user and post lists return `data` and `pagination.total`. The comments listing endpoint uses its documented `comments`, `total`, `limit` and `offset` fields. Some successful operations return no body (for example, session creation with HTTP 201 and session deletion with HTTP 204). Google authentication uses redirects, and the health check returns plain text.

User and post listing endpoints support pagination, filtering, and sorting. Users can be searched by username and posts by caption, using date filters for both and author filtering for posts. Users can be sorted by username or creation time, posts by creation time. Likes use idempotent create and delete operations and return the resulting `likeCount` and `likedByMe`; post responses also include `commentCount`. Comment creation, listing and deletion are supported, but nested replies are not.

### Authentication Contract

Authentication uses database-backed sessions identified through an HTTP cookie.

The OpenAPI specification defines the `sessionCookie` security scheme for protected endpoints.

Session creation, retrieval, and deletion are represented in the API contract. `GET /api/users/me` returns HTTP 204 when there is no active authenticated user. The OpenAPI operation documents this response but still declares the session security requirement; its optional-authentication semantics should be kept aligned with the implementation. Google authentication also creates a local database-backed session after a successful callback.

Registration, user listing, public profile lookup, and follow information can be accessed without authentication. Post operations, follow lists and mutations, friendships, profile changes, and session management operations other than login require a valid session.

## 7. Database and Prisma

PostgreSQL is the agreed database, with Prisma 7 as ORM. Docker Compose defines a PostgreSQL 17 service, an internal network, a persistent `db` volume and readiness checks.

### Database Models

The schema is defined in:

`backend/src/db/prisma/schema.prisma`

The current schema contains seven models:

| Model | Responsibility |
|---|---|
| `User` | User accounts, optional local password hashes, Google identity, and profile information |
| `Session` | Authentication sessions and expiration data |
| `Follow_up` | Directional follower relationships between users |
| `Friend` | Friend requests and accepted friendships (pending or accepted status) |
| `Post` | User-generated image publications, captions, and thumbnail URLs |
| `Comment` | Comments on publications and optional parent relationship in the schema |
| `PostLike` | Likes associated with publications |

The schema includes primary keys, unique constraints, relationships, indexes, and cascading deletion rules. Follows use a composite key for a directional relationship. Friendships are bidirectional; a SQL migration prevents self-friendship and duplicate unordered user pairs.

These models provide the data foundation for the social application. `Category` and `PostCategory` are commented out in the current Prisma schema and are not active application models. The comment parent relationship exists in the schema, but hierarchical replies are not supported by the current API or frontend.

### Prisma Configuration

The Prisma client is configured in:

`backend/src/db/prisma/prisma.ts`

It uses the PostgreSQL adapter and obtains its connection string from the `DATABASE_URL` environment variable.

Prisma CLI configuration is maintained in:

`backend/prisma.config.ts`

### Migrations and Seed Data

The initial schema and subsequent SQL migrations are maintained under:

`backend/src/db/prisma/migrations/`

The current migration history includes session changes, friendships and their constraints, Google authentication, post changes and thumbnails. The latest migration is `20261203201013_add_thumbnail_url_to_post`.

A seed file is also present:

`backend/src/db/seed.ts`

The Prisma CLI is configured to run the seed through `tsx`. The seed uses the application's password hashing service and inserts development users with duplicate records skipped. It is not executed automatically by the backend container.

### Repository Implementation

The session repository implements database operations for:

- Creating sessions.
- Finding active sessions by user ID.
- Finding sessions by token hash.
- Deleting individual sessions belonging to a user.
- Deleting all sessions belonging to a user.
- Purging expired sessions.

The user repository implements database operations for:

- Listing users.
- Finding users by email, ID, username, or Google identity.
- Retrieving public and authenticated user profiles.
- Creating users.
- Updating user profiles and avatar references.

Additional repositories implement:

- Directional follow relationships, relationship checks, counts, and paginated lists.
- Friend requests, acceptance, removal, and friendship lookup.
- Creating, retrieving, searching, updating and deleting posts.
- Creating and removing post likes, using serializable transactions and bounded retries on write conflicts.
- Creating, retrieving and deleting comments, with paginated results ordered by creation time and ID.

### Database Development Conventions

The agreed team workflow is:

- Each developer maintains a local development database.
- Schema changes and their corresponding migrations are committed together.
- Developers apply migrations to synchronize their local databases.
- Already-committed migrations should not be modified; corrections require new migrations.
- Shared seed data is maintained in the designated seed file.
- Deployment environments apply existing migrations rather than generating development migrations.

### Useful commands for managing the database

Run Prisma commands from the `backend/` directory with the appropriate `DATABASE_URL` configured.

```bash
# Before modifying the schema
git pull

# After editing schema.prisma
npx prisma migrate dev --name <description>

# After pulling new migrations
npx prisma migrate dev
npx prisma generate

# Shared test data
npx prisma db seed

# Docker / production
npx prisma migrate deploy
```

### Pending Verification

- Verify clean-environment migration and seed execution after schema changes.
- Maintain persistence and integration regression checks as features evolve.
- Confirm database behavior under concurrent requests and failures.

## 8. Containers, Networking and Deployment

The current `docker-compose.yml` defines three services:

| Service | Responsibility | Current implementation |
| --- | --- | --- |
| `nginx` | Public-facing reverse proxy and static file server | Publishes host port 443 with HTTPS, serves frontend and uploaded images, and proxies API and Socket.IO requests to backend |
| `backend` | Express API and Socket.IO | Runs on internal configured port; joins `internal` and `external` networks |
| `database` | PostgreSQL persistence | Uses internal network and persistent Docker volume |

### Networking

Two Docker bridge networks are configured:

- `external`: Connects Nginx and the backend.
- `internal`: Connects the backend and PostgreSQL.

The PostgreSQL container is attached only to the internal Docker network. However, port 5432 is also published on the host for direct database access during development.

### Service Dependencies

Docker Compose defines health checks for the backend and database.

The backend depends on the database being healthy, and Nginx depends on the backend being healthy.

These checks coordinate service startup but do not establish that all application features work correctly.

### Backend Container

The backend Dockerfile uses Node.js 26, installs dependencies for the backend and shared package, generates the Prisma client, and starts the Express application.

Prisma client generation does not replace the need to apply database migrations. The container runs `npx prisma migrate deploy` before starting the backend.

### Frontend Container

The Nginx Dockerfile uses a multi-stage build. Node.js 24 builds the React application using Vite, and the compiled `dist/` assets are copied into the Nginx image.

Nginx serves the application from its document root, with an `index.html` fallback for client-side routing. Requests under `/api/` are forwarded to the backend, including the Socket.IO path with HTTP/1.1 upgrade headers. No separate frontend runtime container is required.

### Uploaded Media

The backend stores uploaded images in `/app/uploads`, backed by the host's `./uploads` directory. Nginx mounts the `posts` and `avatars` subdirectories as read-only volumes and serves them directly under `/uploads/`.

Multer handles multipart uploads and Sharp validates and processes the images. The backend accepts JPEG, PNG and WebP images, with a limit of 2 MiB for avatars and 6 MiB for post images, and a decoded image limit of 25 megapixels. Images are re-encoded as WebP using generated file names. Post images are resized to fit within 1080 × 1350 pixels, with thumbnails of up to 300 × 300 pixels; avatars are resized to fit within 256 × 256 pixels. Images are not enlarged.

The database stores media URLs rather than image binary data. Filesystem operations and database writes are not part of a single atomic transaction; image replacement and deletion include cleanup logic, with best-effort cleanup after post deletion.

### Deployment Limitations

The current configuration remains development-oriented.

- Nginx listens on port 443 with HTTPS using a self-signed TLS certificate.
- Incoming API and Socket.IO requests are forwarded to the backend over HTTP within the Docker network.
- PostgreSQL port 5432 is published on the host for development access.
- Uploaded images depend on host-mounted storage; no external or distributed object storage is configured.
- Socket.IO presence is maintained within a single backend process.
- Production certificate management, secrets management, database exposure, and backup and recovery procedures require review.

The compiled frontend, backend API, database, and media hosting are integrated in Docker Compose. End-to-end feature validations have been recorded in the team's Notion backlog; continued regression testing is required as the application evolves.

## 9. Security Boundaries

**Password hashing**

User passwords are processed using Argon2id.

**Session tokens**

Session tokens are generated using cryptographically secure random bytes.

Tokens are hashed using SHA-256 before database storage.

**Session cookies**

Session cookies use the `HttpOnly` attribute.

The configured session lifetime is seven days. Expired sessions are rejected and removed by a cleanup job that runs at startup and every hour. The session cookie (`sessionID`) does not currently set the `Secure` or `SameSite` attributes explicitly.

**Google authentication**

The Google OAuth authorization code flow uses a temporary state cookie with `HttpOnly`, `Secure` and `SameSite=Lax`. State is validated on callback, and the Google ID token is verified, including its audience, issuer and verified email. Users are associated with their Google identity; an existing account with the same email is not automatically linked.

**Input validation**

Zod schemas validate request bodies, parameters, and query values across application resources. The shared package allows validation rules and error codes to be reused in the frontend and backend. Server-side validation remains authoritative.

**Image uploads**

Multipart uploads require authentication and are subject to file-size and decoded-image limits. Sharp checks actual image content, rejects unsupported formats and multi-frame images, and re-encodes accepted files. Nginx imposes a 10 MiB limit on API request bodies and returns a structured HTTP 413 error when exceeded. Uploaded media is served publicly by Nginx without an API session check, with directory listing disabled and `X-Content-Type-Options: nosniff`.

**User profile data**

Public user profiles exclude email addresses, password hashes, and Google identifiers. Authenticated users can retrieve their own profile data, including their email address, without exposing password hashes or Google identifiers.

**Authentication middleware**

Protected endpoints require an authenticated user and an active session context. Services and repositories enforce ownership and relationship rules for operations such as editing or deleting posts, deleting comments, and responding to friend requests. Socket.IO verifies the same database-backed session and disconnects revoked or expired sessions.

**Error handling**

Centralized Express error handling converts application errors into structured JSON responses. Unexpected errors return a generic internal error response. Google OAuth routes use a separate error handler that redirects back to the authentication interface.

**Infrastructure separation**

PostgreSQL is connected only to the internal Docker network, but the development Compose configuration publishes port 5432 on the host. The backend port is not published directly. Nginx is the HTTPS entry point for frontend, API and Socket.IO traffic.

**HTTPS**

Nginx terminates HTTPS connections using a self-signed TLS certificate generated during the container build. Communication with the Express backend takes place over HTTP within the Docker network.

**Environment files**

The repository's `.gitignore` excludes `.env` files while allowing `.env.example`. Compose supplies database credentials and Google OAuth configuration through environment variables; Docker Secrets are not configured in the current Compose file.

## 10. Open Decisions and Verification Items

| Topic | Status / next action |
|---|---|
| Application domain model | Users, sessions, follows, friendships, posts, comments, and likes are implemented; categories and nested replies are not implemented |
| User registration | Implemented and end-to-end validation recorded in Notion |
| Authentication mechanism | Database-backed sessions and Google authentication implemented |
| Session management | Routes, services, repositories, cleanup job, and socket disconnection implemented; maintain regression coverage |
| Centralized error handling | Implemented using custom HTTP errors and Express middleware |
| API contract consistency | HTTP resource endpoints documented in OpenAPI; keep contracts and implementation synchronized, including documented response variations |
| Frontend authentication | Login, registration, Google authentication, route guards, and session integration implemented |
| Frontend internationalization | i18next configured with English, Spanish, and Dutch translations |
| Profile management | Profile editing and avatar operations implemented |
| Social relationships and presence | Follows, friendships, and authenticated Socket.IO presence implemented; maintain multi-session and reconnection regression coverage |
| Posts, likes, and comments | Implemented; preserve pagination, ownership, consistency, and concurrency regression coverage |
| Advanced search | User and post search implemented and accepted for the agreed scope; a [rapid history navigation edge case](https://app.notion.com/p/439fac1d1ce7811e8cead3e34744b2bc) remains a non-blocking follow-up |
| Prisma migrations | Eight migrations present; clean-environment verification after changes |
| Database seed | Configured and uses application password hashing; validate execution in a clean environment |
| HTTPS | Configured in Nginx on port 443 using a self-signed TLS certificate |
| Frontend static hosting | Configured in Nginx with SPA routing fallback |
| Uploaded media | Local file storage, processing, and cleanup implemented; [broader upload validation](https://app.notion.com/p/435fac1d1ce7815e9055df5ff4ecccdd) remains in the backlog |
| Security hardening | Explicit Secure and SameSite session cookie attributes, production TLS, credentials management, and database port exposure require review |
| Private messaging | [Architecture and contracts](https://app.notion.com/p/438fac1d1ce781c4a073f5e377d1f148) planned in Notion; not implemented |
| Progressive Web App (PWA) | [Architecture and offline caching strategy](https://app.notion.com/p/435fac1d1ce7819a8269f3ba42908ee2) planned in Notion; not implemented |
| Deployment verification | Docker Compose integration implemented; continue browser compatibility and end-to-end regression validation |

The implementation status above is based on the reviewed `develop` revision and relevant Notion tasks. End-to-end validation records refer to their respective tested revisions. The reviewed repository does not contain a tracked automated test suite; external audit results are tracked separately in Notion.

## 11. Related Documents and Team Review

- [`../README.md`](../README.md): project overview, team roles and high-level stack.
- [`../CONTRIBUTING.md`](../CONTRIBUTING.md): branching and PR review practices.
- [`./openapi.yaml`](./openapi.yaml): API contract source of truth.
- [`../backend/src/db/prisma/schema.prisma`](../backend/src/db/prisma/schema.prisma): Database models and relationships.
- [`../docker-compose.yml`](../docker-compose.yml): service definitions, networks, volumes, and health checks.
- [`../nginx/nginx.conf`](../nginx/nginx.conf): HTTPS, static hosting, API and Socket.IO proxy configuration.
- [`../shared/package.json`](../shared/package.json): shared validation and error contract exports.
- [Notion architecture task](https://app.notion.com/p/3f8fac1d1ce7807f8980e8dd14645424).
- [Notion architecture update task](https://app.notion.com/p/439fac1d1ce7819daf16f0100f9a5bf8).
- Notion feature and validation tasks: [registration](https://app.notion.com/p/409fac1d1ce781ea99ddfa35325c80c8), [follow system](https://app.notion.com/p/41cfac1d1ce78123b6c1c1656b98b752), [friendship and presence](https://app.notion.com/p/425fac1d1ce781f19024e3195736a7b0), [post likes](https://app.notion.com/p/42cfac1d1ce781b88a0deae3c200467a), [post comments](https://app.notion.com/p/42efac1d1ce7810da66ee1de81769cff), and [advanced search](https://app.notion.com/p/42ffac1d1ce781fc92f8f26222086987).
- Discord documentation

### Review Responsibilities

The architecture document should be reviewed whenever significant changes affect:

- The technology stack or application structure.
- API contracts or authentication.
- Database models or persistence.
- Infrastructure, networking, or deployment.
- Security boundaries.

Reviews should involve the Technical Lead and the developers responsible for the affected components.
