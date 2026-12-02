# Personal Finance App

Clean, minimal personal finance tracker. Runs in Docker (tested on Raspberry Pi 5).

## Features

- Multiple accounts with running balances
- Transaction register with reconciliation
- Categories (inline creation)
- Recurring transactions with flexible frequency, due dates, and one-time option
- Transfers between accounts
- CSV import from bank statements
- Search and filters on the register
- Simple reports (income vs expense by category)
- Backup / restore (manual) + daily auto-backup to host directory
- Dark mode
- Mobile-friendly (works as a home screen web app)

## Quick Start

```bash
git clone https://github.com/mikemurphy-99/personal-finance.git
cd personal-finance
docker compose up -d --build
```

Open `http://localhost:3000` (or your host's IP).

## Auto-backup

Daily backups are written to `/home/pi/Data/Backup/FinanceApp` on the host (last 14 kept).  
Create the directory before starting:

```bash
mkdir -p /home/pi/Data/Backup/FinanceApp
```

The compose file mounts it at `/app/backups` inside the container.

Data is stored in a Docker volume (`finance-data`). It survives container rebuilds.

**Backup:**
```bash
docker run --rm -v finance-app_finance-data:/data -v $(pwd):/backup alpine \
  tar czf /backup/finance-backup.tar.gz -C /data .
```

**Restore:** use the Backup/Restore buttons in Settings, or replace the volume contents.

## Development

```bash
# Backend
cd backend && npm install && npm start

# Frontend (separate terminal)
cd frontend && npm install && npm run dev
```

## License

MIT
