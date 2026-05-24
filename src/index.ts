interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

interface McpToolExport {
  tools: McpToolDefinition[];
  callTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  meter?: { credits: number };
  cost?: Record<string, unknown>;
  provider?: string;
}

/**
 * ip-api.com MCP.
 */


const BASE = 'http://ip-api.com';
const UA = 'pipeworx-mcp-ip-api/1.0 (+https://pipeworx.io)';

const tools: McpToolExport['tools'] = [
  {
    name: 'lookup',
    description: 'Geolocation for an IP (or caller if ip omitted).',
    inputSchema: { type: 'object', properties: { ip: { type: 'string' }, fields: { type: 'string' }, lang: { type: 'string' } } },
  },
  {
    name: 'batch',
    description: 'Bulk lookup (max 100 IPs).',
    inputSchema: {
      type: 'object',
      properties: {
        ips: { type: 'array', items: { type: 'string' } },
        fields: { type: 'string' },
        lang: { type: 'string' },
      },
      required: ['ips'],
    },
  },
];

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'lookup': {
      const ip = (args.ip as string | undefined)?.trim() ?? '';
      const p = new URLSearchParams();
      if (args.fields) p.set('fields', String(args.fields));
      if (args.lang) p.set('lang', String(args.lang));
      const url = `${BASE}/json/${encodeURIComponent(ip)}${[...p].length ? `?${p}` : ''}`;
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': UA } });
      if (!res.ok) throw new Error(`ip-api: ${res.status}`);
      return res.json();
    }
    case 'batch': {
      const ips = args.ips;
      if (!Array.isArray(ips) || ips.length === 0) throw new Error('Required argument "ips" must be a non-empty array of IP strings.');
      const p = new URLSearchParams();
      if (args.fields) p.set('fields', String(args.fields));
      if (args.lang) p.set('lang', String(args.lang));
      const url = `${BASE}/batch${[...p].length ? `?${p}` : ''}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify(ips),
      });
      if (!res.ok) throw new Error(`ip-api: ${res.status}`);
      return res.json();
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export default { tools, callTool, meter: { credits: 1 } } satisfies McpToolExport;
