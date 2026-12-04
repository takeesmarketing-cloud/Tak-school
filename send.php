<?php
/*
 * Tak School application form -> Gmail.
 * Runs on Hostinger: the Contact page posts here and this emails the application to TO_EMAIL.
 * Replies go straight to the applicant (Reply-To), so you can answer from Gmail.
 */

const TO_EMAIL   = 'takeesmarketing@gmail.com';
// The sender must be an address on this domain or Gmail may file it as spam.
// Create this mailbox (or any takschool.in address) in Hostinger > Emails, or change it to one you have.
const FROM_EMAIL = 'noreply@takschool.in';
const FROM_NAME  = 'Tak School website';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply($ok, $msg, $code = 200) {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $msg]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(false, 'Send the form to apply.', 405);

// spam traps: a hidden field people never fill, and a minimum time on the page
if (!empty($_POST['website'])) reply(true, 'Thanks.');
$started = (int)($_POST['started'] ?? 0);
if ($started && (time() * 1000 - $started) < 3000) reply(false, 'That was quick. Please try again.', 429);

// one application per address every 30 seconds
$ip   = preg_replace('/[^0-9a-f:.]/i', '', $_SERVER['REMOTE_ADDR'] ?? 'x');
$lock = sys_get_temp_dir() . '/takschool-form-' . md5($ip);
if (is_file($lock) && time() - filemtime($lock) < 30) reply(false, 'Please wait a moment before sending again.', 429);
@touch($lock);

function field($name, $max = 500) {
    $v = trim((string)($_POST[$name] ?? ''));
    $v = str_replace(["\r", "\0"], '', $v);
    return mb_substr($v, 0, $max);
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
if ($link !== '' && !filter_var($link, FILTER_VALIDATE_URL)) $link = '(not a valid link) ' . $link;
if (!in_array($program, ['Marketing', 'Creative', ''], true)) $program = 'Not sure';

$body = "New application from the Tak School website\n"
      . "------------------------------------------\n\n"
      . "Name:     $name\n"
      . "Email:    $email\n"
      . "Phone:    " . ($phone ?: '-') . "\n"
      . "Program:  " . ($program ?: 'Not chosen') . "\n"
      . "College:  " . ($study ?: '-') . "\n"
      . "Link:     " . ($link ?: '-') . "\n\n"
      . "Why do you want to join?\n$message\n\n"
      . "------------------------------------------\n"
      . "Reply to this email to answer $name directly.\n"
      . "Sent " . date('j M Y, g:i a') . " from " . ($_SERVER['HTTP_HOST'] ?? 'takschool.in') . "\n";

$fullSubject = $subject . ($program ? ": $program" : '') . " - $name";
$headers = [
    'From: ' . FROM_NAME . ' <' . FROM_EMAIL . '>',
    'Reply-To: ' . $name . ' <' . $email . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: TakSchool',
];

$sent = mail(TO_EMAIL, '=?UTF-8?B?' . base64_encode($fullSubject) . '?=', $body, implode("\r\n", $headers), '-f' . FROM_EMAIL);

if (!$sent) reply(false, 'We could not send that just now.', 500);
reply(true, 'Thanks, ' . $name . '. We got your application and will reply to ' . $email . '.');
