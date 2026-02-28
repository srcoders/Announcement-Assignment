#!/bin/bash

# Quick MongoDB Start Script with Replica Set
# Run this script to start MongoDB with replica set configuration

echo "🚀 Starting MongoDB with replica set configuration..."

# Check if MongoDB is already running
if pgrep -f "mongod --replSet" > /dev/null; then
    echo "✅ MongoDB is already running with replica set"
    mongosh --eval "rs.status()" 2>&1 | head -5
    exit 0
fi

# Start MongoDB with replica set
echo "Starting mongod..."
mongod --replSet rs0 --dbpath /opt/homebrew/var/mongodb --bind_ip localhost --port 27017 > /tmp/mongod.log 2>&1 &
MONGOD_PID=$!

echo "⏳ Waiting for MongoDB to start (PID: $MONGOD_PID)..."
sleep 5

# Check if it started successfully
if ! ps -p $MONGOD_PID > /dev/null; then
    echo "❌ MongoDB failed to start. Check /tmp/mongod.log for errors:"
    tail -10 /tmp/mongod.log
    exit 1
fi

# Try to connect
for i in {1..10}; do
    if mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
        echo "✅ MongoDB is running!"
        break
    fi
    if [ $i -eq 10 ]; then
        echo "❌ MongoDB didn't start in time. Check /tmp/mongod.log"
        exit 1
    fi
    sleep 1
done

# Initialize replica set if not already initialized
echo "🔧 Checking replica set status..."
RS_STATUS=$(mongosh --quiet --eval "rs.status().ok" 2>&1)

if [ "$RS_STATUS" != "1" ]; then
    echo "📦 Initializing replica set..."
    mongosh --eval "rs.initiate({_id: 'rs0', members: [{_id: 0, host: 'localhost:27017'}]})" 2>&1
    sleep 2
else
    echo "✅ Replica set already initialized"
fi

# Verify replica set
echo "🔍 Verifying replica set..."
mongosh --eval "rs.status().set" 2>&1 | head -3

echo ""
echo "✅ MongoDB is ready with replica set!"
echo "   Keep this terminal open or run MongoDB in background"
echo "   To stop: pkill -f 'mongod --replSet'"

