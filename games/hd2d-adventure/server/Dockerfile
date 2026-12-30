# The game in a container. Build from the folder of the game:  docker build -f server/Dockerfile -t phasai .
# Alone it speaks plain http on 8080; compose.yaml puts https in front of it.
FROM node:22-alpine
WORKDIR /game
COPY index.html somsee.html ./
COPY src ./src
COPY assets ./assets
COPY vendor ./vendor
COPY lang ./lang
COPY web ./web
COPY server ./server
# PROXY=private: a proxy in the same private network is believed about the players' addresses
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATA=/data ROOT=/game PROXY=private MAXP=500
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server/server.mjs"]
