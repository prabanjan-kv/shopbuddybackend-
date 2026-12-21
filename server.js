// ============================================
// SHOPBUDDY - NODE.JS BACKEND
// Google Gemini AI + E-commerce Support
// ============================================

const http = require("http");
const fs = require("fs");
const path = require("path");

// --------------------------------------------
// 1. LOAD ENVIRONMENT VARIABLES
// --------------------------------------------

try {
  const envFile = fs.readFileSync(
    path.join(__dirname, ".env"),
    "utf8"
  );

  envFile.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);

    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  });
} catch (error) {
  // Render environment variables can be used directly.
}

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.MODEL || "gemini-3.5-flash-lite";
const PORT = Number(process.env.PORT) || 10000;

// --------------------------------------------
// 2. CORS CONFIGURATION
// --------------------------------------------

const ALLOWED_ORIGINS = [
  "https://shopbuddy-ko61sunxa-coder-15ab.vercel.app",
  "https://shopbuddy-rust.vercel.app"
];

function setCors(req, res) {
  const origin = req.headers.origin;

  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );
  }

  res.setHeader("Vary", "Origin");
}

// --------------------------------------------
// 3. PRODUCT CATALOGUE
// --------------------------------------------

const CATEGORIES = [
  {
    cat: "refrigerator",
    name: "Refrigerator",
    brands: ["Samsung", "LG", "Whirlpool", "Godrej", "Haier"],
    min: 12000,
    max: 85000,
    warranty: 120
  },
  {
    cat: "washing_machine",
    name: "Washing Machine",
    brands: ["LG", "Samsung", "IFB", "Bosch", "Whirlpool"],
    min: 10000,
    max: 65000,
    warranty: 24
  },
  {
    cat: "air_conditioner",
    name: "Air Conditioner",
    brands: ["Daikin", "Voltas", "LG", "Blue Star", "Samsung"],
    min: 25000,
    max: 95000,
    warranty: 12
  },
  {
    cat: "television",
    name: "Smart LED TV",
    brands: ["Sony", "Samsung", "LG", "TCL", "Panasonic"],
    min: 9000,
    max: 150000,
    warranty: 24
  },
  {
    cat: "microwave",
    name: "Microwave Oven",
    brands: ["IFB", "LG", "Samsung", "Panasonic", "Bajaj"],
    min: 4500,
    max: 30000,
    warranty: 12
  },
  {
    cat: "mixer_grinder",
    name: "Mixer Grinder",
    brands: ["Preethi", "Prestige", "Philips", "Bajaj", "Havells"],
    min: 1500,
    max: 12000,
    warranty: 24
  },
  {
    cat: "water_purifier",
    name: "Water Purifier",
    brands: ["Kent", "Aquaguard", "Pureit", "Livpure", "AO Smith"],
    min: 6000,
    max: 35000,
    warranty: 12
  },
  {
    cat: "fan",
    name: "Ceiling Fan",
    brands: ["Crompton", "Havells", "Orient", "Usha", "Atomberg"],
    min: 1200,
    max: 12000,
    warranty: 24
  },
  {
    cat: "vacuum_cleaner",
    name: "Vacuum Cleaner",
    brands: ["Philips", "Eureka Forbes", "Dyson", "Karcher", "Bosch"],
    min: 3000,
    max: 60000,
    warranty: 24
  },
  {
    cat: "dishwasher",
    name: "Dishwasher",
    brands: ["Bosch", "IFB", "LG", "Voltas Beko", "Faber"],
    min: 18000,
    max: 75000,
    warranty: 24
  }
];

const PRODUCTS = Array.from({ length: 200 }, (_, i) => {
  const category = CATEGORIES[i % 10];
  const brand = category.brands[Math.floor(i / 10) % 5];

  const price = Math.round(
    (category.min +
      ((i * 7919) % (category.max - category.min))) / 100
  ) * 100;

  const stock = (i * 17) % 31;

  return {
    id: `P${String(i + 1).padStart(4, "0")}`,
    name: `${brand} ${category.name} Model ${String(i + 1).padStart(4, "0")}`,
    cat: category.cat,
    brand,
    price,
    rating: Number((3.8 + ((i * 7) % 13) / 10).toFixed(1)),
    stock,
    warranty: category.warranty,
    status: stock === 0
      ? "OUT_OF_STOCK"
      : stock <= 5
        ? "LOW_STOCK"
        : "AVAILABLE"
  };
});

// --------------------------------------------
// 4. ORDER MANAGEMENT
// --------------------------------------------

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
  "REFUNDED"
];

const ORDERS = {};

