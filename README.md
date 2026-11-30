# CareTalk

**Real-time communication for healthcare teams.**

CareTalk is a full-stack walkie-talkie application designed to enable fast, intuitive and reliable communication between healthcare professionals.

It combines real-time Push-to-Talk (PTT), staff availability management, authenticated communication and multilingual AI-powered product assistance.


## Key Features

- **Real-time Push-to-Talk:** Direct, one-to-one audio communication without manual call acceptance.
- **Floor Control:** Server-managed speaking permissions, session isolation and automatic timeouts.
- **Staff Presence:** Real-time availability management with Available, Do Not Disturb, Away and Offline statuses.
- **Authentication:** Administrator-provisioned staff accounts, JWT authentication and bcrypt password hashing.
- **AI Assistant:** Documentation-grounded product guidance and troubleshooting in English and Danish.
- **Graceful Degradation:** Static documentation fallback when the LLM service is unavailable.
- **Privacy:** No intentional recording or persistent storage of audio conversations.

## System Architecture

CareTalk follows a modular monolith architecture with clearly separated service responsibilities.

### Design Decisions

- **Control Plane:** Socket.IO handles presence, signaling, session management and floor ownership.
- **Media Plane:** WebRTC handles real-time peer-to-peer audio transmission, avoiding continuous audio processing on the application server.
- **Persistence:** SQLite stores staff accounts, while temporary presence and communication states are maintained in memory.
- **Modularity:** Authentication, presence, PTT and AI assistance are implemented as separate services within a single backend.
- **Reliability:** Session isolation, idempotent floor requests, disconnect cleanup and automatic timeouts.
- **AI Independence:** Core communication functionality does not depend on the availability of the LLM service.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, TypeScript, Express |
| Real-time Signaling | Socket.IO |
| Audio Communication | WebRTC |
| Database | SQLite |
| Authentication | JWT, bcrypt |
| AI Integration | Groq LLM API |
| Testing | Vitest |

## Getting Started

### Prerequisites

- Node.js 24.x
- npm
- Git
- A modern browser with microphone support
- Groq API key

### 1. Clone the Repository

```bash
git clone <repository-url>
cd caretalk
```

### 2. Install Dependencies and Build the Frontend

```bash
cd client
npm ci
npm run build

cd ../server
npm ci
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a template.

Generate a secure JWT secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Configure `server/.env`:

```env
PORT=4000
CLIENT_URL=http://localhost:4000
JWT_SECRET=your-generated-secret

HTTPS_ENABLED=false
HTTPS_CERT_PATH=../certs/caretalk.pem
HTTPS_KEY_PATH=../certs/caretalk-key.pem

GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
```

Replace `JWT_SECRET` with the generated value.

To enable AI-powered responses, obtain an API key from the [Groq Console](https://console.groq.com/) and configure `GROQ_API_KEY`.

Without an API key, the assistant falls back to the static product documentation.

### 4. Create Staff Accounts

From the `server` directory:

```bash
npm run create-user
```

Follow the interactive prompts to provide a staff name, email address, role and password.

Create at least two separate accounts to test Push-to-Talk communication.

The SQLite database is initialized automatically. No default credentials are included.

### 5. Build and Start the Application

From the `server` directory:

```bash
npm run build
npm start
```

Open the application at:

http://localhost:4000

The Express server serves both the backend API and the compiled React application.

Use separate browser profiles or physical devices with different staff accounts to test communication.

## Cross-device Deployment

Browser microphone access requires a secure context, such as HTTPS or localhost.

### Option A: Direct HTTPS

Configure trusted TLS certificates and update the environment variables:

```env
PORT=4000
CLIENT_URL=https://your-host:4000
HTTPS_ENABLED=true
HTTPS_CERT_PATH=../certs/caretalk.pem
HTTPS_KEY_PATH=../certs/caretalk-key.pem
```

Ensure that the participating devices trust the certificate and can access the configured host and port.

### Option B: HTTPS Reverse Proxy

Run the application locally with `HTTPS_ENABLED=false` and expose it through an HTTPS reverse proxy that supports WebSocket connections.

Set `CLIENT_URL` to the external HTTPS origin.

For private cross-device demonstration, Tailscale Serve can be used:

```bash
tailscale serve --bg http://127.0.0.1:4000
```

Tailscale is optional and is not an application dependency.

The current WebRTC configuration uses STUN for connectivity discovery. TURN infrastructure is recommended for production deployment across restrictive networks.

## Push-to-Talk Workflow

1. A staff member selects an available colleague.
2. Holding the PTT button requests floor ownership from the backend.
3. The backend validates staff availability, session membership and floor ownership.
4. WebRTC establishes a peer-to-peer audio connection through Socket.IO signaling.
5. The speaker's microphone is enabled when the floor is granted and the connection is established.
6. Releasing the button disables microphone transmission and releases the floor.
7. The recipient can acquire the floor and respond.

The system supports a maximum speaking duration of 60 seconds and an idle session timeout of 30 seconds.

### Availability Rules

| Status | Behaviour |
|---|---|
| Available | Can initiate and receive communication |
| Do Not Disturb | Can initiate communication and receive replies within an existing conversation |
| Away | Cannot initiate or receive communication |
| Offline | Automatically assigned when disconnected |

## AI Assistant

The AI assistant provides multilingual product onboarding, usage guidance and troubleshooting using `docs/user-guide.md` as its knowledge source.

The assistant supports English and Danish and uses predefined questions to limit the information submitted to the external LLM provider.

Voice conversations, patient information and staff credentials are not included in LLM requests.

If the LLM is unavailable, the application falls back to the static English user guide.

**AI assists users but never controls critical healthcare workflows.**

## Testing

Run the automated tests from the `server` directory:

```bash
npm test
```

**14 unit tests passed.**

Automated tests cover:

- Floor acquisition and mutual exclusion.
- Idempotent floor requests.
- Floor release and authorization.
- Staff availability restrictions.
- Session isolation and cleanup.

Manual integration testing covered authentication, real-time presence synchronization, cross-device audio communication, multilingual AI responses and fallback behaviour.

## Security and Privacy

- Administrator-controlled account provisioning.
- Password hashing using bcrypt.
- JWT authentication for REST APIs and Socket.IO connections.
- Rate limiting for login and AI requests.
- Server-side session and participant validation.
- Parameterized SQL queries.
- Environment-based secret management.
- No intentional recording or persistent storage of audio.

## Scalability and Future Improvements

| Current Implementation | Future Production Design |
|---|---|
| SQLite | PostgreSQL for shared relational persistence |
| In-memory presence and floor state | Redis-backed shared state and atomic distributed floor control |
| Single backend instance | Horizontal scaling with Socket.IO Redis adapter |
| Peer-to-peer WebRTC | TURN infrastructure and SFU for group communication |
| Local deployment | Containerized cloud deployment |
| Basic logging | Centralized monitoring, metrics and alerting |
| JWT authentication | Enterprise SSO and centralized identity management |
| Staff-to-staff communication | Patient-to-staff assistance requests |

### Future Extension: Patient Assistance

A patient assistance module could enable patients to request help directly from their assigned caregivers.

The proposed workflow includes:

- Patient assistance requests.
- Persistent request status tracking.
- Caregiver assignment.
- Acknowledgement and resolution.
- Timeout-based escalation.

These workflows would remain deterministic and independent of the LLM.

## Known Limitations

- Currently supports one-to-one communication only.
- Floor control relies on cooperative client-side microphone enforcement.
- TURN infrastructure is not implemented.
- Cross-network connectivity and large-scale concurrency have not been validated.
- Automated testing currently focuses on backend business logic.
- Further security validation and operational safeguards are required before clinical deployment.

## Project Scope

CareTalk is a functional MVP developed for a time-boxed engineering challenge, with an emphasis on real-time communication, backend reliability, system architecture and practical AI integration.

It is not a certified medical communication or emergency response system.
