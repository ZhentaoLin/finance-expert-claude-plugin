# Finance Expert System

A Claude Code plugin that provides finance expertise by combining knowledge from textbooks with calculation capabilities.

## Quick Install (New Machine)

```bash
# 1. Clone/download to the plugins directory
git clone <repo-url> ~/.claude/plugins/finance-expert
# Or download and extract to ~/.claude/plugins/finance-expert/

# 2. Run the install script
cd ~/.claude/plugins/finance-expert
./install.sh

# 3. Configure your OpenAI API key
cp .mcp.json.template .mcp.json
# Edit .mcp.json and add your API key from https://platform.openai.com/api-keys

# 4. Restart Claude Code

# 5. Ingest your textbooks (see "Adding New Books" section below)
```

### Requirements

- **macOS** (uses launchd for background service)
- **Node.js 18+**
- **Python 3.11 or 3.12** (for ChromaDB)
- **OpenAI API key** (for embeddings)

## Architecture

```
finance-expert/
├── plugin.json              # Plugin manifest
├── .mcp.json               # MCP server config (contains OPENAI_API_KEY)
├── commands/               # Slash commands
│   ├── finance.md          # /finance - general finance queries
│   ├── invest.md           # /invest - investment analysis
│   ├── analyze.md          # /analyze - financial statement analysis
│   └── calculate.md        # /calculate - financial calculations
├── skills/
│   └── finance-expert.md   # Auto-activated skill for finance topics
└── mcp-server/
    ├── package.json
    ├── tsconfig.json
    ├── src/                 # TypeScript source
    ├── dist/               # Compiled JavaScript
    └── data/
        ├── chroma/         # ChromaDB persistent storage
        └── chromadb-venv/  # Python venv for ChromaDB server
```

## Dependencies

### ChromaDB Server (Background Service)

ChromaDB runs as a macOS background service via launchd.

**Service location:** `~/Library/LaunchAgents/com.finance-expert.chromadb.plist`

**Manage the service:**
```bash
# Check status
launchctl list | grep chromadb

# Stop
launchctl stop com.finance-expert.chromadb

# Start
launchctl start com.finance-expert.chromadb

# View logs
tail -f ~/.claude/plugins/finance-expert/mcp-server/data/chromadb.log
tail -f ~/.claude/plugins/finance-expert/mcp-server/data/chromadb.error.log

# Reload config after changes
launchctl unload ~/Library/LaunchAgents/com.finance-expert.chromadb.plist
launchctl load ~/Library/LaunchAgents/com.finance-expert.chromadb.plist
```

**Verify ChromaDB is running:**
```bash
curl http://localhost:8000/api/v2/heartbeat
# Should return: {"nanosecond heartbeat":...}
```

### OpenAI API Key

The API key is stored in `.mcp.json`. To update:
```bash
# Edit the file and replace the OPENAI_API_KEY value
vim ~/.claude/plugins/finance-expert/.mcp.json
```

## Current Knowledge Base

| Collection | Source | Documents |
|------------|--------|-----------|
| `investments` | Bodie, Kane, Marcus - Investments 13e | ~1,500 chunks |
| `corporate_finance` | Ross, Westerfield - Corporate Finance | ~1,500 chunks |
| `accounting` | Libby - Financial Accounting 11e | ~1,600 chunks |

## Adding New Books

### 1. Ensure ChromaDB is running
```bash
curl http://localhost:8000/api/v2/heartbeat
```

### 2. Set the OpenAI API key
```bash
export OPENAI_API_KEY="your-key-here"
# Or the ingestion script will use the key from .mcp.json if you source it
```

### 3. Run the ingestion script
```bash
cd ~/.claude/plugins/finance-expert/mcp-server

# Basic usage - collection name derived from filename
npx tsx src/knowledge/ingest.ts /path/to/textbook.pdf

# Specify collection name explicitly
npx tsx src/knowledge/ingest.ts /path/to/textbook.pdf --collection taxation

# Use fixed-size chunking instead of section-based
npx tsx src/knowledge/ingest.ts /path/to/textbook.pdf --strategy fixed --chunk-size 1500
```

**Collection naming conventions:**
- `investments` - Investment/portfolio theory
- `corporate_finance` - Corporate finance topics
- `accounting` - Financial accounting
- `taxation` - Tax planning (future)
- Use lowercase with underscores

### 4. Verify ingestion
```bash
# Test a search query
cd ~/.claude/plugins/finance-expert/mcp-server
OPENAI_API_KEY="your-key" node -e "
import { searchKnowledge } from './dist/tools/search.js';
const result = await searchKnowledge('your test query', ['your_collection'], 3);
console.log(result);
"
```

## MCP Server Tools

The MCP server exposes these tools to Claude:

| Tool | Purpose |
|------|---------|
| `search_knowledge` | RAG search across textbook content |
| `calculate_formula` | Execute financial formulas |
| `get_ratio` | Calculate financial ratios with interpretation |
| `explain_concept` | Get detailed concept explanations |
| `get_framework` | Get decision frameworks for scenarios |

