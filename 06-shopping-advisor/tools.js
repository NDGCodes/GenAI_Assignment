import { TavilySearch } from "@langchain/tavily";
import { tool } from "langchain";
import { z } from "zod";
import { config } from "../shared/config.js";
import { calculateBundleTotal, checkStock, filterProducts, searchProduct } from "./catalogue.js";

const log = (name, input) => console.log(`[shopping] executing ${name}(${JSON.stringify(input)})`);
const productName = z.string().trim().min(2).describe("Product name or part of it, e.g. 'MacBook Air' or 'dell'");

export const searchProductTool = tool(
  (input) => {
    log("search_product", input);
    return JSON.stringify(searchProduct(input.productName));
  },
  {
    name: "search_product",
    description: "Looks up a product in OUR STORE by name and returns its store price (INR), RAM, category and stock.",
    schema: z.object({ productName }),
  }
);

export const filterProductsTool = tool(
  (input) => {
    log("filter_products", input);
    return JSON.stringify(filterProducts(input));
  },
  {
    name: "filter_products",
    description:
      "Lists OUR STORE products in a category, optionally with a maximum price (inclusive) and minimum RAM. " +
      "Results include out-of-stock items marked available=false.",
    schema: z.object({
      category: z.string().trim().min(1).describe("Store category: 'laptop' or 'accessories'"),
      maxPrice: z.number().finite().nonnegative().optional().describe("Maximum price in INR (inclusive)"),
      minRamGB: z.number().finite().positive().max(1024).optional().describe("Minimum RAM in GB, e.g. 16"),
    }),
  }
);

export const checkStockTool = tool(
  (input) => {
    log("check_stock", input);
    return JSON.stringify(checkStock(input.productName));
  },
  {
    name: "check_stock",
    description: "Checks whether a product is currently in stock in OUR STORE.",
    schema: z.object({ productName }),
  }
);

// Bonus: deterministic bundle price + budget check.
export const calculateBundleTool = tool(
  (input) => {
    log("calculate_bundle_total", input);
    return JSON.stringify(calculateBundleTotal(input.items, input.budget));
  },
  {
    name: "calculate_bundle_total",
    description:
      "Calculates the combined STORE price of several products (exact catalogue names) and optionally checks it against a budget. " +
      "Use it whenever you suggest more than one product together.",
    schema: z.object({
      items: z
        .array(z.object({
          productName: z.string().trim().min(1).describe("Exact catalogue product name"),
          quantity: z.number().int().min(1).max(100).default(1),
        }))
        .min(1),
      budget: z.number().finite().nonnegative().optional().describe("Budget in INR"),
    }),
  }
);

// External market research. It cannot know our store's stock or prices.
export const webSearchTool = new TavilySearch({
  tavilyApiKey: config.tavilyApiKey,
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
});

export const shoppingTools = [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool, webSearchTool];
