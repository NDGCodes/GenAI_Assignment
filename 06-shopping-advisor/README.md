# 06 — AI Shopping Advisor and Market Comparison Agent

One agent that uses internal catalogue tools and Tavily web search.

```bash
npm run start:06            # needs GEMINI_API_KEY and TAVILY_API_KEY
```

## `POST /shopping/chat`

```json
{ "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?" }
```

## Tools

| Tool | Type | Purpose |
| --- | --- | --- |
| `search_product` | Custom | Finds a store product by name (case-insensitive) |
| `filter_products` | Custom | Filters by category, `maxPrice` (inclusive) and `minRamGB`. Out-of-stock items are included with `available: false` so they can be mentioned. |
| `check_stock` | Custom | Says whether a product is in stock |
| `calculate_bundle_total` | Custom (bonus) | Adds up several products and checks the total against a budget |
| `tavily_search` | External | Online prices and specs, used only when the user asks for a comparison |

The business logic is in [catalogue.js](catalogue.js). RAM such as `"16GB"` is converted to a number, and accessories have no RAM, so they are left out whenever a RAM minimum is given.

## What the agent is told (system prompt in [server.js](server.js))

- Store facts come only from the store tools. Online facts come only from Tavily and need source links.
- Facts are labelled "Store:" or "Online:". Online prices are not confirmed and say nothing about our stock.
- Out-of-stock products are never recommended as available to buy now. Dell Inspiron is shown as unavailable.
- Comparisons may not be like-for-like, because the catalogue has no exact model numbers.
- General questions such as "What is an operating system?" are answered directly, with no tools.
