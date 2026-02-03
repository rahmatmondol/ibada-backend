/**
 * MCP Remote Bridge
 * 
 * This script bridges a local MCP client (like Claude Desktop) to a remote MCP server via SSE.
 * 
 * Usage:
 * 1. Save this file as `mcp-bridge.js` on your local machine.
 * 2. Install dependencies: `npm install eventsource node-fetch`
 * 3. Configure your MCP client (e.g., Claude Desktop) to run this script.
 */

const { EventSource } = require('eventsource');
const fetch = require('node-fetch');

// Configuration
const REMOTE_URL = process.env.MCP_REMOTE_URL || 'http://72.60.125.207/api/v1/mcp';

async function main() {
    // 1. Connect to SSE
    const eventSource = new EventSource(`${REMOTE_URL}/connect`);
    let endpointUri = null;

    eventSource.onopen = () => {
        // console.error('Connected to Remote MCP Server');
    };

    eventSource.onmessage = (event) => {
        // Forward JSON-RPC messages from Remote to Local (Stdout)
        try {
            const data = JSON.parse(event.data);
            process.stdout.write(JSON.stringify(data) + '\n');
        } catch (err) {
            // console.error('Error parsing remote message:', err);
        }
    };

    eventSource.addEventListener('endpoint', (event) => {
        endpointUri = event.data;
        // console.error('Received endpoint:', endpointUri);
    });

    eventSource.onerror = (err) => {
        // console.error('SSE Error:', err);
    };

    // 2. Read from Local (Stdin) and Forward to Remote (HTTP POST)
    process.stdin.setEncoding('utf8');
    
    let buffer = '';
    
    process.stdin.on('data', async (chunk) => {
        buffer += chunk;
        
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep the incomplete line
        
        for (const line of lines) {
            if (!line.trim()) continue;
            
            try {
                const message = JSON.parse(line);
                
                // Wait for endpoint to be received
                if (!endpointUri) {
                    // console.error('Waiting for endpoint...');
                    // In a real robust implementation, we might queue messages
                    // For now, retry briefly
                    await new Promise(resolve => setTimeout(resolve, 500));
                }

                if (endpointUri) {
                    const postUrl = endpointUri.startsWith('http') ? endpointUri : `${REMOTE_URL.replace('/api/v1/mcp', '')}${endpointUri}`;
                    
                    await fetch(postUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(message)
                    });
                }
            } catch (err) {
                // console.error('Error forwarding message:', err);
            }
        }
    });
}

main().catch(console.error);
