<?php
/*
 * Tak School enquiry form -> Gmail, sent through Gmail's own SMTP server.
 *   Host smtp.gmail.com, port 587, STARTTLS, login with a Gmail App Password.
 * No outside form service and no Outlook: the Contact page posts here, this logs in to Gmail and sends.
 *
 * Credentials are NEVER stored in this file or in the repo. They are read from, in order:
 *   1) server environment variables  GMAIL_USER, GMAIL_APP_PASSWORD, MAIL_TO (optional)
 *   2) a private file one folder ABOVE the website root:  ../tak-mail.env   (not web-accessible, not in git)
 *        GMAIL_USER=takeesmarketing@gmail.com
 *        GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
 *        MAIL_TO=takeesmarketing@gmail.com
 * Errors are written to PHP's error log and to ../tak-mail.log (also outside the website root).
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;
const PRIVATE_DIR = __DIR__ . '/..';

function reply($ok, $msg, $code = 200) {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $msg]);
    exit;
}
function logline($msg) {
    $line = '[' . date('Y-m-d H:i:s') . '] ' . $msg;
    error_log('tak-mail: ' . $msg);
    @file_put_contents(PRIVATE_DIR . '/tak-mail.log', $line . "\n", FILE_APPEND | LOCK_EX);
}
function config($key) {
    static $file = null;
    $v = getenv($key);
    if ($v !== false && $v !== '') return trim($v);
    if ($file === null) {
        $file = [];
        $path = PRIVATE_DIR . '/tak-mail.env';
        if (is_readable($path)) {
            foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
                if ($l === '' || $l[0] === '#' || strpos($l, '=') === false) continue;
                [$k, $val] = explode('=', $l, 2);
                $file[trim($k)] = trim(trim($val), "\"'");
            }
        }
    }
    return $file[$key] ?? '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(false, 'Send the form to apply.', 405);

// ---- spam guards: hidden field people never fill, minimum time on page, one send per 30 s per visitor ----
if (!empty($_POST['website'])) reply(true, 'Thanks.');
$started = (int)($_POST['started'] ?? 0);
if ($started && (time() * 1000 - $started) < 3000) reply(false, 'That was quick. Please try again.', 429);
$ip   = preg_replace('/[^0-9a-f:.]/i', '', $_SERVER['REMOTE_ADDR'] ?? 'x');
$lock = sys_get_temp_dir() . '/takschool-form-' . md5($ip);
if (is_file($lock) && time() - filemtime($lock) < 30) reply(false, 'Please wait a moment before sending again.', 429);

// ---- fields (same as the Contact form) ----
function field($name, $max = 500) {
    $v = trim((string)($_POST[$name] ?? ''));
    return mb_substr(str_replace(["\r", "\0"], '', $v), 0, $max);
}
function line($v) { return preg_replace('/[\r\n]+/', ' ', $v); }   // no header injection

$name    = line(field('name', 120));
$email   = line(field('email', 160));
$phone   = line(field('phone', 40));
$program = line(field('program', 40));
$study   = line(field('study', 200));
$link    = line(field('link', 300));
$message = field('message', 4000);
$subject = line(field('subject', 120)) ?: 'Internship application';

if ($name === '' || $message === '') reply(false, 'Please fill in your name and why you want to join.', 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reply(false, 'Enter an email we can reply to.', 422);
if (!in_array($program, ['Marketing', 'Creative'], true)) reply(false, 'Please choose a program.', 422);
if ($link !== '' && !filter_var($link, FILTER_VALIDATE_URL)) $link = '(not a valid link) ' . $link;

// ---- Gmail settings ----
$user = config('GMAIL_USER');
$pass = str_replace(' ', '', config('GMAIL_APP_PASSWORD'));   // App Passwords are shown with spaces
$to   = config('MAIL_TO') ?: $user;
if ($user === '' || $pass === '') {
    logline('not configured: GMAIL_USER / GMAIL_APP_PASSWORD missing');
    reply(false, 'Applications are not switched on yet. Please message us on WhatsApp.', 503);
}

$body = "New application from the Tak School website\n"
      . "------------------------------------------\n\n"
      . "Name:     $name\n"
      . "Email:    $email\n"
      . "Phone:    " . ($phone ?: '-') . "\n"
      . "Program:  $program\n"
      . "College:  " . ($study ?: '-') . "\n"
      . "Link:     " . ($link ?: '-') . "\n\n"
      . "Why do you want to join?\n$message\n\n"
      . "------------------------------------------\n"
      . "Reply to this email to answer $name directly.\n"
      . "Sent " . date('j M Y, g:i a') . " from " . ($_SERVER['HTTP_HOST'] ?? 'takschool.in') . "\n";

$enc = fn($s) => '=?UTF-8?B?' . base64_encode($s) . '?=';
$headers = [
    'Date: ' . date('r'),
    'From: ' . $enc('Tak School website') . " <$user>",
    'To: <' . $to . '>',
    'Reply-To: ' . $enc($name) . " <$email>",
    'Subject: ' . $enc("$subject: $program - $name"),
    'Message-ID: <' . bin2hex(random_bytes(12)) . '@takschool.in>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
];
$data = implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($body), 76, "\r\n");

// ---- minimal SMTP client: EHLO, STARTTLS, AUTH LOGIN, MAIL/RCPT/DATA ----
function smtp_send($user, $pass, $to, $data) {
    $fp = @stream_socket_client('tcp://' . SMTP_HOST . ':' . SMTP_PORT, $errno, $errstr, 15);
    if (!$fp) throw new RuntimeException("connect failed: $errstr ($errno)");
    stream_set_timeout($fp, 20);
    $read = function () use ($fp) {
        $out = '';
        while (($l = fgets($fp, 1024)) !== false) { $out .= $l; if (isset($l[3]) && $l[3] === ' ') break; }
        return $out;
    };
    $cmd = function ($c, $want, $label = null) use ($fp, $read) {
        if ($c !== null) fwrite($fp, $c . "\r\n");
        $r = $read();
        if ((int)substr($r, 0, 3) !== $want) throw new RuntimeException(($label ?? strtok($c ?? 'greeting', ' ')) . ' -> ' . trim($r));
        return $r;
    };
    $host = $_SERVER['SERVER_NAME'] ?? 'takschool.in';
    try {
        $cmd(null, 220, 'greeting');
        $cmd("EHLO $host", 250);
        $cmd('STARTTLS', 220);
        if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT') ? STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT : 0)))
            throw new RuntimeException('TLS handshake failed');
        $cmd("EHLO $host", 250);
        $cmd('AUTH LOGIN', 334);
        $cmd(base64_encode($user), 334, 'AUTH user');
        $cmd(base64_encode($pass), 235, 'AUTH password');
        $cmd("MAIL FROM:<$user>", 250, 'MAIL FROM');
        $cmd("RCPT TO:<$to>", 250, 'RCPT TO');
        $cmd('DATA', 354);
        $cmd(preg_replace('/^\./m', '..', $data) . "\r\n.", 250, 'DATA body');
        @fwrite($fp, "QUIT\r\n");
    } finally {
        fclose($fp);
    }
}

try {
    smtp_send($user, $pass, $to, $data);
} catch (Throwable $e) {
    logline('send failed for ' . $email . ': ' . $e->getMessage());
    reply(false, 'We could not send that just now. Please try again in a minute or message us on WhatsApp.', 502);
}

@touch($lock);
logline('sent: ' . $program . ' application from ' . $email);
reply(true, 'Thanks, ' . $name . '. We got your application and will reply to ' . $email . '.');
