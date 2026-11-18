const express = require('express');
const router = express.Router();
const itemController = require('../controllers/item.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  getItemsQuerySchema,
  createItemSchema,
  updateItemSchema,
  getItemByIdSchema,
} = require('../validations/item.validation');

// Seluruh endpoint katalog inventaris memerlukan autentikasi sesi staf
router.use(authenticate);

// Rute kategori diletakkan sebelum parameter :item_id
router.get('/categories', itemController.getItemCategories);

router.get('/', validate(getItemsQuerySchema), itemController.getItems);
router.post('/', validate(createItemSchema), itemController.createItem);

router.get('/:item_id', validate(getItemByIdSchema), itemController.getItemById);
router.patch('/:item_id', validate(updateItemSchema), itemController.updateItem);
router.delete('/:item_id', validate(getItemByIdSchema), itemController.deleteItem);

module.exports = router;
