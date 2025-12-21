#!/bin/sh
# Generate env-config.js with runtime environment variables
cat > /usr/share/nginx/html/env-config.js <<EOF
window.env = {
  VITE_API_URL: "${VITE_API_URL:-http://localhost:8080/api}",
  VITE_GOOGLE_MAPS_API_KEY: "${VITE_GOOGLE_MAPS_API_KEY:-}"
};
EOF
