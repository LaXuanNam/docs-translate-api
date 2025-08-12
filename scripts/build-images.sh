#!/bin/bash
echo "📦 Building Docker images..."

# Function to handle build errors
handle_error() {
  echo "❌ Build failed at: $1"
  exit 1
}

# Get services to build from arguments or default to all services
SERVICES_TO_BUILD="${@:-core bot scheduler}"
echo "🎯 Services to build: $SERVICES_TO_BUILD"

# Always build dependencies layer first (required for all services)
echo "🔨 Building dependencies layer..."
if docker build --target dependencies --cache-from $CI_REGISTRY_IMAGE/deps:latest --tag $CI_REGISTRY_IMAGE/deps:latest .; then
  echo "✅ Dependencies layer built successfully"
else
  handle_error "dependencies layer build"
fi

# Build only specified services in parallel  
echo "🔨 Building service images in parallel..."
pids=()
for svc in $SERVICES_TO_BUILD; do
  echo "Building $svc..."
  docker build --target production --build-arg APP_SERVICE=$svc \
    --cache-from $CI_REGISTRY_IMAGE/$svc:latest --cache-from $CI_REGISTRY_IMAGE/deps:latest \
    --tag $CI_REGISTRY_IMAGE/$svc:latest . &
  pids+=($!)
done

# Wait for all builds to complete
echo "⏳ Waiting for builds to complete..."
for pid in "${pids[@]}"; do
  if ! wait $pid; then
    handle_error "service image build (PID: $pid)"
  fi
done
echo "✅ All service images built successfully"

# Push dependencies image
echo "📤 Pushing dependencies image..."
if docker push $CI_REGISTRY_IMAGE/deps:latest; then
  echo "✅ Dependencies image pushed"
else
  handle_error "dependencies image push"
fi

# Push only built service images
echo "📤 Pushing service images..."
for svc in $SERVICES_TO_BUILD; do
  echo "Pushing $svc..."
  if docker push $CI_REGISTRY_IMAGE/$svc:latest; then
    echo "✅ $svc image pushed"
  else
    handle_error "$svc image push"
  fi
done

echo "✅ Build and push completed successfully!"
exit 0 