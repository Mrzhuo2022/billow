import type { FastifyPluginAsync } from 'fastify';

const authProxyRoutes: FastifyPluginAsync = async (fastify) => {
  const webAppUrl = process.env.WEB_URL || 'http://localhost:3200';

  fastify.all('/api/auth/*', async (request, reply) => {
    const authPath = (request.params as { '*': string })['*'];
    const targetUrl = `${webAppUrl}/api/auth/${authPath}`;

    try {
      const headers: Record<string, string> = {
        'content-type': request.headers['content-type'] || 'application/json',
        'origin': webAppUrl,
      };
      if (request.headers.authorization) {
        headers['authorization'] = request.headers.authorization;
      }
      if (request.headers.cookie) {
        headers['cookie'] = request.headers.cookie;
      }

      const fetchOptions: RequestInit = {
        method: request.method,
        headers,
      };

      if (request.body && request.method !== 'GET' && request.method !== 'HEAD') {
        fetchOptions.body = JSON.stringify(request.body);
      }

      const response = await fetch(targetUrl, fetchOptions);

      // Forward status and response body
      const contentType = response.headers.get('content-type');
      // getSetCookie() preserves each Set-Cookie header separately —
      // `get('set-cookie')` would join them with ", " which browsers cannot
      // parse back into individual cookies.
      const setCookies = response.headers.getSetCookie();

      if (contentType) {
        void reply.header('content-type', contentType);
      }
      if (setCookies.length > 0) {
        void reply.header('set-cookie', setCookies);
      }

      const body = await response.text();
      return reply.code(response.status).send(body);
    } catch (error) {
      fastify.log.error({ err: error, targetUrl }, 'Auth proxy request failed');
      return reply.code(502).send({ message: 'Auth service unavailable' });
    }
  });
};

export default authProxyRoutes;
