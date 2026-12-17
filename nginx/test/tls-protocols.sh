#!/bin/sh

set -eu

image=${1:?Usage: tls-protocols.sh NGINX_IMAGE}
volume=
proxy=

cleanup() {
  if [ -n "$proxy" ]; then
    docker rm -f "$proxy" >/dev/null
  fi
  if [ -n "$volume" ]; then
    docker volume rm "$volume" >/dev/null
  fi
}
trap cleanup EXIT

volume=$(docker volume create "pwa-tls-test-$$")
docker run --rm -v "$volume:/certs" --entrypoint openssl "$image" req -x509 -newkey rsa:2048 -nodes \
  -keyout /certs/key.pem -out /certs/cert.pem -days 1 -subj /CN=localhost 2>/dev/null

proxy=$(docker run -d -v "$volume:/var/nginx/certs:ro" \
  -e UPSTREAM_PWA=http://localhost:4200 -e SSL=on \
  -e CACHE=0 -e NGINX_WORKER_PROCESSES=1 -e NGINX_ENTRYPOINT_QUIET_LOGS=1 "$image")

docker exec "$proxy" sh -c '
  for i in $(seq 20); do
    curl -ks -o /dev/null https://127.0.0.1/ && exit 0
    sleep 1
  done
  exit 1
' || {
  docker logs "$proxy" 2>&1
  exit 1
}

# usage: expect_handshake accepted|rejected DESCRIPTION OPENSSL_S_CLIENT_OPTIONS...
expect_handshake() {
  expected=$1
  description=$2
  shift 2
  if docker exec "$proxy" sh -c 'echo | openssl s_client -connect 127.0.0.1:443 "$@" 2>&1 | grep -q "^New, TLS"' sh "$@"; then
    actual=accepted
  else
    actual=rejected
  fi
  if [ "$actual" != "$expected" ]; then
    echo "$description: expected $expected, but was $actual" >&2
    exit 1
  fi
}

expect_handshake rejected 'TLS 1.0' -tls1 -cipher 'DEFAULT:@SECLEVEL=0'
expect_handshake rejected 'TLS 1.1' -tls1_1 -cipher 'DEFAULT:@SECLEVEL=0'
expect_handshake accepted 'TLS 1.2' -tls1_2
expect_handshake accepted 'TLS 1.3' -tls1_3
expect_handshake rejected 'TLS 1.2 without forward secrecy' -tls1_2 -cipher AES256-GCM-SHA384
expect_handshake rejected 'TLS 1.2 with CBC cipher' -tls1_2 -cipher 'ECDHE-RSA-AES128-SHA:@SECLEVEL=0'

echo 'TLS protocols and ciphers: passed'
