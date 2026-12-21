// ShopBuddy backend powered by Google Gemini
const http = require("http");
const fs = require("fs");
const path = require("path");

// Load environment variables
try {
  fs.readFileSync(path.join(__dirname, ".env"), "utf8")
    .split(/\r?\n/)
    .forEach((line) => {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    });
} catch (e) {}

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.MODEL || "gemini-3.5-flash-lite";
const PORT = process.env.PORT || 3000;

// Demo product catalogue
/*const PRODUCTS = [
  { id: "P1", name: "Redmi Buds 5 Earbuds", cat: "audio", price: 1799, rating: 4.2, stock: 40 },
  { id: "P2", name: "boAt Rockerz 450 Headphones", cat: "audio", price: 1299, rating: 4.1, stock: 25 },
  { id: "P3", name: "Samsung Galaxy M35 5G (8GB/128GB)", cat: "phone", price: 16999, rating: 4.3, stock: 12 },
  { id: "P4", name: "Realme Narzo 70 (6GB/128GB)", cat: "phone", price: 11999, rating: 4.2, stock: 0 },
  { id: "P5", name: "Puma Men's Running Shoes", cat: "shoes", price: 2499, rating: 4.0, stock: 30 },
  { id: "P6", name: "Prestige Induction Cooktop 1900W", cat: "kitchen", price: 2799, rating: 4.4, stock: 18 },
  { id: "P7", name: "Philips Mixer Grinder 750W", cat: "kitchen", price: 3499, rating: 4.5, stock: 9 },
  { id: "P8", name: "Noise ColorFit Smartwatch", cat: "wearable", price: 1999, rating: 4.0, stock: 33 }
  
];

const ORDERS = {
  OD1001: { phone: "4821", item: "Redmi Buds 5 Earbuds", amount: 1799, status: "DELIVERED", deliveredAgo: 2 },
  OD1002: { phone: "4821", item: "Samsung Galaxy M35 5G (8GB/128GB)", amount: 16999, status: "SHIPPED", eta: "in 2 days" },
  OD1003: { phone: "7730", item: "Philips Mixer Grinder 750W", amount: 3499, status: "CONFIRMED", eta: "in 5 days" },
  OD1004: { phone: "7730", item: "Puma Men's Running Shoes", amount: 2499, status: "DELIVERED", deliveredAgo: 12 }
};*/
const CATEGORIES = [
 {cat:"refrigerator",name:"Refrigerator",brands:["Samsung","LG","Whirlpool","Godrej","Haier"],min:12000,max:85000,warranty:120},
 {cat:"washing_machine",name:"Washing Machine",brands:["LG","Samsung","IFB","Bosch","Whirlpool"],min:10000,max:65000,warranty:24},
 {cat:"air_conditioner",name:"Air Conditioner",brands:["Daikin","Voltas","LG","Blue Star","Samsung"],min:25000,max:95000,warranty:12},
 {cat:"television",name:"Smart LED TV",brands:["Sony","Samsung","LG","TCL","Panasonic"],min:9000,max:150000,warranty:24},
 {cat:"microwave",name:"Microwave Oven",brands:["IFB","LG","Samsung","Panasonic","Bajaj"],min:4500,max:30000,warranty:12},
 {cat:"mixer_grinder",name:"Mixer Grinder",brands:["Preethi","Prestige","Philips","Bajaj","Havells"],min:1500,max:12000,warranty:24},
 {cat:"water_purifier",name:"Water Purifier",brands:["Kent","Aquaguard","Pureit","Livpure","AO Smith"],min:6000,max:35000,warranty:12},
 {cat:"fan",name:"Ceiling Fan",brands:["Crompton","Havells","Orient","Usha","Atomberg"],min:1200,max:12000,warranty:24},
 {cat:"vacuum_cleaner",name:"Vacuum Cleaner",brands:["Philips","Eureka Forbes","Dyson","Karcher","Bosch"],min:3000,max:60000,warranty:24},
 {cat:"dishwasher",name:"Dishwasher",brands:["Bosch","IFB","LG","Voltas Beko","Faber"],min:18000,max:75000,warranty:24}
];

