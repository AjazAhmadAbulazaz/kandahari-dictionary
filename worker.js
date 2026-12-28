export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const accept = request.headers.get("Accept") || "";

    if (url.pathname === "/" &&
        accept.includes("text/markdown")) {
      const source = new URL(
        "/kandahari_dictionary.txt", url
      );
      const response = await env.ASSETS.fetch(
        new Request(source)
      );
      if (!response.ok) return response;

      const words = await response.text();
      const markdown =
        "# Kandahari Pashto Dictionary\n\n" +
        "Creator: Ajaz Ahmad Abulazaz Ishaqzai\n\n" +
        "License: CC BY 4.0\n\n" +
        words;

      return new Response(markdown, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Vary": "Accept"
        }
      });
    }

    const response = await env.ASSETS.fetch(request);
    const result = new Response(response.body, response);
    result.headers.append("Vary", "Accept");
    return result;
  }
};
