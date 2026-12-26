// npm run dev 和 npm start 共用生产云函数，密钥始终留在服务端。
const express = require('express');
const path = require('node:path');

function registerApi(app) {
  const handler = import('./cloud-functions/api/generate-emotion.js');
  app.all('/api/generate-emotion', express.raw({ type: () => true, limit: '4kb' }), async (req, res) => {
    try {
      const { onRequest } = await handler;
      const request = new Request('http://localhost/api/generate-emotion', {
        method: req.method,
        headers: req.headers,
        body: req.method === 'POST' ? req.body : undefined
      });
      const response = await onRequest({ request, env: process.env, clientIp: req.ip });
      res.status(response.status).set(Object.fromEntries(response.headers)).send(await response.text());
    } catch {
      res.status(500).json({ error: '本地生成服务暂不可用。' });
    }
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: '接口不存在。' }));
  app.use('/api', (err, _req, res, _next) => {
    res.status(err.status === 413 ? 413 : 400).json({ error: '请检查输入格式和长度。' });
  });
}

module.exports = registerApi;
if (require.main === module) {
  require('dotenv').config();
  const app = express();
  const build = path.join(__dirname, 'build');
  registerApi(app);
  app.use('/cloud-functions', (_req, res) => res.sendStatus(404));
  app.use(express.static(build));
  app.get(['/gallery', '/generation'], (_req, res) => res.sendFile(path.join(build, 'index.html')));
  const port = process.env.PORT || 5002;
  app.listen(port, '127.0.0.1', () => console.log('本地预览 http://127.0.0.1:' + port));
}
