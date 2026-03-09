#!/bin/bash
set -e

echo "=== Deploying to Firebase ==="

# Deploy Firestore rules and indexes
echo "Deploying Firestore rules and indexes..."
firebase deploy --only firestore:rules,firestore:indexes

echo ""
echo "=== Firestore rules and indexes deployed ==="
echo ""
echo "If you haven't set up App Hosting yet, run:"
echo "  firebase apphosting:backends:create"
echo ""
echo "Once set up, pushes to your connected Git branch will auto-deploy."
echo "Or manually deploy with:"
echo "  firebase apphosting:rollouts:create"
