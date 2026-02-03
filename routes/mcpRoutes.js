const express = require('express');
const { SSEServerTransport } = require('@modelcontextprotocol/sdk/server/sse.js');
const mcpServer = require('../services/mcpServer');

const router = express.Router();

// Store active transports
const transports = new Map();

/**
 * MCP Health Check
 * GET /api/v1/mcp
 */
router.get('/', (req, res) => {
    res.json({
        status: 'active',
        service: 'Ibadah MCP Server',
        endpoints: {
            connect: '/connect (SSE)',
            messages: '/messages (POST)'
        }
    });
});

/**
 * Handle MCP connection via SSE
 * GET /api/v1/mcp/connect
 */
router.get('/connect', async (req, res) => {
    try {
        const transport = new SSEServerTransport('/api/v1/mcp/messages', res);
        const sessionId = transport.sessionId;
        
        transports.set(sessionId, transport);
        
        await mcpServer.connect(transport);
        
        req.on('close', () => {
            transports.delete(sessionId);
        });
    } catch (error) {
        console.error('MCP Connection Error:', error);
        res.status(500).end();
    }
});

/**
 * Handle MCP messages
 * POST /api/v1/mcp/messages
 */
router.post('/messages', async (req, res) => {
    try {
        const sessionId = req.query.sessionId;
        const transport = transports.get(sessionId);
        
        if (!transport) {
            return res.status(404).send('Session not found');
        }
        
        await transport.handlePostMessage(req, res);
    } catch (error) {
        console.error('MCP Message Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = router;
