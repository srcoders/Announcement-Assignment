# MongoDB Replica Set Setup for Local Development

Prisma requires MongoDB to run as a replica set to perform transactions (used by `upsert` operations).

## Option 1: Configure Existing MongoDB as Replica Set

If you're running MongoDB locally, you need to configure it as a single-node replica set:

### Step 1: Stop MongoDB
```bash
# If running via Homebrew
brew services stop mongodb-community

# Or if running manually, stop the process
```

### Step 2: Start MongoDB with Replica Set Configuration

Create or edit your MongoDB configuration file (usually at `/usr/local/etc/mongod.conf` or `/opt/homebrew/etc/mongod.conf`):

```yaml
replication:
  replSetName: "rs0"
```

Or start MongoDB with command-line options:
```bash
mongod --replSet rs0 --bind_ip localhost --port 27017
```

### Step 3: Initialize the Replica Set

Connect to MongoDB and initialize:
```bash
mongosh
```

Then run:
```javascript
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017" }
  ]
})
```

You should see:
```
{
  ok: 1,
  ...
}
```

Exit mongosh:
```javascript
exit
```

### Step 4: Restart MongoDB (if needed)
```bash
# If using Homebrew
brew services restart mongodb-community

# Or start manually with the replica set config
```

## Option 2: Use MongoDB Atlas (Cloud)

MongoDB Atlas automatically runs as a replica set, so no configuration needed. Just use your Atlas connection string in your `.env` file:

```
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/announcement_bar?retryWrites=true&w=majority"
```

## Verify Replica Set Status

To verify your replica set is working:
```bash
mongosh
```

Then run:
```javascript
rs.status()
```

You should see status information about your replica set.

## Troubleshooting

If you get errors:
1. Make sure MongoDB is running: `brew services list` (or check your process)
2. Verify replica set: `mongosh --eval "rs.status()"`
3. Check MongoDB logs for any errors

