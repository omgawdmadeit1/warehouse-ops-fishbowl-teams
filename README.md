# Warehouse Ops — Fishbowl + Teams + AI

Modern warehouse management UI with Fishbowl Advanced API integration, Microsoft Teams (Graph/MSAL), and an ops AI assistant.

## Live app

**Production:** https://warehouse-ops-fishbowl-teams.vercel.app

## What to try

1. **Dashboard** — KPIs, charts, open SO/PO/picks (demo data by default)
2. **Inventory** — search parts, cycle count write-back when Fishbowl is connected
3. **Connections** — point at your LAN Fishbowl server; sign in to Microsoft for real Teams
4. **Teams panel** — swipe/open from the right edge (or Teams button / Ctrl+Shift+T)
5. **AI assistant** — teal bubble for stock/order Q&A

## Notes

- Cloud deploy cannot reach a private-LAN Fishbowl host unless you expose it with a tunnel (see Connections UI).
- Microsoft sign-in needs an Azure app registration + client ID (configured under Connections).
