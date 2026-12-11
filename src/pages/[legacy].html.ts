import type { APIRoute } from 'astro';
import { contentRoutes, sitePath } from '../content/routes';

export async function getStaticPaths() {
  return (await contentRoutes()).flatMap(({ legacyPath, path }) => legacyPath ? [{
    params: { legacy: legacyPath.slice(0, -5) }, props: { path },
  }] : []);
}

export const GET: APIRoute = ({ props, site }) => {
  const destination = sitePath(props.path);
  const canonical = new URL(destination, site);
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Page moved · MianOS</title>
<meta http-equiv="refresh" content="0;url=${destination}">
<link rel="canonical" href="${canonical.href}"></head>
<body><p><a href="${destination}">Continue to the new page</a></p></body></html>`, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
