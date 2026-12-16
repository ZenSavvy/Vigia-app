# Node 22: lo pide el CLI de Capacitor y quedó declarado en `engines` del
# package.json. `yarn install` lo dejaba pasar por el --ignore-engines de abajo,
# pero `yarn run` sí valida el motor y el build reventaba en `yarn generate`.
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json yarn.lock ./

RUN yarn install --frozen-lockfile --ignore-engines

COPY . .

# Todo lo `public` de Nuxt se HORNEA en el bundle: no se lee en tiempo de
# ejecución, así que tiene que llegar aquí, en el build, o no llega nunca.
# Cada uno tiene default vacío a propósito — sin credencial el botón no se
# dibuja, que es mejor que dibujarlo y que truene.
ARG NUXT_PUBLIC_API_BASE=""
ARG NUXT_PUBLIC_GOOGLE_CLIENT_ID=""
ARG NUXT_PUBLIC_APPLE_CLIENT_ID=""
ARG NUXT_PUBLIC_GOOGLE_IOS_CLIENT_ID=""

# La API base vacía no se propaga: si no viene, gana el default de
# nuxt.config.ts (la URL de producción). Pasarla vacía la rompería.
#
# El `unset` no es de adorno: Docker mete los ARG en el entorno del RUN, así
# que `NUXT_PUBLIC_API_BASE` llega DEFINIDA aunque esté vacía, y Nuxt trata
# la cadena vacía como un override legítimo que pisa el default. Así se
# desplegó producción con apiBase:"" y el front pidiéndose el login a sí
# mismo (404). No basta con "no exportarla": hay que borrarla.
ENV NUXT_PUBLIC_GOOGLE_CLIENT_ID=$NUXT_PUBLIC_GOOGLE_CLIENT_ID \
    NUXT_PUBLIC_APPLE_CLIENT_ID=$NUXT_PUBLIC_APPLE_CLIENT_ID \
    NUXT_PUBLIC_GOOGLE_IOS_CLIENT_ID=$NUXT_PUBLIC_GOOGLE_IOS_CLIENT_ID

RUN if [ -z "$NUXT_PUBLIC_API_BASE" ]; then unset NUXT_PUBLIC_API_BASE; fi; \
    yarn generate; \
    grep -q 'apiBase:"https://' .output/public/index.html \
      || (echo "BUILD ABORTADO: apiBase quedó vacío o no es https. Revisa NUXT_PUBLIC_API_BASE." && exit 1)

FROM node:22-alpine AS runner

WORKDIR /app

COPY --from=builder /app/.output/public ./public

EXPOSE 8080
ENV PORT=8080

RUN yarn global add serve

CMD [ "serve", "public" ]
