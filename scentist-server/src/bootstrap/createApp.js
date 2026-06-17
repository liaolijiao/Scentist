const express = require('express');
const cors = require('cors');
const path = require('path');
const { apiPrefix, consoleMount } = require('../config');
const { ensureUploadDirs, uploadsRoot } = require('../infra/uploads');

const fragranceRouter = require('../modules/fragrance/fragrance.router');
const memberRouter = require('../modules/member/member.router');
const boutiqueRouter = require('../modules/boutique/boutique.router');
const showcaseRouter = require('../modules/showcase/showcase.router');
const studioRouter = require('../modules/studio/studio.router');
const mallRouter = require('../modules/mall/mall.router');

function createApp() {
  ensureUploadDirs();
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  app.use(consoleMount, express.static(path.join(__dirname, '../../console')));
  app.use(`${apiPrefix}/uploads`, express.static(uploadsRoot));

  app.get('/', (_req, res) => res.redirect(consoleMount));

  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  const v1 = express.Router();
  v1.use('/', mallRouter);
  v1.use('/member', memberRouter);
  v1.use('/boutique', boutiqueRouter);
  v1.use('/studio', studioRouter);
  v1.use('/', fragranceRouter);
  v1.use('/showcase', showcaseRouter);

  app.use(apiPrefix, v1);

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'Not found' });
  });

  return app;
}

module.exports = { createApp };
