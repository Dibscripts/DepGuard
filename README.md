# DepGuard – Open-Source Dependency & License Auditor

DepGuard is a web-based dependency security and license auditing application that helps developers identify known vulnerabilities, review dependency licenses, and detect outdated packages in their projects.

It supports dependency manifest uploads and public GitHub repository scanning, providing a centralized dashboard to review scan results and export reports.

## Application Screenshots

### Homepage
![DepGuard Homepage](docs/screenshots/homepage.png)

### Dashboard
![DepGuard Dashboard](docs/screenshots/dashboard.png)

### New Scan
![New Scan](docs/screenshots/new-scan.png)

### Scan Results
![Dependency Scan Results](docs/screenshots/scan-results.png)

### Settings
![DepGuard Settings](docs/screenshots/settings.png)

## Key Features

- **Dependency Scanning:** Extract dependencies from supported package manifests and lockfiles.
- **Vulnerability Detection:** Identify known security vulnerabilities using the Open Source Vulnerabilities (OSV) database.
- **License Analysis:** Classify recognized package licenses and flag unknown or ambiguous license information for review.
- **Outdated Dependency Detection:** Compare package versions against available versions from supported package registries.
- **GitHub Repository Scanning:** Scan supported manifests in public GitHub repositories.
- **Dependency Inventory:** Review detected packages, declared versions, ecosystems, and dependency information.
- **Scan History:** Store and review previous scan results.
- **Dashboard:** View vulnerability severity summaries, license information, and outdated dependency statistics.
- **Report Export:** Export scan reports in PDF and CSV formats.
- **Settings:** Configure supported package ecosystems and workspace settings.

## Supported Manifest Formats

| Ecosystem | Supported files |
|---|---|
| npm / Node.js | `package.json` |
| npm / Node.js | `package-lock.json` |
| Python / pip | `requirements.txt` |
| Python / Poetry | `poetry.lock` |
| Python / Pipenv | `Pipfile.lock` |
| Python / uv | `uv.lock` |

Lockfiles generally provide more precise dependency version information than manifest files containing version ranges.

GitHub scanning currently supports public repositories and supported manifest files located at the repository root.

## Technology Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- Motion
- jsPDF

### Backend
- Python 3
- FastAPI
- SQLAlchemy
- Pydantic
- HTTPX
- PyMySQL

### Database
- MariaDB

### External Data Source
- OSV API – vulnerability information

## System Architecture

```text
                 Developer
                     |
                     v
             Next.js Frontend
                     |
             HTTP REST API
                     |
                     v
              FastAPI Backend
                     |
          +----------+----------+
          |          |          |
          v          v          v
      Manifest    Vulnerability License
       Parsers      Analysis    Analysis
          |          |          |
          |          v          v
          |       OSV API    Package
          |                  Registries
          |
          v
    Dependency Analysis
          |
          v
     MariaDB Database
          |
          v
     Dashboard & Reports
```

## Project Structure

```text
DepGuard/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── parsers/
│   │   ├── schemas/
│   │   └── services/
│   │
│   ├── tests/
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── package.json
│   └── package-lock.json
│
└── README.md
```

## Prerequisites

Install the following before running DepGuard:

- Python 3.13 or a compatible Python 3 version
- Node.js 22 or a compatible supported version
- npm
- MariaDB Server
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/DepGuard.git
cd DepGuard
```

Replace `YOUR_USERNAME` with your GitHub username after publishing the repository.

### 2. Configure the database

Start your MariaDB server and create the database:

```sql
CREATE DATABASE depguard_db;
```

### 3. Configure the backend

Open a terminal in the project root:

```cmd
cd backend
```

Create a Python virtual environment:

```cmd
python -m venv .venv
```

Activate it:

```cmd
.venv\Scripts\activate
```

Install dependencies:

```cmd
pip install -r requirements.txt
```

Create your environment configuration file:

```cmd
copy .env.example .env
```

Open `backend/.env` and configure your database credentials:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=depguard_db
```

These are example settings. Update DB_USER and DB_PASSWORD according to your MariaDB installation. Never publish your actual database credentials.

### 4. Start the backend

From the `backend` directory, with the virtual environment activated:

```cmd
uvicorn app.main:app --reload
```

Backend address:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 5. Configure and start the frontend

Open a second terminal:

```cmd
cd frontend
```

Install frontend dependencies:

```cmd
npm ci
```

Create a file named `.env.local` inside the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the frontend:

```cmd
npm run dev
```

Open DepGuard in your browser:

```text
http://localhost:3000
```

## Testing

### Backend tests

From the `backend` directory, activate the virtual environment and run:

```cmd
python -m pytest -v
```

### Frontend production build

From the `frontend` directory, run:

```cmd
npm run build
```

## Important Notes and Limitations

- Vulnerability results depend on the advisories available through the OSV database at scan time.
- A scan reporting no known advisories does not guarantee that a dependency is completely secure.
- Version ranges in manifests may not identify the exact installed package version. Lockfiles generally provide better version accuracy.
- License classification is an automated aid, not a legal determination. Unknown or ambiguous license expressions require manual review.
- GitHub repository scanning currently targets public repositories and supported root-level manifests.
- Package registry and vulnerability API availability can affect scan completeness.

## Future Enhancements

Potential future improvements include:

- Scan comparison and change tracking.
- CycloneDX Software Bill of Materials (SBOM) export.
- User authentication and role management.
- Automated scheduled repository rescanning.
- Cloud deployment.

## Project Status

DepGuard's core scanning, dashboard, history, settings, and report-export features have been implemented and integration-tested. Final documentation, security review, usability checks, and release validation are still in progress.

## License

A project license has not yet been selected. Licensing information will be added after the project owner chooses an appropriate license.