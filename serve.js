// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
const http = require('http');
const fs = require('fs');
const path = require('path');
const MIME = {'.html':'text/html;charset=utf-8','.json':'application/json;charset=utf-8','.mdb':'application/x-msaccess','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8'};
http.createServer((req, res) => {
  const noCacheHeaders = {'Cache-Control':'no-cache, no-store, must-revalidate','Pragma':'no-cache','Expires':'0'};
  const url = decodeURIComponent(req.url.split('?')[0]);
  if(url === '/test-data-complete.json') {
    res.writeHead(200, {'Content-Type':'application/json;charset=utf-8', ...noCacheHeaders});
    res.end(fs.readFileSync(path.join(__dirname, 'test-data-complete.json')));
    return;
  }
  // Serve root-level files (e.g. pps_mdb_test.html, sample .mdb) if they exist
  if(url !== '/' && !url.includes('..')) {
    const candidate = path.join(__dirname, url);
    if(fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(200, {'Content-Type': MIME[ext] || 'application/octet-stream', ...noCacheHeaders});
      res.end(fs.readFileSync(candidate));
      return;
    }
  }
  // Default: dist/index.html
  res.writeHead(200, {'Content-Type':'text/html;charset=utf-8', ...noCacheHeaders});
  res.end(fs.readFileSync(path.join(__dirname, 'dist', 'index.html')));
// PORT din environment, cu 3456 ca implicit: doua sesiuni de lucru pot rula in paralel
// pe porturi diferite, fara sa se calce reciproc.
}).listen(process.env.PORT || 3456, () => console.log('Serving on http://localhost:'+(process.env.PORT||3456)));
