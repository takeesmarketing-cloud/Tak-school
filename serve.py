"""Local preview with the same clean URLs as the live site (.htaccess):
/about serves about.html, and /about.html redirects to /about.

It also answers POST /send.php the same way send.php does on Hostinger (PHP isn't installed
on this PC): it emails the application to Gmail through smtp.gmail.com:587 with STARTTLS.
Gmail login comes from environment variables or the private file ../tak-mail.env
(GMAIL_USER, GMAIL_APP_PASSWORD, MAIL_TO), never from this repo.

Run from the project folder:  python serve.py 5510
"""
import http.server, os, sys, json, smtplib, ssl, time, re, datetime, email.utils
from email.message import EmailMessage
from email.parser import BytesParser
from email.policy import default as default_policy
from urllib.parse import parse_qs

ROOT = os.path.dirname(os.path.abspath(__file__))
PRIVATE = os.path.dirname(ROOT)          # one folder above the site, like on Hostinger
LAST_SEND = {}


def config(key):
    v = os.environ.get(key, "").strip()
    if v:
        return v
    path = os.path.join(PRIVATE, "tak-mail.env")
    if os.path.isfile(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, val = line.split("=", 1)
                if k.strip() == key:
                    return val.strip().strip("\"'")
    return ""


def log(msg):
    line = f"[{datetime.datetime.now():%Y-%m-%d %H:%M:%S}] {msg}"
    print("tak-mail:", msg, file=sys.stderr)
    try:
        with open(os.path.join(PRIVATE, "tak-mail.log"), "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except OSError:
        pass


def read_form(handler):
    n = int(handler.headers.get("Content-Length") or 0)
    raw = handler.rfile.read(min(n, 200_000))
    ctype = handler.headers.get("Content-Type", "")
    if ctype.startswith("multipart/form-data"):
        msg = BytesParser(policy=default_policy).parsebytes(b"Content-Type: " + ctype.encode() + b"\r\n\r\n" + raw)
        return {p.get_param("name", header="content-disposition"): p.get_content().strip() for p in msg.iter_parts()}
    return {k: v[0].strip() for k, v in parse_qs(raw.decode("utf-8", "replace")).items()}


def send_application(f, ip, host):
    """Returns (http_status, ok, message). Mirrors send.php."""
    if f.get("website"):
        return 200, True, "Thanks."
    started = int(f.get("started") or 0)
    if started and time.time() * 1000 - started < 3000:
        return 429, False, "That was quick. Please try again."
    if time.time() - LAST_SEND.get(ip, 0) < 30:
        return 429, False, "Please wait a moment before sending again."

    one = lambda k, n: re.sub(r"[\r\n]+", " ", f.get(k, ""))[:n].strip()
    name, mail, phone = one("name", 120), one("email", 160), one("phone", 40)
    program, study, link = one("program", 40), one("study", 200), one("link", 300)
    message = f.get("message", "")[:4000].strip()
    subject = one("subject", 120) or "Internship application"
    if not name or not message:
        return 422, False, "Please fill in your name and why you want to join."
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", mail):
        return 422, False, "Enter an email we can reply to."
    if program not in ("Marketing", "Creative"):
        return 422, False, "Please choose a program."

    user = config("GMAIL_USER")
    pw = config("GMAIL_APP_PASSWORD").replace(" ", "")
    to = config("MAIL_TO") or user
    if not user or not pw:
        log("not configured: GMAIL_USER / GMAIL_APP_PASSWORD missing")
        return 503, False, "Applications are not switched on yet. Please message us on WhatsApp."

    body = (f"New application from the Tak School website\n------------------------------------------\n\n"
            f"Name:     {name}\nEmail:    {mail}\nPhone:    {phone or '-'}\nProgram:  {program}\n"
            f"College:  {study or '-'}\nLink:     {link or '-'}\n\nWhy do you want to join?\n{message}\n\n"
            f"------------------------------------------\nReply to this email to answer {name} directly.\n"
            f"Sent {datetime.datetime.now():%d %b %Y, %I:%M %p} from {host}\n")
    m = EmailMessage()
    m["From"] = email.utils.formataddr(("Tak School website", user))
    m["To"] = to
    m["Reply-To"] = email.utils.formataddr((name, mail))
    m["Subject"] = f"{subject}: {program} - {name}"
    m["Date"] = email.utils.formatdate(localtime=True)
    m["Message-ID"] = email.utils.make_msgid(domain="takschool.in")
    m.set_content(body)
    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=20) as s:
            s.ehlo()
            s.starttls(context=ssl.create_default_context())
            s.ehlo()
            s.login(user, pw)
            s.send_message(m)
    except Exception as e:
        log(f"send failed for {mail}: {e}")
        return 502, False, "We could not send that just now. Please try again in a minute or message us on WhatsApp."
    LAST_SEND[ip] = time.time()
    log(f"sent: {program} application from {mail}")
    return 200, True, f"Thanks, {name}. We got your application and will reply to {mail}."


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def _redirect(self, to):
        self.send_response(301)
        self.send_header("Location", to)
        self.end_headers()

    def do_POST(self):
        if self.path.split("?")[0] != "/send.php":
            return self.send_error(405)
        code, ok, msg = send_application(read_form(self), self.client_address[0], self.headers.get("Host", "localhost"))
        out = json.dumps({"ok": ok, "message": msg}).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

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
