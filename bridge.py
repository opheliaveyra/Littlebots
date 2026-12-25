"""Local stdio adapter for clients which cannot set HTTP headers."""
import asyncio,os
from pathlib import Path
from urllib.parse import urlsplit
import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client
from mcp.server.lowlevel import Server
from mcp.server.stdio import stdio_server

async def main():
    url=os.getenv('GARDEN_MCP','http://127.0.0.1:8765/mcp')
    if urlsplit(url).scheme!='https' and urlsplit(url).hostname not in ['127.0.0.1','localhost']:
        raise ValueError('远程连接请使用 HTTPS')
    path=Path(os.environ.get('GARDEN_CARD',Path(__file__).parent/'data'/'student.txt'))
    token=path.read_text(encoding='utf-8-sig').strip()
    bot=Server('LittleBots')
    async with httpx.AsyncClient(trust_env=False,headers={'Authorization':'Bearer '+token},timeout=30) as http:
        async with streamable_http_client(url,http_client=http) as (r,w,_),ClientSession(r,w) as session:
            await session.initialize()
            @bot.list_tools()
            async def listing():
                return (await session.list_tools()).tools
            @bot.call_tool()
            async def invoke(name,arguments):
                return await session.call_tool(name,arguments)
            async with stdio_server() as (incoming,outgoing):
                await bot.run(incoming,outgoing,bot.create_initialization_options())
if __name__=='__main__':asyncio.run(main())
