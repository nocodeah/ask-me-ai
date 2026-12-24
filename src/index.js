export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/health") {
      return Response.json({
        status: "healthy",
        application: "Ask Me AI",
        version: "1.0.0",
        environment: "development"
      });
    }

    return Response.json({
      error: "Endpoint not found"
    }, {
      status: 404
    });
  }
};
