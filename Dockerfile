FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY index.html styles.css app.js config.js config.example.js admin.html admin.css admin.js manifest.webmanifest icon.svg sw.js ./
ENV NODE_ENV=production
EXPOSE 8787
CMD ["node", "server/server.js"]
