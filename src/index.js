export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/health") {
      return Response.json({
        status: "healthy",
        application: "Ask Me AI",
        version: "1.0.1",
        environment: "development"
      });
    }

    // AI model test
    if (request.method === "GET" && url.pathname === "/api/ai/test") {
      try {
        const response = await env.AI.run(
          "@cf/zai-org/glm-4.7-flash",
          {
            messages: [
              {role: "system", content: "You are a helpful AI assistant."},
              {role: "user", content: "Explain what a RAG system is in two sentences."}
            ],
            max_completion_tokens: 100
          }
        );
        return Response.json({
          status: "success",
          model: "@cf/zai-org/glm-4.7-flash",
          result: response
        });
        
      } catch (error) {
        return Response.json(
          {
            status: "failed",
            error: "AI inference failed",
            details: error.message
          },
          { status: 503 }
        );
      }
    }

    // Vectorize binding test
    if (request.method === "GET" && url.pathname === "/api/vectorize/test") {
      try {
        const details = await env.VECTORIZE.describe();
        return Response.json({
          status: "success",
          index: "knowledge-base-index",
          binding: "VECTORIZE",
          details: details
        });
      } catch (error) {
        return Response.json(
          {
            status: "failed",
            error: "Vectorize connection failed",
            details: error.message
          },
          {status: 503}
        );
      }
    }

    return Response.json({
      error: "Endpoint not found"
    }, {
      status: 404
    });
  }
};
