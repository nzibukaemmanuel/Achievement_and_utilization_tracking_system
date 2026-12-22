// Local stand-in for the Resource Management System GraphQL API (port 5002).
// Every query returns an empty/null result so AUTS first-login provisioning can complete.
const http = require('http');
http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    console.log(new Date().toISOString(), req.method, req.url, body.slice(0, 120));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data: { getEMSOrganization: { name: process.env.ORG_NAME || 'Amalitech Ghana', currency: 'GHS' } } }));
  });
}).listen(5002, () => console.log('RMS stub listening on 5002'));