const PRODUCTS = Array.from({length:200},(_,i)=>{
 const c=CATEGORIES[i%10];
 const brand=c.brands[Math.floor(i/10)%5];
 const price=Math.round((c.min+((i*7919)%(c.max-c.min)))/100)*100;
 const stock=(i*17)%31;

 return {
  id:`P${String(i+1).padStart(4,"0")}`,
  name:`${brand} ${c.name} Model ${String(i+1).padStart(4,"0")}`,
  cat:c.cat,
  brand,
  price,
  rating:Number((3.8+((i*7)%13)/10).toFixed(1)),
  stock,
  warranty:c.warranty,
  status:stock===0?"OUT_OF_STOCK":stock<=5?"LOW_STOCK":"AVAILABLE"
 };
});

const ORDER_STATUSES=[
 "PENDING","CONFIRMED","PROCESSING",
 "SHIPPED","OUT_FOR_DELIVERY","DELIVERED",
 "CANCELLED","RETURNED","REFUNDED"
];

const ORDERS={};

for(let i=1;i<=100;i++){
 const p=PRODUCTS[i-1];
 const status=ORDER_STATUSES[(i-1)%9];
 const id=`OD${String(1000+i).padStart(4,"0")}`;

 ORDERS[id]={
  phone:String(4800+i),
  item:p.name,
  amount:p.price,
  status,
  paymentStatus:status==="CANCELLED"?"FAILED":
   status==="REFUNDED"?"REFUNDED":
   status==="PENDING"?"PENDING":"PAID",
  eta:status==="DELIVERED"?"Delivered":
   status==="CANCELLED"?"Cancelled":
   status==="REFUNDED"?"Refunded":
   status==="OUT_FOR_DELIVERY"?"Today":
   status==="SHIPPED"?"In 2 days":
   status==="RETURNED"?"Return initiated":"In 5 days"
 };
}

console.log("ShopBuddy products:",PRODUCTS.length);
console.log("ShopBuddy orders:",Object.keys(ORDERS).length);

const SYSTEM =
  "You are ShopBuddy, a friendly customer support and shopping assistant for an Indian online store. " +
  "Reply in short, warm, clear messages of 2 to 5 sentences. Match English, Hindi, Tamil or Hinglish. Use ₹ for prices. " +
  "Returns are allowed only within 7 days of delivery. Cancellation is allowed only before shipping. " +
  "Refunds take 5 to 7 days after pickup. Support is 24x7. " +
  "Never invent product, stock, price, order or policy details. Always use the available tools for these facts. " +
  "For order checks, ask for order ID and last 4 phone digits if missing. " +
  "Before returning or cancelling, summarise the action and ask the customer to confirm. " +
  "Never execute a return or cancellation before confirmation. " +
  "If a tool fails, explain politely. Escalate difficult cases using handoff_to_human. " +
  "Only discuss shopping and orders.";

