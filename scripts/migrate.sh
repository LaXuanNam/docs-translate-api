#!/bin/bash
echo "🗄️ Running migrations..."

# Sync prisma files
echo "📁 Syncing prisma files..."
if rsync -qah prisma/ ubuntu@"$IP_TEST_SERVER":~/translate-tool/backend/prisma/; then
  echo "✅ Prisma files synced successfully"
else
  echo "❌ Failed to sync prisma files"
  exit 1
fi

# Run migrations on server
echo "🚀 Executing migrations on server..."
if ssh -i ~/.ssh/id_rsa ubuntu@$IP_TEST_SERVER << 'EOF'
  cd ~/translate-tool/backend
  
  echo "📦 Running migrate container (one-off, profile=migrate)..."
  if docker compose -f docker-compose-deploy.yml --profile migrate run --rm migrate; then
    echo "✅ Migration deploy and client generation completed"
  else
    echo "❌ Migrate container failed"
    exit 1
  fi
  
  echo "✅ All migrations completed successfully"
EOF
then
  echo "✅ Migration process completed successfully"
  exit 0
else
  echo "❌ Migration process failed"
  exit 1
fi 