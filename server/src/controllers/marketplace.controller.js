const jwt = require('jsonwebtoken');
const { sequelize } = require('../config/db');
const { Admin, Product, StockItem, Category, StorefrontArea, Order } = require('../models');
const { getJwtSecret } = require('../utils/jwt.util');
const {
  listPublicProducts,
  listPublishedStorefrontCategories,
  listStorefrontAreas,
  createOrderIntent,
  processSepayWebhook,
  getAdminProducts,
  getAdminStockItems,
  getAdminCategories,
  getAdminOrders,
  getPublicOrderSummary,
  refreshSupplierFulfillmentByOrderId,
  getEffectivePaymentConfig,
} = require('../services/marketplace.service');
const {
  syncSmmPanelServicesToCatalog,
  autoRefreshSupplierOrdersBatch,
} = require('../services/marketplace-supplier-sync.service');
const { syncCardCatalogToMarketplace } = require('../services/marketplace-card-sync.service');
const {
  FULFILLMENT_SOURCES,
  normalizeFulfillmentSource,
  buildProductSourceConfig,
} = require('../services/marketplace-fulfillment.service');
const {
  getMarketplaceSectionStatus,
  resolveSectionKeyForProduct,
  saveMarketplaceSectionStatus,
  storefrontAreaStatusKey,
} = require('../services/marketplace-section-status.service');
const { buildStorefrontCatalog, paginateCatalog, slugify, storefrontFields, storefrontSummary } = require('../services/storefront-catalog');
const { listSmmServices, getSmmBalance } = require('../services/smm-panel.service');
const { listCardProducts, listTopupProducts, getCardBalance } = require('../services/card-partner.service');
const { addClient } = require('../services/sse.service');

const signAdminToken = (adminId) =>
  jwt.sign({ adminId, role: 'marketplace_admin' }, getJwtSecret(), {
    expiresIn: process.env.ADMIN_JWT_EXPIRES || '7d',
  });

const handleError = (res, error) => {
  const status = Number(error?.status || 500);
  return res.status(status).json({ message: error?.message || 'Có lỗi xảy ra.' });
};

const toInt = (value) => {
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
};

const normalizeStoreSection = (value) => {
  const clean = String(value || '').trim().toLowerCase();
  if (['service', 'custom', 'card', 'topup'].includes(clean)) return clean;
  return 'service';
};

const parseSourceTypeFromBody = (body = {}, fallback = FULFILLMENT_SOURCES.LOCAL_STOCK) => {
  if (body?.sourceType === undefined) return normalizeFulfillmentSource(fallback);
  return normalizeFulfillmentSource(body.sourceType);
};