for (let i = 1; i <= 100; i++) {
  const product = PRODUCTS[i - 1];
  const status = ORDER_STATUSES[(i - 1) % 9];

  const orderId = `OD${String(1000 + i).padStart(4, "0")}`;

  ORDERS[orderId] = {
    phone: String(4800 + i),
    item: product.name,
    amount: product.price,
    status,
    deliveredAgo: status === "DELIVERED" ? i % 12 : null,
    paymentStatus: status === "CANCELLED"
      ? "FAILED"
      : status === "REFUNDED"
        ? "REFUNDED"
        : status === "PENDING"
          ? "PENDING"
          : "PAID",
    eta: status === "DELIVERED"
      ? "Delivered"
      : status === "CANCELLED"
        ? "Cancelled"
        : status === "REFUNDED"
          ? "Refunded"
          : status === "OUT_FOR_DELIVERY"
            ? "Today"
            : status === "SHIPPED"
              ? "In 2 days"
              : status === "RETURNED"
                ? "Return initiated"
                : "In 5 days"
  };
}

console.log("ShopBuddy products:", PRODUCTS.length);
console.log("ShopBuddy orders:", Object.keys(ORDERS).length);

// --------------------------------------------
// 5. AI SYSTEM INSTRUCTIONS
// --------------------------------------------

const SYSTEM = `
You are ShopBuddy, a friendly AI customer support
and shopping assistant for an Indian online store.

RULES:
1. Reply in 2 to 5 short, clear sentences.
2. Support English, Hindi, Tamil and Hinglish.
3. Use Indian Rupees (₹).
4. Returns are allowed within 7 days of delivery.
5. Cancellation is allowed only before shipping.
6. Refunds take 5 to 7 days after pickup.
7. Support is available 24x7.
8. Never invent product, price, stock or order information.
9. Always use tools for product and order information.
10. Ask for order ID and last 4 phone digits when needed.
11. Before a return or cancellation, explain the action
    and ask the customer to confirm.
12. Do not execute the action before confirmation.
13. Escalate difficult cases using handoff_to_human.
14. Only discuss shopping and orders.
`;

// --------------------------------------------
// 6. GEMINI FUNCTION TOOLS
// --------------------------------------------

const TOOLS = [
  {
    function_declarations: [
      {
        name: "search_products",
        description: "Search products by keyword and optional maximum price.",
        parameters: {
          type: "OBJECT",
          properties: {
            query: { type: "STRING" },
            max_price: { type: "NUMBER" }
          },
          required: ["query"]
        }
      },
      {
        name: "get_order_status",
        description: "Check order status using order ID and phone digits.",
        parameters: {
          type: "OBJECT",
          properties: {
            order_id: { type: "STRING" },
            phone_last4: { type: "STRING" }
          },
          required: ["order_id", "phone_last4"]
        }
      },
      {
        name: "request_return",
        description: "Request a return for an eligible delivered order after confirmation.",
        parameters: {
          type: "OBJECT",
          properties: {
            order_id: { type: "STRING" },
            phone_last4: { type: "STRING" },
            reason: { type: "STRING" }
          },
          required: ["order_id", "phone_last4", "reason"]
        }
      },
      {
        name: "cancel_order",
        description: "Cancel an eligible order after customer confirmation.",
        parameters: {
          type: "OBJECT",
          properties: {
            order_id: { type: "STRING" },
            phone_last4: { type: "STRING" }
          },
          required: ["order_id", "phone_last4"]
        }
      },
      {
        name: "handoff_to_human",
        description: "Escalate a customer issue to a human support agent.",
        parameters: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" }
          },
          required: ["summary"]
        }
      }
    ]
  }
];

// --------------------------------------------
// 7. ORDER VALIDATION
// --------------------------------------------

function findOrder(id, phone) {
  const order = ORDERS[String(id || "").toUpperCase()];

  if (order && order.phone === String(phone || "").trim()) {
    return order;
  }

  return null;
}

const NOT_FOUND = {
  error: "Order not found or phone digits do not match."
};

// --------------------------------------------
// 8. TOOL EXECUTION
// --------------------------------------------

function runTool(name, input) {
  try {
    if (name === "search_products") {
      const words = String(input.query || "")
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);

      return {
        results: PRODUCTS.filter((product) => {
          const searchable = (
            product.name + " " + product.cat + " " + product.brand
          ).toLowerCase();

          return words.some(word => searchable.includes(word)) &&
            (input.max_price == null ||
              product.price <= Number(input.max_price));
        }).slice(0, 5)
      };
    }

    if (name === "get_order_status") {
      const order = findOrder(
        input.order_id,
        input.phone_last4
      );

      if (!order) return NOT_FOUND;

      return {
        item: order.item,
        amount_inr: order.amount,
        status: order.status,
        payment_status: order.paymentStatus,
        delivered_days_ago: order.deliveredAgo,
        estimated_delivery: order.eta
      };
    }

    if (name === "request_return") {
      const order = findOrder(
        input.order_id,
        input.phone_last4
      );

      if (!order) return NOT_FOUND;

      if (order.status !== "DELIVERED") {
        return {
          ok: false,
          reason: "Order is not delivered."
        };
      }

      if (order.deliveredAgo > 7) {
        return {
          ok: false,
          reason: "The 7-day return window has passed."
        };
      }

      order.status = "RETURN_REQUESTED";

      return {
        ok: true,
        message: "Return created. Pickup in 2 to 3 days. Refund within 5 to 7 days after pickup."
      };
    }

    if (name === "cancel_order") {
      const order = findOrder(
        input.order_id,
        input.phone_last4
      );

      if (!order) return NOT_FOUND;

      if (order.status !== "PENDING" &&
          order.status !== "CONFIRMED" &&
          order.status !== "PROCESSING") {
        return {
          ok: false,
          reason: `Order is ${order.status} and cannot be cancelled.`
        };
      }

      order.status = "CANCELLED";
      order.paymentStatus = "REFUND_PENDING";

      return {
        ok: true,
        message: "Order cancelled. Refund processing will take 3 to 5 days."
      };
    }

    if (name === "handoff_to_human") {
      return {
        ok: true,
        ticket: "TKT" + Math.floor(10000 + Math.random() * 89999),
        message: "A support agent will contact you within 24 hours."
      };
    }

    return { error: "Unknown tool." };

  } catch (error) {
    console.error("Tool error:", error.message);
    return { error: "Tool execution failed." };
  }
}

