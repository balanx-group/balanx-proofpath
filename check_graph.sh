#!/bin/sh
set -eu
cd "$(dirname "$0")"
name=proofpath-graph-e2e
id=$(docker run --rm -d --pull never --name "$name" --label proofpath.fixture=public-synthetic-v1 \
    --hostname localhost --network none --cpus 2 --memory 1500m \
    -e NEO4J_AUTH=none -e NEO4J_server_memory_heap_initial__size=256m \
    -e NEO4J_server_memory_heap_max__size=512m -e NEO4J_server_memory_pagecache_size=128m \
    -e NEO4J_server_default__listen__address=127.0.0.1 neo4j:5.26-community)
trap 'docker stop "$id" >/dev/null' EXIT
i=0
until docker exec "$id" cypher-shell 'RETURN 1 AS ready;' >/dev/null 2>&1; do
    i=$((i+1))
    if [ "$i" -ge 20 ]; then echo 'Isolated graph failed to start' >&2; exit 1; fi
    sleep 1
done
python3 neo4j_evaluation.py
python3 neo4j_evaluation.py
