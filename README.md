# Warehouse Ops — Fishbowl + Teams + AI

Modern warehouse management UI with Fishbowl Advanced API integration, Microsoft Teams (Graph/MSAL), and an ops AI assistant.

## Live app

**Production (custom):** https://teamfish.grok.me  
**Production (Vercel):** https://warehouse-ops-fishbowl-teams.vercel.app

## What to try

1. **My Board** — customizable Fishbowl function widgets, arrange per user
2. **Exception paths** — stop / escalate / override coaching on every widget
3. **Escalation desk** — routed workflows with SLA, roles, Teams notify
4. **Inventory / SO / PO** — search, issue, receive, cycle count write-back when Fishbowl is connected
5. **Connections** — point at your LAN Fishbowl server; sign in to Microsoft for real Teams
6. **Teams panel** — swipe/open from the right edge (or Teams button / Ctrl+Shift+T)
7. **AI assistant** — teal bubble for stock/order Q&A

## Notes

- Cloud deploy cannot reach a private-LAN Fishbowl host unless you expose it with a tunnel (see Connections UI).
- Microsoft sign-in needs an Azure app registration + client ID (configured under Connections).
