import { handleMCP } from "./mcp.js";

const BASE = "https://dictionary.abulazaz.com";

const catalog = {
  linkset: [{
    anchor: BASE + "/api/dictionary",
    "service-desc": [{
      href: BASE + "/openapi.json",
      type: "application/json"
    }],
    "service-doc": [{
      href: BASE + "/api/docs",
      type: "text/html"
    }]
  }]
};

const spec = {
  openapi: "3.1.0",
  info: {
    title: "Kandahari Pashto Dictionary API",
    version: "1.0.0",
    description: "Created by Ajaz Ahmad Abulazaz Ishaqzai",
    license: {
      name: "CC BY 4.0",
      url: "https://creativecommons.org/licenses/by/4.0/"
    }
  },
  servers: [{ url: BASE }],
  paths: {
    "/api/dictionary": {
      get: {
        summary: "Read Kandahari Pashto dictionary",
        responses: {
          "200": {
            description: "Dictionary records",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "integer" },
                      text: { type: "string" },
                      category: { type: "string" }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp" ||
    url.pathname === "/.well-known/mcp/server-card.json") {
  return handleMCP(request, env);
}

    const accept = request.headers.get("Accept") || "";

    if (url.pathname === "/.well-known/api-catalog") {
      return new Response(JSON.stringify(catalog), {
        headers: {
          "Content-Type": "application/linkset+json"
        }
      });
    }

    if (url.pathname === "/openapi.json") {
      return Response.json(spec);
    }

    if (url.pathname === "/api/docs") {
      return new Response(
        "<html><meta charset='utf-8'>" +
        "<h1>Kandahari Pashto Dictionary API</h1>" +
        "<p>Creator: Ajaz Ahmad Abulazaz Ishaqzai</p>" +
        "<p>License: CC BY 4.0</p>" +
        "<p>DOI: 10.5281/zenodo.25703650</p>" +
        "<p>Public read-only API. No login required.</p>" +
        "<a href='/api/dictionary'>Dictionary JSON</a><br>" +
        "<a href='/openapi.json'>OpenAPI specification</a>" +
        "</html>",
        { headers: {
          "Content-Type": "text/html; charset=utf-8"
        }}
      );
    }

    if (url.pathname === "/api/dictionary") {
      const response = await env.ASSETS.fetch(
        new Request(new URL("/kandahari_dictionary.json", url))
      );
      if (!response.ok) return response;
      return new Response(response.body, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Access-Control-Allow-Origin": "*"
        }
      });
    }

    if (url.pathname === "/" &&
        accept.includes("text/markdown")) {
      const response = await env.ASSETS.fetch(
        new Request(new URL("/kandahari_dictionary.txt", url))
      );
      if (!response.ok) return response;

      const words = await response.text();
      return new Response(
        "# Kandahari Pashto Dictionary\n\n" +
        "Creator: Ajaz Ahmad Abulazaz Ishaqzai\n\n" +
        "License: CC BY 4.0\n\n" +
        words,
        { headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Vary": "Accept"
        }}
      );
    }

    const response = await env.ASSETS.fetch(request);
    const result = new Response(response.body, response);
    result.headers.append("Vary", "Accept");
    if (url.pathname === "/") {
      result.headers.append("Link",
        '<' + BASE + '/.well-known/api-catalog>; rel="api-catalog", ' +
        '<' + BASE + '/openapi.json>; rel="service-desc", ' +
        '<' + BASE + '/api/docs>; rel="service-doc"'
      );
    }
    return result;
  }
};
