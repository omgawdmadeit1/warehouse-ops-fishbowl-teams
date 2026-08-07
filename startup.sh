#!/bin/sh
set -eu
cd /workspace

# App on 8080
if ! curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  npm run dev >>/tmp/app-startup.log 2>&1 &
  # wait briefly for bind
  for i in 1 2 3 4 5 6 7 8 9 10; do
    curl -sf -o /dev/null --max-time 1 http://127.0.0.1:8080/ && break
    sleep 1
  done
fi

# Public tunnel (best-effort) so external testers can reach the running preview
if [ -x /tmp/cloudflared ]; then
  if ! kill -0 "$(cat /tmp/cf-tunnel.pid 2>/dev/null)" 2>/dev/null; then
    /tmp/cloudflared tunnel --url http://127.0.0.1:8080 --no-autoupdate >>/tmp/cf-tunnel.log 2>&1 &
    echo $! > /tmp/cf-tunnel.pid
  fi
fi
exit 0
