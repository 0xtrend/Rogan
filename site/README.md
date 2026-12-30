Render Web Service | Node 22 | one always-on instance
Build command: node --check server.cjs
Start command: node server.cjs
Health: /health
Set XAI_API_KEY privately in Render. Generate a long random STREAM_ADMIN secret. Set AUTO_LIVE=true to begin paid generation on startup even with zero viewers. Default blueprint leaves it off. PORT is automatic. Optional XAI_MODEL defaults to grok-4.7.
Visit /operator with STREAM_ADMIN to start or stop. To stay stopped through restarts set AUTO_LIVE=false. No database or npm install required. No keys in Git. Synthetic parody is generated without editorial review. The studio renders on each viewer's device. Use fullscreen and enable sound to capture in OBS.
