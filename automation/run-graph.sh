#!/bin/bash
set -euo pipefail
[[ $# == 0 ]]
cd "$(dirname "$0")/.."
image='neo4j@sha256:1d8d184679210c332c1ce719bc6b4d17dbed03ee80c419d0c10296fe6ecf3fd5'
name=proofpath-read-only
seed=''
cid=''
cleanup() {
  if [[ -n "$cid" ]]; then docker rm -fv "$cid" >/dev/null 2>&1 || true; fi
  if [[ -n "$seed" ]]; then docker rm -fv "$seed" >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT
boot=(--pull never --detach --network none --hostname localhost --cpus 1 --memory 1400m
  --label proofpath.fixture=github-public-v1 -e NEO4J_AUTH=none
  -e NEO4J_server_default__listen__address=127.0.0.1
  -e NEO4J_server_memory_heap_initial__size=256m -e NEO4J_server_memory_heap_max__size=512m
  -e NEO4J_server_memory_pagecache_size=128m)
ready() {
  for n in {1..16}; do
    if docker exec "$1" cypher-shell --access-mode read 'RETURN 1 AS ready;' >/dev/null 2>&1; then return; fi
    [[ $(docker inspect --format '{{.State.Running}}' "$1" 2>/dev/null) == true ]] || break
    sleep 1
  done
  echo 'Isolated database startup failed' >&2
  exit 1
}
# Neo4j initializes its empty store before it can open read-only. No fixture enters the seed.
seed=$(docker run "${boot[@]}" "$image")
ready "$seed"
docker stop -t 30 "$seed" >/dev/null
cid=$(docker run "${boot[@]}" --name "$name" --volumes-from "$seed" \
  -e NEO4J_server_databases_default__to__read__only=true "$image")
ready "$cid"
python3 -I -B automation/graph.py
