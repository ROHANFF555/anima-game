#!/usr/bin/env python3
"""লোকাল/প্রিভিউ সার্ভার: রুট (/) -> launcher.html, গেম -> /index.html
চালান: python3 tools/serve.py 8080
"""
import sys, os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def do_GET(self):
        if self.path == '/':
            # preview root = launcher (top-level page, so fullscreen is allowed)
            self.path = '/launcher.html'
        return super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, must-revalidate')
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write('%s - %s\n' % (self.address_string(), fmt % args))


if __name__ == '__main__':
    os.chdir(ROOT)
    print(f'ANIMA KONOHA 3D → http://0.0.0.0:{PORT}/  (launcher) | /index.html (game)')
    ThreadingHTTPServer(('0.0.0.0', PORT), Handler).serve_forever()
