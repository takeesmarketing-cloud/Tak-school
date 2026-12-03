"""Local preview with the same clean URLs as the live site (.htaccess):
/about serves about.html, and /about.html redirects to /about.

Run from the project folder:  python serve.py 5510
"""
import http.server, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def _redirect(self, to):
        self.send_response(301)
        self.send_header("Location", to)
        self.end_headers()

    def do_GET(self):
        path, _, query = self.path.partition("?")
        q = ("?" + query) if query else ""
        if path == "/index.html":
            return self._redirect("/" + q)
        if path.endswith(".html"):
            return self._redirect(path[:-5] + q)
        if path != "/" and path.endswith("/") and not os.path.isdir(os.path.join(ROOT, path.strip("/"))):
            return self._redirect(path.rstrip("/") + q)
        if path != "/" and "." not in os.path.basename(path) and os.path.isfile(os.path.join(ROOT, path.strip("/") + ".html")):
            self.path = path + ".html" + q
        return super().do_GET()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5510
    http.server.ThreadingHTTPServer(("", port), Handler).serve_forever()
