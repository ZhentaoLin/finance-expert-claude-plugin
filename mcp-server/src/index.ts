#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";

import { searchKnowledge, explainConcept, getFramework } from "./tools/search.js";
import { calculateFormula } from "./tools/calculate.js";
import { calculateRatio } from "./tools/ratios.js";

const server = new Server(
  {
    name: "finance-expert",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const tools: Tool[] = [
  {
    name: "search_knowledge",
    description:
      "Search across finance textbook knowledge base (investments, corporate finance, accounting). Returns relevant passages with source attribution.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query or question about finance concepts",
        },
        collections: {
          type: "array",
          items: { type: "string" },
          description:
            "Optional: specific collections to search (investments, corporate_finance, accounting). Defaults to all.",
        },
        limit: {
          type: "number",
          description: "Number of results to return (default: 5)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "calculate_formula",
    description:
      "Execute financial calculations including NPV, IRR, WACC, CAPM, time value of money, and more.",
    inputSchema: {
      type: "object",
      properties: {
        formula: {
          type: "string",
          enum: [
            "pv",
            "fv",
            "pv_annuity",
            "fv_annuity",
            "perpetuity",
            "growing_perpetuity",
            "npv",
            "irr",
            "payback_period",
            "discounted_payback",
            "profitability_index",
            "capm",
            "beta",
            "sharpe_ratio",
            "treynor_ratio",
            "jensens_alpha",
            "wacc",
            "dupont_roe",
            "fcf",
            "ev",
          ],
          description: "The formula to calculate",
        },
        params: {
          type: "object",
          description: "Parameters for the formula (varies by formula type)",
        },
      },
      required: ["formula", "params"],
    },
  },
  {
    name: "get_ratio",
    description:
      "Calculate and interpret financial ratios from provided data. Includes liquidity, solvency, profitability, and turnover ratios.",
    inputSchema: {
      type: "object",
      properties: {
        ratio: {
          type: "string",
          enum: [
            "current_ratio",
            "quick_ratio",
            "cash_ratio",
            "debt_to_equity",
            "debt_to_assets",
            "interest_coverage",
            "gross_margin",
            "operating_margin",
            "net_margin",
            "roa",
            "roe",
            "roic",
            "asset_turnover",
            "inventory_turnover",
            "receivables_turnover",
            "payables_turnover",
            "days_sales_outstanding",
            "days_inventory",
            "days_payables",
            "cash_conversion_cycle",
          ],
          description: "The ratio to calculate",
        },
        values: {
          type: "object",
          description: "Financial values needed for the ratio calculation",
        },
        interpret: {
          type: "boolean",
          description: "Whether to include interpretation of the result (default: true)",
        },
      },
      required: ["ratio", "values"],
    },
  },
  {
    name: "explain_concept",
    description:
      "Get a detailed explanation of a specific finance concept with examples and context from textbooks.",
    inputSchema: {
      type: "object",
      properties: {
        concept: {
          type: "string",
          description: "The finance concept to explain (e.g., 'CAPM', 'WACC', 'working capital')",
        },
        depth: {
          type: "string",
          enum: ["brief", "detailed", "comprehensive"],
          description: "Level of detail (default: detailed)",
        },
      },
      required: ["concept"],
    },
  },
  {
    name: "get_framework",
    description:
      "Retrieve a decision framework or analytical approach for a specific finance scenario.",
    inputSchema: {
      type: "object",
      properties: {
        scenario: {
          type: "string",
          description:
            "The scenario or decision type (e.g., 'capital budgeting', 'valuation', 'portfolio construction')",
        },
      },
      required: ["scenario"],
    },
  },
];

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "search_knowledge": {
        const { query, collections, limit } = args as {
          query: string;
          collections?: string[];
          limit?: number;
        };
        const results = await searchKnowledge(query, collections, limit);
        return {
          content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
        };
      }

      case "calculate_formula": {
        const { formula, params } = args as {
          formula: string;
          params: Record<string, unknown>;
        };
        const result = calculateFormula(formula, params);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "get_ratio": {
        const { ratio, values, interpret } = args as {
          ratio: string;
          values: Record<string, number>;
          interpret?: boolean;
        };
        const result = calculateRatio(ratio, values, interpret ?? true);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "explain_concept": {
        const { concept, depth } = args as {
          concept: string;
          depth?: "brief" | "detailed" | "comprehensive";
        };
        const result = await explainConcept(concept, depth ?? "detailed");
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "get_framework": {
        const { scenario } = args as { scenario: string };
        const result = await getFramework(scenario);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      default:
        return {
          content: [{ type: "text", text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [{ type: "text", text: `Error: ${errorMessage}` }],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Finance Expert MCP server running on stdio");
}

main().catch(console.error);
