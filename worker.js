export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "https://shabeena1999.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const jsonResponse = (data, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      });
    };

    if (url.pathname === "/api/chat") {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders
        });
      }

      if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed" }, 405);
      }

      try {
        if (!env.GEMINI_API_KEY) {
          return jsonResponse({ error: "Gemini API key missing" }, 500);
        }

        const { message } = await request.json();

        if (!message || !message.trim()) {
          return jsonResponse({ error: "Message is required" }, 400);
        }

        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash lite:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: message }] }]
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          return jsonResponse({
            error: data.error?.message || "Gemini API error"
          }, response.status);
        }

        const reply = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("");

        return jsonResponse({
          reply: reply || "No response received"
        });

      } catch (error) {
        return jsonResponse({
          error: error.message || "Request failed"
        }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("HubAI API is ready");
  }
};
