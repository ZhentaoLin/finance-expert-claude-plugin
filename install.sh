#!/bin/bash
# Finance Expert Plugin - Installation Script
# Usage: curl -fsSL <url>/install.sh | bash
# Or: ./install.sh

set -e

PLUGIN_DIR="$HOME/.claude/plugins/finance-expert"
LAUNCH_AGENT="$HOME/Library/LaunchAgents/com.finance-expert.chromadb.plist"

echo "=========================================="
echo "Finance Expert Plugin - Installation"
echo "=========================================="

# Check for required tools
command -v node >/dev/null 2>&1 || { echo "Error: Node.js is required. Install from https://nodejs.org"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "Error: Python 3 is required."; exit 1; }

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "Error: Node.js 18+ required (found v$NODE_VERSION)"
    exit 1
fi

echo ""
echo "Step 1: Setting up plugin directory..."
mkdir -p "$PLUGIN_DIR"

# If running from the plugin directory, we're already set up
if [ -f "$PLUGIN_DIR/plugin.json" ]; then
    echo "  Plugin files already in place."
else
    echo "  Error: Plugin files not found. Please clone/copy the plugin to $PLUGIN_DIR first."
    exit 1
fi

echo ""
echo "Step 2: Installing Node.js dependencies..."
cd "$PLUGIN_DIR/mcp-server"
npm install

echo ""
echo "Step 3: Building TypeScript..."
npm run build

echo ""
echo "Step 4: Setting up ChromaDB..."
mkdir -p "$PLUGIN_DIR/mcp-server/data/chroma"

# Find Python 3.12 or 3.11 (better compatibility with ChromaDB)
PYTHON_BIN=""
for py in python3.12 python3.11 python3; do
    if command -v $py >/dev/null 2>&1; then
        PY_VERSION=$($py --version 2>&1 | cut -d' ' -f2 | cut -d'.' -f1,2)
        echo "  Found $py (version $PY_VERSION)"
        PYTHON_BIN=$py
        break
    fi
done

if [ -z "$PYTHON_BIN" ]; then
    echo "  Error: Python 3 not found"
    exit 1
fi

# Create virtual environment for ChromaDB
VENV_DIR="$PLUGIN_DIR/mcp-server/data/chromadb-venv"
if [ ! -d "$VENV_DIR" ]; then
    echo "  Creating Python virtual environment..."
    $PYTHON_BIN -m venv "$VENV_DIR"
fi

echo "  Installing ChromaDB (this may take a few minutes)..."
source "$VENV_DIR/bin/activate"
pip install --quiet chromadb
deactivate

# Verify chroma CLI exists
if [ ! -f "$VENV_DIR/bin/chroma" ]; then
    echo "  Error: ChromaDB CLI not found after installation"
    exit 1
fi

echo ""
echo "Step 5: Setting up ChromaDB as background service..."

# Create launchd plist
cat > "$LAUNCH_AGENT" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.finance-expert.chromadb</string>
    <key>ProgramArguments</key>
    <array>
        <string>$VENV_DIR/bin/chroma</string>
        <string>run</string>
        <string>--path</string>
        <string>$PLUGIN_DIR/mcp-server/data/chroma</string>
        <string>--port</string>
        <string>8000</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>$PLUGIN_DIR/mcp-server/data/chromadb.log</string>
    <key>StandardErrorPath</key>
    <string>$PLUGIN_DIR/mcp-server/data/chromadb.error.log</string>
</dict>
</plist>
EOF

# Load the service
launchctl unload "$LAUNCH_AGENT" 2>/dev/null || true
launchctl load "$LAUNCH_AGENT"

# Wait for ChromaDB to start
echo "  Waiting for ChromaDB to start..."
sleep 3

# Verify ChromaDB is running
if curl -s http://localhost:8000/api/v2/heartbeat >/dev/null 2>&1; then
    echo "  ChromaDB is running!"
else
    echo "  Warning: ChromaDB may not have started. Check logs at:"
    echo "    $PLUGIN_DIR/mcp-server/data/chromadb.error.log"
fi

echo ""
echo "Step 6: Configure OpenAI API Key..."
if grep -q 'your-openai-api-key' "$PLUGIN_DIR/.mcp.json" 2>/dev/null; then
    echo "  Please edit $PLUGIN_DIR/.mcp.json"
    echo "  and replace 'your-openai-api-key' with your actual OpenAI API key."
    echo ""
    echo "  You can get an API key from: https://platform.openai.com/api-keys"
else
    echo "  API key already configured."
fi

echo ""
echo "=========================================="
echo "Installation Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Set your OpenAI API key (if not done):"
echo "   Edit: $PLUGIN_DIR/.mcp.json"
echo ""
echo "2. Ingest your textbooks:"
echo "   cd $PLUGIN_DIR/mcp-server"
echo "   export OPENAI_API_KEY='your-key'"
echo "   npx tsx src/knowledge/ingest.ts /path/to/book.pdf --collection investments"
echo ""
echo "3. Restart Claude Code to load the plugin"
echo ""
echo "4. Test with: /finance What is CAPM?"
echo ""
