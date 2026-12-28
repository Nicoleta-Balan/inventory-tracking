/**
 * Routes under /api/items. They only translate between HTTP and the service.
 * requireLogin runs before them, so res.locals.user is always the logged-in user.
 */
const express = require('express');

const { validateItem, validateListQuery, validateId } = require('../middleware/validate');
const { itemsToCsv } = require('../services/csvService');

function createItemsRouter(itemService) {
  const router = express.Router();

  router.get('/', validateListQuery, async (req, res) => {
    const result = await itemService.list(res.locals.user.id, res.locals.options);
    res.json({ success: true, ...result });
  });

  // Must stay above '/:id', otherwise Express would read "export.csv" as an id
  router.get('/export.csv', validateListQuery, async (req, res) => {
    const { items } = await itemService.list(res.locals.user.id, res.locals.options);
    res.attachment('inventory.csv'); // Content-Type and Content-Disposition
    res.send(itemsToCsv(items));
  });

  router.get('/:id', validateId, async (req, res) => {
    const item = await itemService.getById(res.locals.user.id, req.params.id);
    res.json({ success: true, item });
  });

  router.post('/', validateItem, async (req, res) => {
    const item = await itemService.create(res.locals.user.id, res.locals.item);
    res.status(201).json({ success: true, message: 'Item added.', item });
  });

  router.put('/:id', validateId, validateItem, async (req, res) => {
    const item = await itemService.update(res.locals.user.id, req.params.id, res.locals.item);
    res.json({ success: true, message: 'Item updated.', item });
  });

  router.delete('/:id', validateId, async (req, res) => {
    const item = await itemService.remove(res.locals.user.id, req.params.id);
    res.json({ success: true, message: 'Item deleted.', item });
  });

  return router;
}

module.exports = { createItemsRouter };
