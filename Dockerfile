FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json build.mjs server.mjs ./
COPY --chown=node:node public ./public
RUN chown node:node /app
USER node
EXPOSE 8080
CMD ["npm","start"]
