# MCP Server Integration Guide

This guide explains how to connect the Ibadah Admin MCP Server to MCP-compliant clients like Trae, Claude Desktop, or VS Code extensions (e.g., Cline/Claude Dev).

## Prerequisites

1.  **Node.js**: Ensure Node.js is installed and accessible in your system PATH.
2.  **Project Path**: This guide assumes the project is located at `D:\Ibadah\ibada-backend`.

## Server Details

*   **Command**: `node`
*   **Script Path**: `D:\Ibadah\ibada-backend\services\mcpServer.js`
*   **Transport**: `stdio` (Standard Input/Output)

---

## 1. Connecting to Trae

To add this MCP server to Trae:

1.  Open **Trae**.
2.  Go to **Settings** > **MCP Servers** (or "Project Context" depending on version).
3.  Click **Add Server**.
4.  Enter the following details:
    *   **Name**: `ibadah-admin`
    *   **Command**: `node`
    *   **Args**: `D:\Ibadah\ibada-backend\services\mcpServer.js`
5.  Click **Save**.

Alternatively, if Trae uses a `mcp_config.json` file in the workspace `.vscode` or root:

```json
{
  "mcpServers": {
    "ibadah-admin": {
      "command": "node",
      "args": ["D:/Ibadah/ibada-backend/services/mcpServer.js"]
    }
  }
}
```

---

## 2. Connecting to VS Code (Claude Dev / Cline)

If you are using an MCP-enabled extension in VS Code:

1.  Open the extension settings (usually a gear icon or "MCP Servers" tab).
2.  Locate the configuration file (often at `%APPDATA%\Code\User\globalStorage\...\settings\mcpSettings.json` or accessible via a "Edit MCP Settings" button).
3.  Add the server configuration:

```json
{
  "mcpServers": {
    "ibadah-admin": {
      "command": "node",
      "args": ["D:/Ibadah/ibada-backend/services/mcpServer.js"],
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

4.  **Restart** the extension or VS Code to apply changes.

---

## 3. Connecting to Claude Desktop

1.  Locate your Claude Desktop configuration file:
    *   **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
2.  Edit the file to include:

```json
{
  "mcpServers": {
    "ibadah-admin": {
      "command": "node",
      "args": ["D:/Ibadah/ibada-backend/services/mcpServer.js"]
    }
  }
}
```

3.  Restart Claude Desktop.

---

## Troubleshooting

*   **Environment Variables**: The server attempts to load `.env` from `D:\Ibadah\ibada-backend\.env`. Ensure this file exists and contains a valid `DATABASE_URL`.
*   **Logs**: If the server fails to start, try running it manually in a terminal to check for errors:
    ```powershell
    node D:\Ibadah\ibada-backend\services\mcpServer.js
    ```
*   **Path Issues**: Always use forward slashes `/` or double backslashes `\\` in JSON configuration files to avoid syntax errors.
