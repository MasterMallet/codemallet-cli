#!/bin/bash

# CodeMallet CLI - Publish Preparation Script

set -e

echo "🔨 CodeMallet CLI - npm Publish Preparation"
echo ""

# Step 1: Clean
echo "📦 Step 1: Clean build artifacts"
rm -rf dist node_modules package-lock.json
echo "✓ Cleaned"
echo ""

# Step 2: Install dependencies
echo "📦 Step 2: Install dependencies"
pnpm install
echo "✓ Dependencies installed"
echo ""

# Step 3: Run tests
echo "🧪 Step 3: Run tests"
pnpm test
echo "✓ Tests passed"
echo ""

# Step 4: Build
echo "🔨 Step 4: Build"
pnpm run build
echo "✓ Build complete"
echo ""

# Step 5: Verify build output
echo "✅ Step 5: Verify build output"
echo ""
echo "Files in dist/:"
ls -lh dist/
echo ""
echo "Main entry points:"
ls -lh dist/cli/index.js 2>/dev/null || echo "❌ dist/cli/index.js not found"
echo ""

# Step 6: Test build
echo "🧪 Step 6: Test built CLI"
node dist/cli/index.js --version
node dist/cli/index.js --help
echo "✓ CLI executable works"
echo ""

# Step 7: Check package contents
echo "📦 Step 7: Check package contents"
# pnpm pack doesn't support --dry-run directly in some versions, or is not needed as Step 8 does it
echo "Skipping dry-run (pnpm pack doesn't support --dry-run)"
echo ""

# Step 8: Create tarball
echo "📦 Step 8: Create tarball"
pnpm pack
TARBALL=$(ls -t codemallet-cli-*.tgz | head -1)
echo "✓ Created: $TARBALL"
echo ""

# Step 9: Inspect tarball
echo "🔍 Step 9: Inspect tarball contents"
echo ""
tar -tzf "$TARBALL" | head -20
echo ""
echo "Total files in package:"
tar -tzf "$TARBALL" | wc -l
echo ""

# Step 10: Test local installation
echo "🧪 Step 10: Test local installation"
echo ""
echo "You can test the package with:"
echo "  npm install -g ./$TARBALL"
echo "  codemallet --version"
echo "  codemallet scan --help"
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Preparation complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Next steps:"
echo "  1. Test the tarball:"
echo "     npm install -g ./$TARBALL"
echo "     codemallet --version"
echo ""
echo "  2. If everything works, publish:"
echo "     npm login"
echo "     npm publish"
echo ""
echo "  3. Verify on npm:"
echo "     https://www.npmjs.com/package/codemallet-cli"
echo ""