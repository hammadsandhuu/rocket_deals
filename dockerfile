FROM node:22.11.0-slim

WORKDIR /app

ARG COMMIT_SHA=unknown
ENV COMMIT_SHA=${COMMIT_SHA}

# Setup a path for using local npm packages
RUN mkdir -p /opt/node_modules

COPY ./package.json /app
COPY ./pnpm-lock.yaml /app

RUN npm -g install pnpm

RUN CI=true pnpm i

COPY ./ /app

RUN pnpm build

EXPOSE 8888

CMD ["pnpm", "start"]