const publicGetProducts = async (req, res) => {
  try {
    const products = await listPublicProducts();
    return res.json(products);
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetCatalog = async (req, res) => {
  try {
    const [products, sections, categories, areas] = await Promise.all([
      listPublicProducts(), getMarketplaceSectionStatus(), listPublishedStorefrontCategories(), listStorefrontAreas(),
    ]);
    const groups = buildStorefrontCatalog(products, sections, resolveSectionKeyForProduct);
    return res.json(paginateCatalog(groups, sections, req.query, categories, areas));
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetCatalogProduct = async (req, res) => {
  try {
    const [products, sections] = await Promise.all([listPublicProducts(), getMarketplaceSectionStatus()]);
    const groups = buildStorefrontCatalog(products, sections, resolveSectionKeyForProduct);
    const slug = req.params.slug;
    const productId = slug.match(/-p(\d+)$/)?.[1];
    const group = groups.find(item => item.slug === slug)
      || (productId && groups.find(item => item.options.some(option => String(option.id) === productId)));
    if (!group) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    return res.json({ ...storefrontSummary(group), options: group.options });
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetPaymentAccounts = async (req, res) => {
  try {
    const config = await getEffectivePaymentConfig();
    return res.json({ items: config.paymentAccounts || [] });
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetSectionStatus = async (req, res) => {
  try {
    const sections = await getMarketplaceSectionStatus();
    return res.json({ sections });
  } catch (error) {
    return handleError(res, error);
  }
};

const publicCreateOrder = async (req, res) => {
  try {
    const {
      email,
      product_id: productIdFromClient,
      productId,
      targetLink,
      quantity,
      comments,
      bankKey,
      expectedAmount,
    } = req.body || {};
    const result = await createOrderIntent({
      email,
      productId: productIdFromClient ?? productId,
      bankKey,
      expectedAmount,
      orderInput: {
        targetLink,
        quantity,
        comments,
      },
    });

    return res.status(201).json({
      message: 'Tạo đơn hàng thành công, vui lòng quét mã để thanh toán.',
      order: result.order,
      qr_url: result.qrUrl,
      payment_ref: result.paymentRef,
      transfer_content: result.transferContent,
      amount: result.amount,
      bankKey: result.bankKey,
      bankLabel: result.bankLabel,
      bankBin: result.bankBin,
      accountNo: result.accountNo,
      accountName: result.accountName,
      paymentAccounts: result.paymentAccounts,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetOrderStatus = async (req, res) => {
  try {
    const paymentRef = String(req.params.payment_ref || '').trim();
    if (!paymentRef) return res.status(400).json({ message: 'Thiếu mã thanh toán.' });

    const order = await Order.findOne({
      where: { payment_ref: paymentRef },
      attributes: ['status', 'fulfillmentStatus'],
    });
    if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });

    return res.json({
      status: order.status,
      fulfillmentStatus: order.fulfillmentStatus || null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetOrderSummary = async (req, res) => {
  try {
    const summary = await getPublicOrderSummary(req.params.payment_ref);
    return res.json(summary);
  } catch (error) {
    return handleError(res, error);
  }
};

const publicGetOrderSSE = (req, res) => {
  const paymentRef = String(req.params.payment_ref || '').trim();
  if (!paymentRef) return res.status(400).json({ message: 'Thiếu mã thanh toán.' });
  addClient(req, res, 'market', paymentRef);
};

const webhookSePay = async (req, res) => {
  try {
    const result = await processSepayWebhook(req);
    return res.status(200).json({ success: true, webhookType: 'order', ...result });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminLogin = async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '').trim();

    if (!username || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' });
    }

    const admin = await Admin.findOne({ where: { username } });
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu.' });
    }

    const token = signAdminToken(admin.id);
    return res.json({
      message: 'Đăng nhập thành công.',
      token,
      admin: { id: admin.id, username: admin.username },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetProducts = async (req, res) => {
  try {
    const products = await getAdminProducts();
    return res.json(products);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetSectionStatus = async (req, res) => {
  try {
    const areas = await listStorefrontAreas();
    const sections = await getMarketplaceSectionStatus(areas);
    return res.json({ sections, areas: areas.map(area => ({ ...area, statusKey: storefrontAreaStatusKey(area.id) })) });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminUpdateSectionStatus = async (req, res) => {
  try {
    const areas = await listStorefrontAreas();
    const sections = await saveMarketplaceSectionStatus(req.body?.sections || req.body || {}, areas);
    return res.json({ sections, areas: areas.map(area => ({ ...area, statusKey: storefrontAreaStatusKey(area.id) })) });
  } catch (error) {
    return handleError(res, error);
  }
};

const parseSourceConfigFromBody = (body = {}, fallbackSourceType) =>
  buildProductSourceConfig({
    sourceType: parseSourceTypeFromBody(body, fallbackSourceType),
    sourceConfig: body?.sourceConfig,
  });

const adminCreateProduct = async (req, res) => {
  try {
    const { name, description, price, category_id: categoryIdRaw, categoryId } = req.body || {};
    const cleanCategoryId = toInt(categoryIdRaw ?? categoryId);
    const sourceType = parseSourceTypeFromBody(req.body || {});
    const sourceConfig = parseSourceConfigFromBody(req.body || {}, sourceType);

    if (!name || cleanCategoryId === null || Number(price) <= 0) {
      return res.status(400).json({ message: 'Thiếu dữ liệu sản phẩm hợp lệ.' });
    }

    const category = await Category.findByPk(cleanCategoryId);
    if (!category) {
      return res.status(404).json({ message: 'Danh mục không tồn tại.' });
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: description || '',
      price: Math.round(Number(price)),
      categoryId: cleanCategoryId,
      quantity: 0,
      sourceType,
      sourceConfig: { ...sourceConfig, storefront: storefrontFields(req.body?.storefront ?? sourceConfig.storefront) },
    });

    return res.status(201).json(product);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminUpdateProduct = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID sản phẩm không hợp lệ.' });

    const product = await Product.findByPk(id);
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

    const payload = {};
    if (req.body.name !== undefined) payload.name = String(req.body.name).trim();
    if (req.body.description !== undefined) payload.description = req.body.description;
    if (req.body.price !== undefined) payload.price = Math.round(Number(req.body.price) || 0);
    if (req.body.quantity !== undefined) payload.quantity = Math.max(0, Number(req.body.quantity) || 0);
    if (req.body.sourceType !== undefined || req.body.sourceConfig !== undefined) {
      payload.sourceType = parseSourceTypeFromBody(req.body || {}, product.sourceType);
      payload.sourceConfig = buildProductSourceConfig({
        sourceType: payload.sourceType,
        sourceConfig: req.body?.sourceConfig ?? product.sourceConfig,
      });
    }
    const previousStorefront = buildProductSourceConfig({ sourceType: product.sourceType, sourceConfig: product.sourceConfig }).storefront;
    if (req.body.storefront !== undefined) {
      payload.sourceConfig = {
        ...(payload.sourceConfig || buildProductSourceConfig({ sourceType: product.sourceType, sourceConfig: product.sourceConfig })),
        storefront: storefrontFields({ ...previousStorefront, ...req.body.storefront }),
      };
    } else if (payload.sourceConfig && previousStorefront) {
      payload.sourceConfig.storefront = previousStorefront;
    }
    if (req.body.category_id !== undefined || req.body.categoryId !== undefined) {
      payload.categoryId = toInt(req.body.category_id ?? req.body.categoryId);
    }

    if (payload.categoryId !== undefined) {
      const category = await Category.findByPk(payload.categoryId);
      if (!category) return res.status(404).json({ message: 'Danh mục không tồn tại.' });
    }

    await product.update(payload);
    return res.json(product);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminRefreshSupplierOrder = async (req, res) => {
  try {
    const order = await refreshSupplierFulfillmentByOrderId(req.params.id);
    return res.json(order);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetSmmServices = async (req, res) => {
  try {
    const items = await listSmmServices();
    return res.json({ items });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetSmmBalance = async (req, res) => {
  try {
    const balance = await getSmmBalance();
    return res.json(balance);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetCardProducts = async (req, res) => {
  try {
    const results = await Promise.allSettled([
      listCardProducts(),
      listTopupProducts(),
    ]);

    const cardItems = results[0].status === 'fulfilled' ? results[0].value : [];
    const topupItems = results[1].status === 'fulfilled' ? results[1].value : [];

    if (results[0].status === 'rejected') {
      console.error('[MARKETPLACE] Card products fetch failed:', results[0].reason?.message || results[0].reason);
    }
    if (results[1].status === 'rejected') {
      console.error('[MARKETPLACE] Topup products fetch failed:', results[1].reason?.message || results[1].reason);
    }

    const providerErrors = results
      .map((result, index) => {
        if (result.status !== 'rejected') return null;
        const reason = result.reason || {};
        return {
          provider: index === 0 ? 'card' : 'topup',
          status: reason.providerStatus || reason.status || null,
          message: reason.message || 'Khong the tai du lieu nha cung cap.',
        };
      })
      .filter(Boolean);

    return res.json({ 
      items: [...cardItems, ...topupItems],
      providerErrors,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetCardBalance = async (req, res) => {
  try {
    const balance = await getCardBalance();
    return res.json(balance);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminSyncSmmServices = async (req, res) => {
  try {
    const result = await syncSmmPanelServicesToCatalog(req.body || {});
    return res.json({
      message: 'Đã đồng bộ catalog từ SMM panel vào admin.',
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminSyncCardProducts = async (req, res) => {
  try {
    const result = await syncCardCatalogToMarketplace(req.body || {});
    return res.json({
      message: 'Đã đồng bộ catalog card vào admin.',
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminBatchRefreshSupplierOrders = async (req, res) => {
  try {
    const summary = await autoRefreshSupplierOrdersBatch({
      limit: req.body?.limit,
      minAgeMs: req.body?.minAgeMs,
    });
    return res.json({
      message: 'Đã quét hàng đợi supplier.',
      ...summary,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminDeleteProduct = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID sản phẩm không hợp lệ.' });

    const product = await Product.findByPk(id);
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

    await product.destroy();
    return res.json({ message: 'Đã xóa sản phẩm.' });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetStockItems = async (req, res) => {
  try {
    const { page, limit, status, productId } = req.query;
    const items = await getAdminStockItems({ page, limit, status, productId });
    return res.json(items);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminCreateStockItem = async (req, res) => {
  try {
    const { product_id: productIdRaw, productId, data, status, quantity } = req.body || {};
    const cleanProductId = toInt(productIdRaw ?? productId);
    const cleanData = String(data || '').trim();
    const rawQuantity = Number(quantity ?? 1);
    const cleanQuantity = Number.isFinite(rawQuantity) ? Math.max(1, Math.floor(rawQuantity)) : 1;

    if (!cleanProductId || !cleanData) {
      return res.status(400).json({ message: 'Thiếu dữ liệu kho hàng hợp lệ.' });
    }

    const product = await Product.findByPk(cleanProductId);
    if (!product) return res.status(404).json({ message: 'Sản phẩm không tồn tại.' });

    const finalStatus = status === 'sold' ? 'sold' : 'available';
    const dataLines = cleanData
      .split(/\r?\n/g)
      .map((line) => line.trim())
      .filter(Boolean);

    const normalizedDataList =
      dataLines.length > 1 ? dataLines : Array.from({ length: cleanQuantity }, () => cleanData);

    const createdItems = await sequelize.transaction(async (transaction) => {
      const items = await StockItem.bulkCreate(
        normalizedDataList.map((itemData) => ({
          productId: cleanProductId,
          data: itemData,
          status: finalStatus,
        })),
        { transaction },
      );

      if (finalStatus === 'available' && items.length > 0) {
        await Product.increment(
          { quantity: items.length },
          {
            where: { id: cleanProductId },
            transaction,
          },
        );
      }

      return items;
    });

    return res.status(201).json({
      message: `Đã thêm ${createdItems.length} mục vào kho hàng.`,
      createdCount: createdItems.length,
      items: createdItems,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminUpdateStockItem = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID stock item không hợp lệ.' });

    const item = await StockItem.findByPk(id);
    if (!item) return res.status(404).json({ message: 'Không tìm thấy stock item.' });

    const beforeStatus = item.status;
    const payload = {};
    if (req.body.data !== undefined) payload.data = String(req.body.data).trim();
    if (req.body.status !== undefined) payload.status = req.body.status === 'sold' ? 'sold' : 'available';

    if (req.body.product_id !== undefined || req.body.productId !== undefined) {
      const nextProductId = toInt(req.body.product_id ?? req.body.productId);
      if (!nextProductId) return res.status(400).json({ message: 'product_id không hợp lệ.' });
      const product = await Product.findByPk(nextProductId);
      if (!product) return res.status(404).json({ message: 'Sản phẩm không tồn tại.' });
      payload.productId = nextProductId;
    }

    await item.update(payload);

    if (beforeStatus !== item.status) {
      const product = await Product.findByPk(item.productId);
      if (product) {
        if (beforeStatus === 'sold' && item.status === 'available') {
          await product.increment('quantity', { by: 1 });
        } else if (beforeStatus === 'available' && item.status === 'sold') {
          if (Number(product.quantity) > 0) {
            await product.decrement('quantity', { by: 1 });
          }
        }
      }
    }

    return res.json(item);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminDeleteStockItem = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID stock item không hợp lệ.' });

    const item = await StockItem.findByPk(id);
    if (!item) return res.status(404).json({ message: 'Không tìm thấy stock item.' });

    if (item.status === 'available') {
      const product = await Product.findByPk(item.productId);
      if (product && Number(product.quantity) > 0) {
        await product.decrement('quantity', { by: 1 });
      }
    }

    await item.destroy();
    return res.json({ message: 'Đã xóa stock item.' });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetCategories = async (req, res) => {
  try {
    const categories = await getAdminCategories();
    return res.json(categories);
  } catch (error) {
    return handleError(res, error);
  }
};

const categoryDetails = async (body, category) => {
  const name = String(body?.name || '').trim();
  if (!name || name.length > 255) {
    throw Object.assign(new Error('Tên danh mục phải có từ 1 đến 255 ký tự.'), { status: 400 });
  }
  const storeSection = normalizeStoreSection(body?.storeSection ?? category?.storeSection);
  const publish = body?.publishToStorefront ?? Boolean(category?.storefrontSlug);
  if (typeof publish !== 'boolean') {
    throw Object.assign(new Error('Trạng thái hiển thị không hợp lệ.'), { status: 400 });
  }
  const storefrontSlug = publish ? category?.storefrontSlug || slugify(name) : null;
  if (publish && !storefrontSlug) {
    throw Object.assign(new Error('Tên danh mục hiển thị cần có chữ cái hoặc chữ số để tạo đường dẫn.'), { status: 400 });
  }
  const storefrontAreaId = body?.storefrontAreaId === undefined ? category?.storefrontAreaId ?? null : body.storefrontAreaId;
  if (storefrontAreaId !== null && (!/^[1-9]\d{0,19}$/.test(String(storefrontAreaId)) || !await StorefrontArea.findByPk(storefrontAreaId))) {
    throw Object.assign(new Error('Không tìm thấy khu bán hàng.'), { status: 400 });
  }
  return { name, storeSection, storefrontSlug, storefrontAreaId };
};

const handleCategoryError = (res, error) => error.name === 'SequelizeUniqueConstraintError'
  ? res.status(409).json({ message: 'Tên hoặc đường dẫn danh mục đã tồn tại.' })
  : handleError(res, error);

const adminCreateCategory = async (req, res) => {
  try {
    const category = await Category.create(await categoryDetails(req.body));
    return res.status(201).json(category);
  } catch (error) {
    return handleCategoryError(res, error);
  }
};

const adminUpdateCategory = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID danh mục không hợp lệ.' });
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục.' });

    await category.update(await categoryDetails(req.body, category));
    return res.json(category);
  } catch (error) {
    return handleCategoryError(res, error);
  }
};

const adminDeleteCategory = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID danh mục không hợp lệ.' });
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    await category.destroy();
    return res.json({ message: 'Đã xóa danh mục.' });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetStorefrontAreas = async (req, res) => {
  try {
    return res.json(await listStorefrontAreas());
  } catch (error) {
    return handleError(res, error);
  }
};

const adminSaveStorefrontArea = async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) return res.status(400).json({ message: 'Tên khu phải có từ 1 đến 100 ký tự.' });

    if (req.params.id) {
      const area = await StorefrontArea.findByPk(req.params.id);
      if (!area) return res.status(404).json({ message: 'Không tìm thấy khu bán hàng.' });
      await area.update({ name });
      return res.json(area);
    }

    const slug = slugify(name);
    if (!slug) return res.status(400).json({ message: 'Tên khu cần có chữ cái hoặc chữ số để tạo đường dẫn.' });
    return res.status(201).json(await StorefrontArea.create({ name, slug }));
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Tên hoặc đường dẫn khu bán hàng đã tồn tại.' });
    }
    return handleError(res, error);
  }
};

const adminDeleteStorefrontArea = async (req, res) => {
  try {
    const deleted = await StorefrontArea.destroy({ where: { id: req.params.id } });
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy khu bán hàng.' });
    return res.json({ message: 'Đã xóa khu bán hàng.' });
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ message: 'Hãy chuyển các danh mục con sang khu khác trước khi xóa.' });
    }
    return handleError(res, error);
  }
};

const adminGetOrders = async (req, res) => {
  try {
    const { page, limit, status, email, fulfillmentStatus, sourceType } = req.query;
    const orders = await getAdminOrders({
      status,
      email,
      fulfillmentStatus,
      sourceType,
      page,
      limit,
    });
    return res.json(orders);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminGetOrderById = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID đơn hàng không hợp lệ.' });
    const order = await Order.findByPk(id, {
      include: [
        { model: Product, as: 'product' },
        { model: StockItem, as: 'stockItem' },
      ],
    });
    if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    return res.json(order);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminCreateOrder = async (req, res) => {
  try {
    const { email, product_id: productIdRaw, productId } = req.body || {};
    const cleanProductId = toInt(productIdRaw ?? productId);
    if (!cleanProductId || !email) {
      return res.status(400).json({ message: 'Thiếu dữ liệu tạo đơn.' });
    }
    const result = await createOrderIntent({ email, productId: cleanProductId });
    return res.status(201).json(result.order);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminUpdateOrder = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID đơn hàng không hợp lệ.' });
    const order = await Order.findByPk(id);
    if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });

    const payload = {};
    if (req.body.email !== undefined) payload.email = String(req.body.email).trim().toLowerCase();
    if (req.body.status !== undefined) payload.status = req.body.status;
    if (req.body.fulfillmentStatus !== undefined) payload.fulfillmentStatus = req.body.fulfillmentStatus;
    if (req.body.payment_ref !== undefined) payload.payment_ref = String(req.body.payment_ref).trim();
    if (req.body.payment_txn_id !== undefined) payload.payment_txn_id = String(req.body.payment_txn_id).trim();
    await order.update(payload);
    return res.json(order);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminDeleteOrder = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID đơn hàng không hợp lệ.' });
    const order = await Order.findByPk(id);
    if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    await order.destroy();
    return res.json({ message: 'Đã xóa đơn hàng.' });
  } catch (error) {
    return handleError(res, error);
  }
};

const adminDeleteAllCardProducts = async (req, res) => {
  try {
    const { Op } = require('sequelize');
    
    // Fetch all products that MIGHT be cards
    const products = await Product.findAll({
      where: {
        sourceType: 'supplier_api'
      }
    });

    const cardProducts = products.filter(p => {
      try {
        const config = typeof p.sourceConfig === 'string' ? JSON.parse(p.sourceConfig) : (p.sourceConfig || {});
        const provider = String(config.cardProviderCode || config.providerCode || '').toLowerCase();
        const kind = String(config.supplierKind || '').toLowerCase();
        
        // Match card_partner provider or digital_code kind
        return provider === 'card_partner' || kind === 'digital_code';
      } catch (e) {
        return false;
      }
    });

    const ids = cardProducts.map(p => p.id);
    if (ids.length === 0) {
      return res.json({ 
        message: 'Không tìm thấy sản phẩm card nào đã đồng bộ để xóa.', 
        count: 0 
      });
    }

    const deletedCount = await Product.destroy({
      where: {
        id: { [Op.in]: ids }
      }
    });

    return res.json({ 
      message: `Đã xóa thành công ${deletedCount} sản phẩm card khỏi hệ thống.`, 
      count: deletedCount 
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const { syncTopupCatalogToMarketplace } = require('../services/marketplace-topup-sync.service');

const adminSyncTopupProducts = async (req, res) => {
  try {
    const result = await syncTopupCatalogToMarketplace(req.body);
    return res.json(result);
  } catch (error) {
    return handleError(res, error);
  }
};

const adminDeleteAllTopupProducts = async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const products = await Product.findAll({
      where: {
        sourceType: 'supplier_api',
      },
    });

    const topupProducts = products.filter((p) => {
      try {
        const config = typeof p.sourceConfig === 'string' ? JSON.parse(p.sourceConfig) : p.sourceConfig || {};
        return String(config.supplierKind || '').toLowerCase() === 'topup';
      } catch (e) {
        return false;
      }
    });

    const ids = topupProducts.map((p) => p.id);
    if (ids.length === 0) {
      return res.json({
        message: 'Không tìm thấy sản phẩm topup nào đã đồng bộ để xóa.',
        count: 0,
      });
    }

    const deletedCount = await Product.destroy({
      where: {
        id: { [Op.in]: ids },
      },
    });

    return res.json({
      message: `Đã xóa thành công ${deletedCount} sản phẩm topup khỏi hệ thống.`,
      count: deletedCount,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  publicGetCatalog,
  publicGetCatalogProduct,
  publicGetProducts,
  publicGetPaymentAccounts,
  publicGetSectionStatus,
  publicCreateOrder,
  publicGetOrderStatus,
  publicGetOrderSummary,
  publicGetOrderSSE,
  webhookSePay,
  adminLogin,
  adminGetSectionStatus,
  adminUpdateSectionStatus,
  adminGetProducts,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminGetStockItems,
  adminCreateStockItem,
  adminUpdateStockItem,
  adminDeleteStockItem,
  adminGetCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminGetStorefrontAreas,
  adminSaveStorefrontArea,
  adminDeleteStorefrontArea,
  adminGetOrders,
  adminGetOrderById,
  adminCreateOrder,
  adminUpdateOrder,
  adminDeleteOrder,
  adminRefreshSupplierOrder,
  adminGetSmmServices,
  adminGetSmmBalance,
  adminGetCardProducts,
  adminGetCardBalance,
  adminSyncSmmServices,
  adminSyncCardProducts,
  adminBatchRefreshSupplierOrders,
  adminDeleteAllCardProducts,
  adminSyncTopupProducts,
  adminDeleteAllTopupProducts,
};
