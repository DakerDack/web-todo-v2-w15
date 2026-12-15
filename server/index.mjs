import { createAppServer } from './app.mjs';

const port = Number(process.env.PORT ?? '10000');
if (!Number.isSafeInteger(port) || port < 0 || port > 65535) {
  throw new Error('PORT 必须是合法整数端口');
}
const server = createAppServer();
server.listen(port, '0.0.0.0', () => {
  console.log(`W15 Mock API + SPA listening on 0.0.0.0:${server.address().port}`);
});
