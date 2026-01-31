#!/bin/bash

# Release script for Dev2lz
# This script increments the version, builds for all platforms, and creates a GitHub release

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Dev2lz Release Script${NC}"
echo ""

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    echo -e "${RED}❌ Error: Not in a git repository${NC}"
    exit 1
fi

# Check if working directory is clean
if ! git diff-index --quiet HEAD --; then
    echo -e "${RED}❌ Error: Working directory is not clean. Please commit or stash changes.${NC}"
    exit 1
fi

# Check if gh CLI is installed
if ! command -v gh &> /dev/null; then
    echo -e "${RED}❌ Error: GitHub CLI (gh) is not installed${NC}"
    echo "Install it from: https://cli.github.com/"
    exit 1
fi

# Get current version from package.json
CURRENT_VERSION=$(node -p "require('./package.json').version")
echo -e "Current version: ${YELLOW}${CURRENT_VERSION}${NC}"
echo ""

# Ask user for version increment type
echo "Select version increment type:"
echo "  1) patch (0.1.0 -> 0.1.1)"
echo "  2) minor (0.1.0 -> 0.2.0)"
echo "  3) major (0.1.0 -> 1.0.0)"
echo "  4) custom"
echo ""
read -p "Enter choice [1-4]: " choice

case $choice in
    1)
        VERSION_TYPE="patch"
        ;;
    2)
        VERSION_TYPE="minor"
        ;;
    3)
        VERSION_TYPE="major"
        ;;
    4)
        read -p "Enter new version (e.g., 1.2.3): " NEW_VERSION
        ;;
    *)
        echo -e "${RED}❌ Invalid choice${NC}"
        exit 1
        ;;
esac

# Increment version if not custom
if [ "$choice" != "4" ]; then
    NEW_VERSION=$(node -e "
        const pkg = require('./package.json');
        const parts = pkg.version.split('.');
        let [major, minor, patch] = parts.map(Number);
        if ('$VERSION_TYPE' === 'major') { major++; minor=0; patch=0; }
        else if ('$VERSION_TYPE' === 'minor') { minor++; patch=0; }
        else { patch++; }
        console.log(\`\${major}.\${minor}.\${patch}\`);
    ")
fi

echo -e "New version: ${GREEN}${NEW_VERSION}${NC}"
echo ""
read -p "Continue with release? [y/N] " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Release cancelled${NC}"
    exit 0
fi

echo ""
echo -e "${GREEN}📝 Updating version in package.json...${NC}"
# Update version in package.json
node -e "
    const fs = require('fs');
    const pkg = require('./package.json');
    pkg.version = '$NEW_VERSION';
    fs.writeFileSync('./package.json', JSON.stringify(pkg, null, 2) + '\n');
"

echo -e "${GREEN}✓ Version updated${NC}"
echo ""

# Commit version change
echo -e "${GREEN}💾 Committing version change...${NC}"
git add package.json
git commit -m "chore: bump version to ${NEW_VERSION}"
echo -e "${GREEN}✓ Changes committed${NC}"
echo ""

# Create git tag
echo -e "${GREEN}🏷️  Creating git tag v${NEW_VERSION}...${NC}"
git tag -a "v${NEW_VERSION}" -m "Release v${NEW_VERSION}"
echo -e "${GREEN}✓ Tag created${NC}"
echo ""

# Push changes and tags
echo -e "${GREEN}📤 Pushing changes to remote...${NC}"
git push origin main
git push origin "v${NEW_VERSION}"
echo -e "${GREEN}✓ Changes pushed${NC}"
echo ""

# Build for all platforms
echo -e "${GREEN}🔨 Building for all platforms...${NC}"
echo "This may take several minutes..."
echo ""

export GH_TOKEN="${GH_TOKEN:-$(gh auth token)}"

npm run build:all

echo ""
echo -e "${GREEN}✓ Build completed${NC}"
echo ""

# Create GitHub release
echo -e "${GREEN}📦 Creating GitHub release...${NC}"

# Find all built artifacts
ARTIFACTS=$(find dist -type f \( \
    -name "*.dmg" -o \
    -name "*.zip" -o \
    -name "*.exe" -o \
    -name "*.AppImage" -o \
    -name "*.deb" -o \
    -name "*.rpm" -o \
    -name "latest*.yml" \
\) | tr '\n' ' ')

if [ -z "$ARTIFACTS" ]; then
    echo -e "${RED}❌ Error: No artifacts found in dist/${NC}"
    exit 1
fi

echo "Artifacts to upload:"
echo "$ARTIFACTS" | tr ' ' '\n'
echo ""

# Generate release notes
CHANGELOG=$(cat << EOF
## What's New in v${NEW_VERSION}

### Features
- List new features here

### Bug Fixes
- List bug fixes here

### Improvements
- List improvements here

---

**Full Changelog**: https://github.com/dev2lz/dev2lz/compare/v${CURRENT_VERSION}...v${NEW_VERSION}

## Installation

### macOS
- Download \`Dev2lz-${NEW_VERSION}-mac.dmg\` for Intel Macs
- Download \`Dev2lz-${NEW_VERSION}-arm64-mac.dmg\` for Apple Silicon Macs

### Windows
- Download \`Dev2lz-Setup-${NEW_VERSION}.exe\` for installer
- Download \`Dev2lz-${NEW_VERSION}.exe\` for portable version

### Linux
- Download \`.AppImage\` for universal Linux
- Download \`.deb\` for Debian/Ubuntu
- Download \`.rpm\` for Fedora/RHEL

## Auto-Update
This release includes auto-update support. Existing users will be notified of the update automatically.
EOF
)

# Create release
gh release create "v${NEW_VERSION}" \
    --title "v${NEW_VERSION}" \
    --notes "$CHANGELOG" \
    $ARTIFACTS

echo ""
echo -e "${GREEN}✅ Release v${NEW_VERSION} created successfully!${NC}"
echo ""
echo -e "View release at: ${YELLOW}https://github.com/dev2lz/dev2lz/releases/tag/v${NEW_VERSION}${NC}"
echo ""
echo -e "${GREEN}🎉 All done!${NC}"