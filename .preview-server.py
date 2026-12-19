import http.server
import socketserver
import os
os.chdir(r'C:\Users\majd noor\Downloads\TI_Brothers_Website')
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.css': 'text/css'}
with socketserver.TCPServer(('127.0.0.1', 8765), Handler) as server:
    server.serve_forever()
