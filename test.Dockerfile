FROM nginx:1.27-alpine
RUN apk update && apk upgrade --no-cache &&     apk add --no-cache libxml2>=2.13.9-r1 --repository=http://dl-cdn.alpinelinux.org/alpine/edge/main
