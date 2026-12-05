import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { calculateBundle, checkStock, filterProducts, searchProduct } from "./catalogue-queries.js";

const productName = z.string().trim().min(1).describe("Product name as the customer wrote it, for example MacBook Air");
const price = z.number().nonnegative().finite();

export const catalogueTools = [
  tool(({ productName: name }) => JSON.stringify(searchProduct(name)), {
    name: "search_product",
    description: "Look up one product in our store catalogue by name. Returns its store price in INR, RAM, category and stock.",
    schema: z.object({ productName }),
  }),
  tool((filters) => JSON.stringify(filterProducts(filters)), {
    name: "filter_products",
    description:
      "List store products in a category (laptop or accessories) at or under a maximum price and with at least a minimum RAM. Includes stock for each product.",
    schema: z.object({
      category: z.string().trim().min(1).describe("laptop or accessories"),
      maxPrice: price.optional().describe("Maximum store price in INR, inclusive"),
      minRamGB: z.number().int().positive().optional().describe("Minimum RAM in GB, for example 16"),
    }),
  }),
  tool(({ productName: name }) => JSON.stringify(checkStock(name)), {
    name: "check_stock",
    description: "Check whether one store product is in stock and how many units are available.",
    schema: z.object({ productName }),
  }),
  tool(({ items, budget }) => JSON.stringify(calculateBundle(items, budget)), {
    name: "calculate_bundle",
    description: "Add up the store price of several products with quantities and check the total against an optional budget in INR.",
    schema: z.object({
      items: z.array(z.object({ productName, quantity: z.number().int().positive() })).min(1),
      budget: price.optional().describe("Customer budget in INR"),
    }),
  }),
];
