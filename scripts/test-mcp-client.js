const { EventSource } = require('eventsource');
const fetch = require('node-fetch'); // You might need to install this: npm install node-fetch

// Configuration
const BASE_URL = 'http://localhost:3000/api/v1/mcp'; // Using localhost for local testing
// For remote: const BASE_URL = 'http://72.60.125.207/api/v1/mcp';

async function connectAndTest() {
  console.log('Connecting to MCP Server via SSE...');
  
  const eventSource = new EventSource(`${BASE_URL}/connect`);
  let sessionId = null;

  eventSource.onopen = () => {
    console.log('SSE Connection opened.');
  };

  eventSource.onmessage = async (event) => {
    console.log('Received message:', event.data);
    
    const data = JSON.parse(event.data);
    
    // The SSE transport sends an 'endpoint' event with the session URI/ID usually
    // But standard MCP SSE sends JSON-RPC messages.
    // The @modelcontextprotocol/sdk SSEServerTransport implementation sends the endpoint URL in the first event.
    // Let's look at the raw data to see how we get the session ID.
    // Usually the client gets the session ID from the URL provided in the event 'endpoint'
    
  };
  
  eventSource.addEventListener('endpoint', async (event) => {
      // The SDK sends an 'endpoint' event with the URI to post messages to
      const uri = event.data;
      console.log('Received endpoint URI:', uri);
      
      // Extract session ID if needed, or just use the URI
      // The URI usually looks like /api/v1/mcp/messages?sessionId=...
      
      // Now let's try to list tools
      console.log('Sending tools/list request...');
      
      const rpcRequest = {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {}
      };

      try {
          // Construct full URL. The uri from event might be relative or absolute.
          // In our implementation it is relative: /api/v1/mcp/messages?sessionId=...
          const postUrl = uri.startsWith('http') ? uri : `http://localhost:3000${uri}`;
          
          const response = await fetch(postUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rpcRequest)
          });
          
          if (response.ok) {
              // The response to the POST might be "Accepted" and the result comes via SSE,
              // or it might be the direct result depending on transport.
              // MCP over SSE usually sends responses back over SSE.
              console.log('Request sent successfully.');
          } else {
              console.error('Failed to send request:', response.status, await response.text());
          }
      } catch (err) {
          console.error('Error sending POST:', err);
      }
  });

  eventSource.onerror = (err) => {
    console.error('SSE Error:', err);
  };
}

// Simple test to keep script running
connectAndTest();
