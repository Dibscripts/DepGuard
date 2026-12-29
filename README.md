# DepGuard – Open-Source Dependency Security Auditor

DepGuard helps developers understand the open-source packages their applications rely on. It scans supported npm and Python dependency files or public GitHub repositories, then brings vulnerability, license, and package update information into one place.

## The problem DepGuard addresses

Modern applications depend on packages maintained outside the project. Those packages can introduce known security advisories, license obligations, or maintenance work. The information is often spread across manifests, lockfiles, advisory databases, and package registries, which makes it easy to miss a vulnerable or outdated dependency during routine development.

DepGuard gives developers a practical way to inspect those dependencies without requiring them to assemble the results from several tools. It also supports pull request checks that can highlight newly introduced vulnerabilities before a change is merged.

## Practical impact

- **Find what needs attention:** See which analyzed dependencies match known advisories and review severity, affected versions, and fixed-version guidance when the source data provides it.
- **Make informed maintenance choices:** Review available newer package versions and recognized license information alongside dependency inventory.
- **Keep project context:** Save scans to a project, review its latest completed scan, and revisit earlier scans as historical snapshots.
- **Catch new risk during review:** Run the GitHub Actions check on pull requests and configure a severity threshold for blocking newly introduced findings.
- **Give teams a shared record:** Use workspace-scoped projects and scans, member access, and Admin audit history to keep work organized.

DepGuard is an aid for prioritizing review and maintenance. A scan with no matching advisories is not proof that software is secure, and automated license labels are not legal advice.

## How it works

1. Upload a supported dependency file or provide a public GitHub repository URL.
2. DepGuard extracts package names and versions from the supported input.
3. It checks vulnerability information, license data, and package versions where those checks are available.
4. Review findings, dependency details, and scan status in the dashboard; export reports or return to the saved scan later.

For a user-facing walkthrough, open **How it works** from the homepage and select **Read the guide**. It explains project association, supported inputs, and how to interpret scan results.

## Who it is for

DepGuard is intended for developers and small teams maintaining projects that use the currently supported npm and Python dependency formats. It is useful when someone wants a readable inventory, a place to review known dependency risks, or an automated pull request check without setting up a full commercial software composition analysis platform.

## Current scope

DepGuard currently supports the files listed below and public GitHub repositories with supported files at the repository root. It relies on external advisory and package registry data, so coverage and scan completeness depend on those sources. Private GitHub repository scanning and scheduled rescans are not currently included.

## Current Screenshots

### Homepage
![DepGuard Homepage](docs/screenshots/homepage.png)

### How it works guide
![DepGuard How it works guide](docs/screenshots/how-it-works.png)

### Member workspace

These screenshots show the signed-in Member experience: the overview, owned projects, and scan submission flow. Workspace and project content is example data from the local development session.

#### Overview
![DepGuard Member overview](docs/screenshots/member-overview.png)

#### Projects
![DepGuard Member projects](docs/screenshots/member-projects.png)

#### New scan
![DepGuard Member new scan](docs/screenshots/member-new-scan.png)

#### Scan history
![DepGuard Member scan history](docs/screenshots/member-scan-history.png)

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
- **How it works guide:** Follow a step-by-step explanation of starting scans, associating projects, and interpreting results.
- **Settings:** Configure supported package ecosystems and workspace settings.
- **Authentication and access:** Clerk sign-in, verification, and recovery with Admin/Member authorization and workspace-scoped project and scan access.
- **Workspace administration:** Create and switch workspaces, invite members by email, manage roles, and review an Admin-only audit history for workspace, project, and scan changes.
- **Scan cleanup:** Filter workspace scans, move selected scans to a 30-day recoverable trash, restore scans, and permanently delete trashed records with explicit confirmation.

## Pull request dependency checks

DepGuard includes a reusable GitHub Actions step that compares the proposed pull request with its base commit. It reports newly introduced vulnerable dependencies, advisory IDs, affected versions, and fixed-version information. By default, a new High or Critical finding blocks the check; existing findings are reported without blocking unrelated pull requests. The threshold can be set to `none`, `low`, `medium`, `high`, or `critical`.

