# 06 — AI Shopping Advisor and Market Comparison Agent

One LangChain agent with four custom catalogue tools plus Tavily Search. Store facts come from deterministic JavaScript; web search is used only for market research.

## Run

```bash
npm run a6   # from assignment-1/, listens on port 3006; needs GEMINI_API_KEY and TAVILY_API_KEY
```

## Endpoint

`POST /shopping/chat` with `{ "prompt": "Recommend an available 16GB laptop within INR 60,000." }`

| Status | Body |
| --- | --- |
| 200 | `{ "response": "<answer>" }` |
| 400 | `prompt` missing or blank |
| 502 | `{ "error": "The shopping advisor is unavailable right now. Try again later." }` |

## Tools

| Tool | Type | Input | Behaviour |
| --- | --- | --- | --- |
| `search_product` | Custom | `productName` | Exact name match first, then a unique partial match. Several matches return `candidates` |
| `filter_products` | Custom | `category`, `maxPrice?`, `minRamGB?` | Unknown category returns `{ found: false, categories }`. `maxPrice` is inclusive. Products without RAM are excluded when `minRamGB` is set. Every result carries `inStock` |
| `check_stock` | Custom | `productName` | `{ stock, inStock }` |
| `calculate_bundle` | Custom (bonus) | `items[{ productName, quantity }]`, `budget?` | Total, `complete`, unknown names; `withinBudget` and `exceedsBy` only when every item was found |
| `tavily_search` | External | query | Online prices and specs, only when the customer asks |

RAM is stored as text (`"16GB"`). `parseRamGb` turns it into a number before comparing. Zod rejects string prices, negative prices and quantities of zero.

## Expected tool use

| Prompt | Tools |
| --- | --- |
| Price of MacBook Air? | `search_product` |
| Laptops under or equal to INR 60,000? | `filter_products` |
| Is Dell Inspiron available? | `check_stock` |
| Available 16GB laptop within INR 60,000 | `filter_products` |
| Compare ASUS Vivobook with online prices | `search_product` + `tavily_search` |
| Laptop and accessories within INR 60,000 | `filter_products` + `calculate_bundle` |
| What is an operating system? | none |

Each call is printed to the terminal, for example `[tool] filter_products {"category":"laptop","maxPrice":60000,"minRamGB":16}`.

## Manual tests

`requests.http` covers the seven acceptance prompts, the brief's example and an empty prompt. For internal-only prompts, check that no `tavily_search` line appears in the terminal.
