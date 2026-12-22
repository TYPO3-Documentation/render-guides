<?php

# A proxy for the search suggestions of docs.typo3.org, for a page that is
# not served from docs.typo3.org: the browser refuses the answer of a foreign
# origin, so the page asks its own server to pass the request on.
#
# Every render but the one deployed to docs.typo3.org writes this file to
# "_resources/js/" beside its assets, which is where the page looks for it.
# It needs a server that runs PHP, such as the DDEV integration of this
# project.
#
# DOCS_SEARCH_BACKEND picks the backend, on every request:
#   unset   https://docs.typo3.org/search
#   a URL   a t3docs-search-indexer, e.g. http://ddev-t3docs-search-indexer-web
#   off     503 for every suggestion, as when the backend is down, so the
#           search shows what a visitor sees then
# Only <backend>/suggest is passed on, so the proxy cannot fetch anything else.
#
# The answer names the backend's results page in X-Search-Results-Url, and
# the page sends "Search all" there. The browser goes to that page itself, so
# it needs the address the browser knows: DOCS_SEARCH_PUBLIC_URL, when that
# differs from the backend's, as it does for a container name.

$backend = getenv('DOCS_SEARCH_BACKEND') ?: 'https://docs.typo3.org/search';
if ($backend === 'off') {
    http_response_code(503);
    exit();
}

$proxyUrl = rtrim($backend, '/') . '/suggest?' . ($_SERVER['QUERY_STRING'] ?? '');

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $proxyUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HEADER, true);
$response = curl_exec($ch);

if ($response === false || curl_errno($ch)) {
    http_response_code(502);
    echo 'cURL error: ' . curl_error($ch);
    exit();
}
$response = (string)$response;

$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$header_size = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
$headers = substr($response, 0, $header_size);
$body = substr($response, $header_size);
http_response_code($http_code);
$headers_array = explode("\r\n", $headers);

foreach ($headers_array as $header) {
    if (!empty($header) && !preg_match('/^Transfer-Encoding:/i', $header) && !preg_match('/^Content-Length:/i', $header)) {
        header($header);
    }
}

header('X-Search-Results-Url: ' . rtrim(getenv('DOCS_SEARCH_PUBLIC_URL') ?: $backend, '/') . '/search');
echo $body;
