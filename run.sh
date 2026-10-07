#!/usr/bin/env bash
# Zynora Cross-Platform Launcher
echo "===================================================="
echo "  STARTING ZYNORA AIR-GAPPED RAG SYSTEM"
echo "===================================================="
echo ""

# Find Local IP
LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
[ -z "$LOCAL_IP" ] && LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null)

echo "[1/2] Server launching on:"
echo "  - Local Device: http://localhost:4000"
if [ -n "$LOCAL_IP" ]; then
  echo "  - Any Phone/Tablet on Wi-Fi: http://$LOCAL_IP:4000"
fi
echo ""

# Open default browser
if which xdg-open > /dev/null; then
  xdg-open http://localhost:4000 &
elif which open > /dev/null; then
  open http://localhost:4000 &
fi

echo "Starting Node.js backend..."
node server/server.js