The check uses OSV-Scanner in offline database mode. It downloads OSV's public vulnerability database, then matches dependencies locally; package names and versions from the repository are not sent to OSV. The scan does not install project dependencies or run project scripts. Its GitHub permission is read-only (`contents: read`).

To use it in another repository, check out the pull request with its base commit available and add a workflow like this after publishing DepGuard's action at a release tag. Replace `<owner>/<repository>` with the actual GitHub repository that hosts DepGuard, and pin the action to a reviewed release tag or full commit SHA:

```yaml
name: Dependency security

on:
  pull_request:

permissions:
  contents: read

jobs:
  dependency-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: <owner>/<repository>/.github/actions/dependency-scan@<reviewed-release>
        with:
          base-sha: ${{ github.event.pull_request.base.sha }}
          fail-on-severity: high
```

The included workflow runs the same check on DepGuard pull requests. GitHub-hosted standard runners are free for public repositories; private repositories use the account's included Actions usage and may incur charges after that allowance is exceeded. Check the repository owner's Actions usage before enabling it on a private repository. [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage)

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

Open `backend/.env` and configure your database and Clerk verification settings:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=depguard_db
CLERK_JWKS_URL=https://your-clerk-domain/.well-known/jwks.json
CLERK_ISSUER=https://your-clerk-domain
CLERK_AUTHORIZED_PARTIES=http://localhost:3000,http://127.0.0.1:3000
CLERK_SECRET_KEY=sk_test_replace_me
INITIAL_ADMIN_CLERK_USER_ID=user_replace_with_clerk_id
# Used only to identify the legacy workspace during migration 0007.
DEPGUARD_DEFAULT_WORKSPACE_ID=1
```

Create a Clerk application, require email verification, and keep password recovery enabled. Use its published keyset URL and issuer for the Clerk verification settings. Put the same Clerk secret key in `backend/.env` and `frontend/.env.local`; the backend uses it to verify invited accounts. Replace database values for your MariaDB installation. Keep real credentials private.

`CLERK_AUTHORIZED_PARTIES` must contain the exact origin where the frontend is opened, such as `https://your-forwarded-port.example.dev` when testing through a forwarded port. Add origins as comma-separated values without paths (for example, do not include `/workspace/new`) and do not use wildcards. If a temporary tunnel address changes, update this setting and restart the backend.

### 4. Configure Clerk and create the first account

Create `frontend/.env.local` from `frontend/.env.example`, then add the publishable and secret keys from your Clerk application. Keep the secret key private. Start the frontend from a second terminal:

```cmd
cd frontend
npm ci
npm run dev
```

Set `INITIAL_ADMIN_CLERK_USER_ID` to the Clerk user ID for the designated Admin account (`ranjandibya7894@gmail.com`). That account is the only account with the Admin Console. Every account receives its own personal workspace. The Admin can create and manage separate managed workspaces from **Admin → Workspaces**; users join those only when an Admin adds or invites them.

### 5. Migrate the database and start the backend

Back up MariaDB before the first migration. From the `backend` directory with its virtual environment activated, run the versioned migration and then start the API:

```cmd
python -m alembic upgrade head
uvicorn app.main:app --reload
```

Backend address: `http://127.0.0.1:8000`

Interactive API documentation: `http://127.0.0.1:8000/docs`

Migrations preserve existing workspace data and move each existing non-Admin account's owned projects and scans out of the old shared default workspace into its personal workspace. Accepted memberships in other workspaces remain intact. Admin management access is separate from personal workspace membership. Admin actions, including completed scans, are recorded in the audit history for the workspace being managed.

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

- Automated scheduled repository rescanning.
- Workspace ownership transfer.
- Expanded date-filtered Admin risk reports and CSV export.
- Cloud deployment.

## Project Status

DepGuard's scanning, dashboard, history, settings, report exports, email invitations, and workspace audit history are implemented. Final integration verification, security review, usability checks, and release validation are still in progress.

## License

A project license has not yet been selected. Licensing information will be added after the project owner chooses an appropriate license.