### Available Formulas

**Time Value of Money:** `pv`, `fv`, `pv_annuity`, `fv_annuity`, `perpetuity`, `growing_perpetuity`

**Capital Budgeting:** `npv`, `irr`, `payback_period`, `discounted_payback`, `profitability_index`

**Valuation:** `ev`, `fcf`, `fcfe`, `gordon_growth`

**Portfolio Analysis:** `capm`, `beta`, `sharpe_ratio`, `treynor_ratio`, `jensens_alpha`, `wacc`, `dupont_roe`, `portfolio_return`, `portfolio_std`, `information_ratio`

### Available Ratios

**Liquidity:** `current_ratio`, `quick_ratio`, `cash_ratio`

**Solvency:** `debt_to_equity`, `debt_to_assets`, `interest_coverage`

**Profitability:** `gross_margin`, `operating_margin`, `net_margin`, `roa`, `roe`, `roic`

**Efficiency:** `asset_turnover`, `inventory_turnover`, `receivables_turnover`, `payables_turnover`, `cash_conversion_cycle`

**Market:** `pe`, `pb`, `dividend_yield`, `payout_ratio`

## Development

### Rebuild after code changes
```bash
cd ~/.claude/plugins/finance-expert/mcp-server
npm run build
```

### Test calculations locally
```bash
cd ~/.claude/plugins/finance-expert/mcp-server
node -e "
import { calculateFormula } from './dist/tools/calculate.js';
console.log(calculateFormula('npv', {
  cashFlows: [100, 200, 300],
  discountRate: 0.10,
  initialInvestment: 400
}));
"
```

### Source files

- `src/index.ts` - MCP server entry point
- `src/tools/search.ts` - Knowledge search implementation
- `src/tools/calculate.ts` - Formula calculation router
- `src/tools/ratios.ts` - Financial ratio calculations
- `src/knowledge/ingest.ts` - PDF ingestion script
- `src/knowledge/chunker.ts` - Text chunking logic
- `src/knowledge/embedder.ts` - OpenAI embedding generation
- `src/formulas/*.ts` - Formula implementations

## Troubleshooting

### ChromaDB not responding
```bash
# Check if service is running
launchctl list | grep chromadb

# Check logs
cat ~/.claude/plugins/finance-expert/mcp-server/data/chromadb.error.log

# Restart service
launchctl stop com.finance-expert.chromadb
launchctl start com.finance-expert.chromadb
```

### Embedding errors (token limit exceeded)
The embedder automatically splits long texts into chunks under 15,000 characters and averages their embeddings. If errors persist, the text may have unusual formatting. Check the source PDF.

### MCP server not connecting
1. Verify the server builds: `npm run build`
2. Check `.mcp.json` has correct paths
3. Restart Claude Code to reload the plugin

### Search returns no results
1. Verify ChromaDB is running
2. Check collection exists and has documents
3. Verify OPENAI_API_KEY is valid

## Publishing / Distribution

To share this plugin or use on another machine:

### Option 1: Git Repository (Recommended)

```bash
# On source machine - initialize git repo
cd ~/.claude/plugins/finance-expert
git init
git add .
git commit -m "Initial commit"

# Push to GitHub/GitLab (create repo first)
git remote add origin https://github.com/yourusername/finance-expert.git
git push -u origin main
```

On the new machine:
```bash
git clone https://github.com/yourusername/finance-expert.git ~/.claude/plugins/finance-expert
cd ~/.claude/plugins/finance-expert
./install.sh
```

### Option 2: ZIP Archive

```bash
# On source machine - create distributable archive
cd ~/.claude/plugins
zip -r finance-expert.zip finance-expert \
    -x "finance-expert/mcp-server/node_modules/*" \
    -x "finance-expert/mcp-server/dist/*" \
    -x "finance-expert/mcp-server/data/chroma/*" \
    -x "finance-expert/mcp-server/data/chromadb-venv/*" \
    -x "finance-expert/mcp-server/data/*.log" \
    -x "finance-expert/.mcp.json"
```

On the new machine:
```bash
# Extract
unzip finance-expert.zip -d ~/.claude/plugins/

# Install
cd ~/.claude/plugins/finance-expert
./install.sh
```

### What's NOT included (user must provide):

1. **OpenAI API key** - Each user needs their own key
2. **Textbook PDFs** - Must be ingested on each machine
3. **ChromaDB data** - Built from PDF ingestion

### Files included in distribution:

```
finance-expert/
├── plugin.json           # Plugin manifest
├── .mcp.json.template    # Template for API key config
├── .gitignore
├── install.sh            # Automated setup script
├── README.md
├── commands/*.md         # Slash commands
├── skills/*.md           # Skills
└── mcp-server/
    ├── package.json
    ├── tsconfig.json
    └── src/              # TypeScript source code
```

## Future Extensions

- **Taxation module**: Add tax planning textbooks to `taxation` collection
- **Real-time data**: Integrate with financial data APIs
- **Custom formulas**: Add domain-specific calculations
