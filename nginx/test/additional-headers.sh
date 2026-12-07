#!/bin/sh

set -eu

image=${1:?Usage: additional-headers.sh NGINX_IMAGE}
network=
upstream=
proxies=

cleanup() {
  for container in $proxies $upstream; do
    docker rm -f "$container" >/dev/null
  done
  if [ -n "$network" ]; then
    docker network rm "$network" >/dev/null
  fi
}
trap cleanup EXIT

network=$(docker network create "pwa-headers-test-$$")
upstream=$(docker run -d --network "$network" --network-alias upstream --entrypoint sh nginx:mainline -c '
  printf "%s\n" "server { listen 80; default_type text/html; location / { root /usr/share/nginx/html; try_files /index.html =404; } }" > /etc/nginx/conf.d/default.conf
  exec nginx -g "daemon off;"
')

multi_channel='
shop1\.example\.com:
  channel: default
shop2\.example\.com:
  - baseHref: /en
    channel: default
'

# usage: start_proxy ADDITIONAL_HEADERS
start_proxy() {
  proxy=$(docker run -d --network "$network" \
    -e UPSTREAM_PWA=http://upstream:80 \
    -e CACHE=0 -e NGINX_WORKER_PROCESSES=1 -e NGINX_ENTRYPOINT_QUIET_LOGS=1 \
    -e MULTI_CHANNEL="$multi_channel" -e ADDITIONAL_HEADERS="$1" "$image")
  proxies="$proxies $proxy"

  docker exec "$proxy" curl -fsS --retry 20 --retry-connrefused --retry-delay 1 --max-time 2 \
    -H 'Host: shop1.example.com' -o /dev/null http://127.0.0.1/ || {
    docker logs "$proxy" 2>&1
    exit 1
  }
}

# usage: expect_headers HOST PATH EXPECTED_HEADER_LINES...
# every expected line must be present, an entry starting with '!' must be absent
expect_headers() {
  docker exec "$proxy" sh -ec '
    host=$1
    path=$2
    shift 2
    curl -fsS -D /tmp/headers-test -o /dev/null -H "Host: $host" "http://127.0.0.1$path"
    tr -d "\r" < /tmp/headers-test > /tmp/headers-test-clean
    for expected in "$@"; do
      case "$expected" in
        !*) ! grep -iq "^${expected#!}:" /tmp/headers-test-clean ;;
        *) grep -iqx "$expected" /tmp/headers-test-clean ;;
      esac || {
        echo "Unexpected headers for $host (expected: $expected):" >&2
        cat /tmp/headers-test-clean >&2
        exit 1
      }
    done
  ' sh "$@" || {
    docker logs "$proxy" 2>&1
    exit 1
  }
}

start_proxy '
headers:
  - X-Global: global
  - X-Global: second
  - X-Shared: global
  - X-Removed: global
domains:
  shop1\.example\.com:
    - X-Shared: shop1
    - x-removed:
    - X-Shop: shop1
  shop[12].+:
    - X-Pattern: pattern
  shop2:
    - X-Unanchored: unanchored
'
expect_headers shop1.example.com / 'X-Global: global' 'X-Global: second' 'X-Shared: shop1' 'X-Shop: shop1' 'X-Pattern: pattern' '!X-Removed'
expect_headers shop2.example.com /en 'X-Global: global' 'X-Shared: global' 'X-Removed: global' 'X-Pattern: pattern' '!X-Shop' '!X-Unanchored'

start_proxy '
domains:
  shop1\.example\.com:
    - X-Shop: shop1
'
expect_headers shop1.example.com / 'X-Shop: shop1'
expect_headers shop2.example.com /en '!X-Shop'

echo 'Domain-specific additional headers: passed'