const TOOLS = [
  {
    function_declarations: [
      {
        name: "search_products",
        description: "Search the catalogue by keyword and optional maximum price in INR.",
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
        description: "Look up an order using order ID and last four phone digits.",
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
        description: "Create a return only after customer confirmation. Allowed only for delivered orders within 7 days.",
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
        description: "Cancel an order only after customer confirmation and only before shipping.",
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
        description: "Escalate a difficult customer issue to a human agent.",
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

function findOrder(id, phone) {
  const order = ORDERS[String(id || "").toUpperCase()];
  return order && order.phone === String(phone || "").trim()
    ? order
    : null;
}

const NOT_FOUND = {
  error: "Order not found or phone digits do not match."
};

function runTool(name, i) {
  try {
    if (name === "search_products") {
      const words = String(i.query || "").toLowerCase().split(/\s+/).filter(Boolean);
      return {
        results: PRODUCTS.filter((p) => {
          const t = (p.name + " " + p.cat).toLowerCase();
          return words.some((w) => t.includes(w)) &&
            (!i.max_price || p.price <= i.max_price);
        }).slice(0, 5)
      };
    }

    if (name === "get_order_status") {
      const o = findOrder(i.order_id, i.phone_last4);
      return o
        ? {
            item: o.item,
            amount_inr: o.amount,
            status: o.status,
            delivered_days_ago: o.deliveredAgo,
            estimated_delivery: o.eta
          }
        : NOT_FOUND;
    }

    if (name === "request_return") {
      const o = findOrder(i.order_id, i.phone_last4);
      if (!o) return NOT_FOUND;
      if (o.status !== "DELIVERED") {
        return { ok: false, reason: "Order is not delivered yet." };
      }
      if (o.deliveredAgo > 7) {
        return { ok: false, reason: "The 7-day return window has passed." };
      }
      o.status = "RETURN_REQUESTED";
      return {
        ok: true,
        message: "Return created. Pickup in 2 to 3 days. Refund within 5 to 7 days after pickup."
      };
    }

    if (name === "cancel_order") {
      const o = findOrder(i.order_id, i.phone_last4);
      if (!o) return NOT_FOUND;
      if (o.status !== "CONFIRMED") {
        return { ok: false, reason: `Order is ${o.status} and can no longer be cancelled.` };
      }
      o.status = "CANCELLED";
      return { ok: true, message: "Order cancelled. Refund in 3 to 5 days." };
    }

    if (name === "handoff_to_human") {
      return {
        ok: true,
        ticket: "TKT" + Math.floor(10000 + Math.random() * 89999),
        message: "An agent will call within 24 hours."
      };
    }

    return { error: "Unknown tool" };
  } catch (e) {
    return { error: "Tool failed" };
  }
}

// Gemini API connection and function calling
async function chat(history) {
  const contents = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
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
    const calls = parts.filter((p) => p.functionCall);

    if (calls.length > 0) {
      contents.push(candidate.content);

      const functionResponses = calls.map((part) => {
        const call = part.functionCall;
        const result = runTool(call.name, call.args || {});

        return {
          functionResponse: {
            name: call.name,
            response: result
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
      .filter((p) => p.text)
      .map((p) => p.text)
      .join("\n")
      .trim();
  }

  return "Sorry, I couldn't finish that. Please try again.";
}

// HTTP server
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 20;
}

function send(res, code, obj) {
  res.writeHead(code, {
    "Content-Type": "application/json"
  });
  res.end(JSON.stringify(obj));
}

http.createServer((req, res) => {
  if (req.method === "GET" &&
      (req.url === "/" || req.url === "/index.html")) {
    return fs.readFile(
      path.join(__dirname, "public", "index.html"),
      (e, d) => {
        if (e) return send(res, 500, { error: "Website file not found." });
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8"
        });
        res.end(d);
      }
    );
  }

  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, {
      ok: true,
      keyConfigured: !!KEY,
      provider: "Google Gemini"
    });
  }

  if (req.method === "POST" && req.url === "/api/chat") {
    if (limited(req.socket.remoteAddress)) {
      return send(res, 429, {
        error: "Too many requests. Wait a minute and try again."
      });
    }

    if (!KEY) {
      return send(res, 500, {
        error: "Gemini API key missing. Add GEMINI_API_KEY to .env."
      });
    }

    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100000) req.destroy();
    });

    req.on("end", async () => {
      try {
        const { messages } = JSON.parse(body);

        const valid = Array.isArray(messages) &&
          messages.length > 0 &&
          messages.length <= 30 &&
          messages[messages.length - 1].role === "user" &&
          messages.every((m) =>
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.length <= 2000
          );

        if (!valid) {
          return send(res, 400, { error: "Invalid request." });
        }

        const reply = await chat(messages);
        send(res, 200, { reply });

      } catch (e) {
        console.error("Chat error:", e.message);
        send(res, 500, { error: e.message || "Server error" });
      }
    });

    return;
  }

  send(res, 404, { error: "Not found" });

}).listen(PORT, () => {
  console.log(`ShopBuddy running at http://localhost:${PORT}`);
  console.log(`AI provider: Google Gemini`);
  console.log(`API key configured: ${!!KEY}`);
});