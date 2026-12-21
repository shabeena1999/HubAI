export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "https://shabeena1999.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const jsonResponse = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      });

    const url = new URL(request.url);

    if (url.pathname !== "/api/chat") {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("HubAI API is ready");
    }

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
        throw new Error("Gemini API key is missing");
      }

      const {
        message,
        imageBase64,
        mimeType,
        history = []
      } = await request.json();

      if ((!message || !message.trim()) && !imageBase64) {
        throw new Error("Message or image is required");
      }

      const previousMessages = Array.isArray(history)
        ? history.slice(-10)
        : [];

      const contents = previousMessages
        .filter(item =>
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string"
        )
        .map(item => ({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content.slice(0, 6000) }]
        }));

      const currentParts = [];

      if (message) {
        currentParts.push({ text: message });
      }

      if (imageBase64) {
        currentParts.push({
          inline_data: {
            mime_type: mimeType || "image/jpeg",
            data: imageBase64
          }
        });
      }

      contents.push({
        role: "user",
        parts: currentParts
      });

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({ contents })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return jsonResponse({
          error: data.error?.message || "Gemini API error"
        }, response.status);
      }

      const reply =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "No response from Gemini.";

      return jsonResponse({ reply });

    } catch (error) {
      return jsonResponse({
        error: error.message || "Something went wrong"
      }, 500);
    }
  }
};
