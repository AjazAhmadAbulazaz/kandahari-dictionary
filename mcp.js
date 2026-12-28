const BASE = "https://dictionary.abulazaz.com";

const serverInfo = {
  name: "kandahari-dictionary",
  version: "1.0.0"
};

const capabilities = { tools: {} };

const tools = [
  {
    name: "search_dictionary",
    description: "Search verified Kandahari Pashto words and phrases.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 1 }
      },
      required: ["query"]
    },
    annotations: { readOnlyHint: true }
  },
  {
    name: "get_dictionary_entry",
    description: "Get a dictionary record by its ID.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "integer", minimum: 1 }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true }
  },
  {
    name: "get_dictionary_info",
    description: "Get dictionary metadata and source.",
    inputSchema: {
      type: "object",
      properties: {}
    },
    annotations: { readOnlyHint: true }
  }
];

export async function handleMCP(request, env) {
  const url = new URL(request.url);

  if (url.pathname === "/.well-known/mcp/server-card.json") {
    return Response.json({
      serverInfo,
      description: "Kandahari Pashto Dictionary",
      endpoint: BASE + "/mcp",
      transport: {
        type: "streamable-http",
        endpoint: BASE + "/mcp"
      },
      capabilities
    });
  }

  if (request.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "POST" }
    });
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== BASE) {
    return new Response("Forbidden", { status: 403 });
  }

  let msg;
  try {
    msg = await request.json();
  } catch {
    return Response.json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" }
    }, { status: 400 });
  }

  const reply = result => Response.json({
    jsonrpc: "2.0", id: msg.id, result
  });

  const fail = (code, message) => Response.json({
    jsonrpc: "2.0",
    id: msg?.id ?? null,
    error: { code, message }
  });

  if (!msg || msg.jsonrpc !== "2.0" ||
      typeof msg.method !== "string") {
    return fail(-32600, "Invalid request");
  }

  if (msg.id === undefined) {
    return new Response(null, { status: 202 });
  }

  if (msg.method === "initialize") {
    const supported = [
      "2025-03-26",
      "2025-06-18",
      "2025-11-25"
    ];
    const requested = msg.params?.protocolVersion;

    return reply({
      protocolVersion: supported.includes(requested)
        ? requested : "2025-11-25",
      serverInfo,
      capabilities
    });
  }

  if (msg.method === "ping") return reply({});

  if (msg.method === "tools/list") {
    return reply({ tools });
  }

  if (msg.method !== "tools/call") {
    return fail(-32601, "Method not found");
  }

  const name = msg.params?.name;
  const args = msg.params?.arguments || {};

  if (!tools.some(t => t.name === name)) {
    return fail(-32602, "Unknown tool");
  }

  try {
    const response = await env.ASSETS.fetch(
      new Request(BASE + "/kandahari_dictionary.json")
    );

    if (!response.ok) throw new Error("Data unavailable");

    const data = await response.json();
    let result;

    if (name === "search_dictionary") {
      if (typeof args.query !== "string" ||
          !args.query.trim() ||
          args.query.length > 200) {
        return fail(-32602, "Invalid query");
      }

      const query = args.query.trim().normalize("NFC");
      result = data.filter(item =>
        item.text.normalize("NFC").includes(query)
      ).slice(0, 50);
    }

    if (name === "get_dictionary_entry") {
      if (!Number.isInteger(args.id) || args.id < 1) {
        return fail(-32602, "Invalid ID");
      }
      result = data.find(item => item.id === args.id) || null;
    }

    if (name === "get_dictionary_info") {
      result = {
        title: "Kandahari Pashto Dictionary",
        creator: "Ajaz Ahmad Abulazaz Ishaqzai",
        language: "Kandahari Pashto",
        records: data.length,
        license: "CC BY 4.0",
        doi: "10.5281/zenodo.25703650",
        website: BASE
      };
    }

    return reply({
      content: [{
        type: "text",
        text: JSON.stringify({
          source: BASE,
          result
        })
      }]
    });
  } catch {
    return reply({
      isError: true,
      content: [{
        type: "text",
        text: "Dictionary data unavailable."
      }]
    });
  }
}
