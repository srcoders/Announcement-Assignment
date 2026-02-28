#!/bin/bash

# MongoDB Replica Set Setup Script
# This script sets up MongoDB as a single-node replica set for local development

echo "Setting up MongoDB as a replica set..."

# Step 1: Stop any running MongoDB instances
echo "1. Stopping existing MongoDB processes..."
pkill -f "mongod" || echo "   No MongoDB processes found to stop"
sleep 2

# Step 2: Start MongoDB with replica set configuration
echo "2. Starting MongoDB with replica set configuration..."
mongod --replSet rs0 --dbpath /opt/homebrew/var/mongodb --bind_ip localhost --port 27017 > /tmp/mongod-replica.log 2>&1 &
MONGOD_PID=$!
echo "   MongoDB started with PID: $MONGOD_PID"

# Step 3: Wait for MongoDB to be ready
echo "3. Waiting for MongoDB to start..."
sleep 5

# Step 4: Initialize the replica set
echo "4. Initializing replica set..."
mongosh --eval "rs.initiate({_id: 'rs0', members: [{_id: 0, host: 'localhost:27017'}]})" 2>&1

# Step 5: Verify replica set status
echo "5. Verifying replica set status..."
sleep 2
mongosh --eval "rs.status()" 2>&1 | head -10

echo ""
echo "✅ Setup complete! MongoDB is now running as a replica set."
echo "   To keep MongoDB running, don't close this terminal."
echo "   Or run: mongod --replSet rs0 --dbpath /opt/homebrew/var/mongodb --bind_ip localhost --port 27017"
echo ""
echo "   To stop MongoDB: pkill -f 'mongod --replSet'"

