<?php
/**
 * Relais des pages publiques du backend Next.js : `/track/<id>` (un titre) et
 * `/<nom>` (un artiste), avec leur carte Open Graph, sur le domaine de l'app.
 */
const BACKEND = 'https://mixifybackend.vercel.app';

$id = $_GET['id'] ?? '';
$slug = $_GET['artiste'] ?? '';
if (is_string($slug) && strlen($slug) <= 120 && preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug)) {
    $page = '/artiste/' . $slug;
} elseif (is_string($id) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iD', $id)) {
    $page = '/track/' . $id;
} else {
    http_response_code(404);
    exit;
}

function fetch_share(string $url, bool $asImage = false): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => $_SERVER['HTTP_USER_AGENT'] ?? 'MixifyShareProxy',
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $type = (string) curl_getinfo($ch, CURLINFO_CONTENT_TYPE);

    return [$status, $type, $body === false ? null : $body];
}

[$status, $type, $body] = fetch_share(BACKEND . $page . (isset($_GET['og']) ? '/opengraph-image' : ''));

if (isset($_GET['og'])) {
    if ($status !== 200 || $body === null) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: ' . ($type ?: 'image/png'));
    header('Cache-Control: public, max-age=86400');
    echo $body;
    exit;
}

// Backend injoignable : on rend la page cliente de l'app, qui lit l'API directement.
if ($status !== 200 || $body === null) {
    header('Content-Type: text/html; charset=utf-8');
    readfile(__DIR__ . '/index.html');
    exit;
}

// Les CSS de Next vivent sous /_next, absent de cet hébergement : on les inline.
preg_match_all('/href="(\/_next\/[^"]+\.css(?:\?[^"]*)?)"/', $body, $matches);
$css = '';
foreach (array_unique($matches[1]) as $path) {
    [, , $part] = fetch_share(BACKEND . $path);
    $css .= $part ?? '';
}
if ($css !== '') {
    $body = preg_replace('/<\/head>/', '<style>' . $css . '</style></head>', $body, 1);
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=300');
echo $body;
