#!/bin/bash

# Check if redis-cli is installed
if ! command -v redis-cli &> /dev/null; then
    echo "redis-cli could not be found. Please install redis-tools or use the docker container if running via docker."
    exit 1
fi

echo "Checking Redis for leaderboard keys..."
KEYS=$(redis-cli keys "leaderboard:*")

if [ -z "$KEYS" ]; then
    echo "No leaderboard keys found in Redis."
    echo "Try triggering the endpoint: curl http://localhost:3000/api/leaderboard/memory"
else
    echo "Found keys:"
    echo "$KEYS"
    
    for key in $KEYS; do
        TTL=$(redis-cli ttl "$key")
        echo "Key: $key | TTL: $TTL seconds"
    done
fi