// --------------------------------------------
// 9. GOOGLE GEMINI CHAT FUNCTION
// --------------------------------------------

async function chat(history) {
  const contents = history.map(message => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }]
  }));

  for (let round = 0; round < 5; round++) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": KEY
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: SYSTEM }]
          },
          contents,
          tools: TOOLS,
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.4
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || `Gemini API error ${response.status}`
      );
    }

    const candidate = data.candidates?.[0];

    if (!candidate?.content?.parts) {
      throw new Error("Gemini returned an empty response.");
    }

    const parts = candidate.content.parts;

    const calls = parts.filter(part => part.functionCall);

    if (calls.length > 0) {
      contents.push(candidate.content);

      const functionResponses = calls.map(part => {
        const call = part.functionCall;

        return {
          functionResponse: {
            name: call.name,
            response: runTool(call.name, call.args || {})
          }
        };
      });

      contents.push({
        role: "user",
        parts: functionResponses
      });

      continue;
    }

    return parts
      .filter(part => part.text)
      .map(part => part.text)
      .join("\n")
      .trim();
  }

  return "Sorry, I couldn't complete your request. Please try again.";
}

// --------------------------------------------
// 10. RATE LIMITING
// --------------------------------------------

const hits = new Map();

function limited(ip) {
  const now = Date.now();

  const requests = (hits.get(ip) || [])
    .filter(time => now - time < 60000);

  requests.push(now);
  hits.set(ip, requests);

  return requests.length > 20;
}

// --------------------------------------------
// 11. RESPONSE HELPER
// --------------------------------------------

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });

  res.end(JSON.stringify(data));
}

// --------------------------------------------
// 12. HTTP SERVER
// --------------------------------------------

const server = http.createServer((req, res) => {

  // CORS
  setCors(req, res);

  // Browser preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  // Health check
  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, {
      ok: true,
      provider: "Google Gemini",
      keyConfigured: !!KEY,
      products: PRODUCTS.length,
      orders: Object.keys(ORDERS).length
    });
  }

  // Product catalogue
  if (req.method === "GET" && req.url === "/api/products") {
    return send(res, 200, {
      products: PRODUCTS
    });
  }

  // Chat API
  if (req.method === "POST" && req.url === "/api/chat") {

    if (limited(req.socket.remoteAddress)) {
      return send(res, 429, {
        error: "Too many requests. Please wait a minute."
      });
    }

    if (!KEY) {
      return send(res, 500, {
        error: "Gemini API key is missing."
      });
    }

    let body = "";
    let tooLarge = false;

    req.on("data", chunk => {
      body += chunk.toString();

      if (body.length > 100000) {
        tooLarge = true;
      }
    });

    req.on("end", async () => {
      if (tooLarge) {
        return send(res, 413, {
          error: "Request is too large."
        });
      }

      try {
        const parsed = JSON.parse(body);
        const messages = parsed.messages;

        const valid =
          Array.isArray(messages) &&
          messages.length > 0 &&
          messages.length <= 30 &&
          messages[messages.length - 1].role === "user" &&
          messages.every(message =>
            (message.role === "user" ||
              message.role === "assistant") &&
            typeof message.content === "string" &&
            message.content.length <= 2000
          );

        if (!valid) {
          return send(res, 400, {
            error: "Invalid request. Expected a messages array."
          });
        }

        const reply = await chat(messages);

        return send(res, 200, {
          reply
        });

      } catch (error) {
        console.error("Chat error:", error.message);

        return send(res, 500, {
          error: error.message || "Server error."
        });
      }
    });

    return;
  }

  // Unknown route
  return send(res, 404, {
    error: "API endpoint not found."
  });

});

// --------------------------------------------
// 13. START SERVER
// --------------------------------------------

server.listen(PORT, "0.0.0.0", () => {
  console.log(`ShopBuddy running on port ${PORT}`);
  console.log("AI provider: Google Gemini");
  console.log("API key configured:", !!KEY);
  console.log("Products:", PRODUCTS.length);
  console.log("Orders:", Object.keys(ORDERS).length);
});
