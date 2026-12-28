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

    // Temporary sample knowledge ingestion
    if (request.method === "GET" && url.pathname === "/api/knowledge/seed") {
      try {
        const documents = [
          {
            id: "doc-001",
            title: "Employee Leave Policy",
            category: "human-resource",
            text: "Employees must submit annual leave requests through the company's leave management system. Leave requests should be approved by their reporting manager before the employee takes leave."
          },
          {
            id: "doc-002",
            title: "Password Security Policy",
            category: "information-security",
            text: "Employees must protect their account passwords and must never share passwords with colleagues. Suspicious login activity should be reported to the IT security team."
          },
          {
            id: "doc-003",
            title: "Expense Reimbursement Policy",
            category: "finance",
            text: "Employees submitting business expense claims must provide supporting receipts. Expense claims must be reviewed and approved by the appropriate manager before reimbursement."
          }
        ];

        // Generate embeddings
        const embeddingResponse = await env.AI.run(
          "@cf/baai/bge-base-en-v1.5",
          {
            text: documents.map(doc => doc.text)
          }
        );

        if (!embeddingResponse.data || embeddingResponse.data.length !== documents.length) {
          throw new Error("Embedding generation failed");
        }

        // Prepare vectors for Vectorize
        const vectors = documents.map((doc, index) => ({
            id: doc.id,
            values: embeddingResponse.data[index],
            metadata: {
              title: doc.title,
              category: doc.category,
              text: doc.text
            }
          })
        );

        // Insert vectors
        const result = await env.VECTORIZE.upsert(vectors);

        return Response.json({
          status: "success",
          documents_processed: documents.length,
          dimensions: embeddingResponse.data[0].length,
          vectorize_result: result
        });
        
      } catch (error) {
        return Response.json(
          {
            status: "failed",
            error: error.message
          },
          { status: 500 }
        );
      }
    }

    // Temporary semantic search test
    if (request.method === "GET" && url.pathname === "/api/knowledge/search-test") {
      try{
        // Test question
        const userQuery = "Can I take vacation without getting approval?";

        // convert question into embedding
        const queryResponse = await env.AI.run("@cf/baai/bge-base-en-v1.5", {text: [userQuery]});
        if (!queryResponse.data || !queryResponse.data[0]){
          throw new Error("Failed to generate query embedding");
        }

        // search vectorize
        const searchResults = await env.VECTORIZE.query(
          queryResponse.data[0],
          {
            topK: 3,
            returnMetadata: "all"
          }
        );
        
        return Response.json({
          status: "success",
          question: userQuery,
          results_found: searchResults.count,
          matches: searchResults.matches
        });
      
      } catch (error) {
        return Response.json(
          {
            status: "failed",
            error: error.message
          },
          {status: 500}
        )
      }
    }

    return Response.json({
      error: "Endpoint not found"
    }, {
      status: 404
    });
  }
};
