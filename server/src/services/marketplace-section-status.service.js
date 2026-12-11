const Setting = require('../models/Setting');
const { normalizeSourceConfig } = require('./marketplace-fulfillment.service');

const SETTING_KEY = 'marketplace_section_status';
const settingWhere = { key: SETTING_KEY };
const areaKeyPattern = /^area:[1-9]\d{0,19}$/;
const maintenanceMessage = 'Khu này đang bảo trì. Vui lòng quay lại sau.';
const storefrontAreaStatusKey = (id) => `area:${id}`;

const SECTION_KEYS = Object.freeze({
  SERVICE: 'service',
  CARD: 'card',
  TOPUP: 'topup',
  CUSTOM: 'custom',
});

const DEFAULT_SECTION_STATUS = Object.freeze({
  [SECTION_KEYS.SERVICE]: {
    enabled: true,
    message: 'Khu dịch vụ số đang bảo trì. Vui lòng quay lại sau.',
  },
  [SECTION_KEYS.CARD]: {
    enabled: true,
    message: 'Khu card và mã số đang bảo trì. Vui lòng quay lại sau.',
  },
  [SECTION_KEYS.TOPUP]: {
    enabled: true,
    message: 'Khu topup dang bao tri. Vui long quay lai sau.',
  },
  [SECTION_KEYS.CUSTOM]: {
    enabled: true,
    message: 'Khu Account & key đang bảo trì. Vui lòng quay lại sau.',
  },
});

const normalizeSectionKey = (value) => {
  const clean = String(value || '').trim().toLowerCase();
  if (Object.values(SECTION_KEYS).includes(clean)) return clean;
  return SECTION_KEYS.SERVICE;
};

const parseSectionStatus = (value) => {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.error('[Marketplace] Cannot parse section status:', error.message);
    return {};
  }
};

const normalizeSectionStatus = (value, areas) => {
  const areaKeys = areas ? areas.map(area => storefrontAreaStatusKey(area.id)) : Object.keys(value).filter(key => areaKeyPattern.test(key));
  const defaults = [
    ...Object.entries(DEFAULT_SECTION_STATUS).map(([key, status]) => [key, status.message]),
    ...areaKeys.map(key => [key, maintenanceMessage]),
  ];
  return Object.fromEntries(defaults.map(([key, message]) => [key, {
    enabled: value[key]?.enabled !== false,
    message: String(value[key]?.message || '').trim() || message,
  }]));
};

const getMarketplaceSectionStatus = async (areas) => {
  const setting = await Setting.findOne({ where: settingWhere });
  return normalizeSectionStatus(parseSectionStatus(setting?.value), areas);
};

const saveMarketplaceSectionStatus = async (input, areas) => {
  const [entry] = await Setting.findOrCreate({ where: settingWhere, defaults: { value: '{}' } });
  return Setting.sequelize.transaction(async transaction => {
    const setting = await Setting.findByPk(entry.id, { transaction, lock: transaction.LOCK.UPDATE });
    const stored = parseSectionStatus(setting.value);
    const allowed = normalizeSectionStatus(stored, areas);
    const merged = Object.fromEntries(Object.entries(allowed).map(([key, status]) => [key, {
      ...status, ...input[key],
    }]));
    const nextStatus = normalizeSectionStatus(merged, areas);
    const value = JSON.stringify({ ...stored, ...nextStatus });
    if (setting.value !== value) await setting.update({ value }, { transaction });
    return nextStatus;
  });
};

const resolveSectionKeyForProduct = (product) => {
  const sourceType = String(product?.sourceType || '').trim().toLowerCase();
  const sourceConfig = normalizeSourceConfig(product?.sourceConfig);
  const supplierKind = String(sourceConfig?.supplierKind || '').trim().toLowerCase();

  if (sourceType === 'supplier_api' && supplierKind === 'digital_code') {
    return SECTION_KEYS.CARD;
  }

  if (sourceType === 'supplier_api' && supplierKind === 'topup') {
    return SECTION_KEYS.TOPUP;
  }

  if (sourceType === 'supplier_api') {
    return SECTION_KEYS.SERVICE;
  }

  return SECTION_KEYS.CUSTOM;
};

const resolveProductMaintenance = (sections, sourceKey, areaId) => {
  const areaKey = storefrontAreaStatusKey(areaId);
  const key = areaId && sections[areaKey]?.enabled === false ? areaKey : sourceKey;
  const section = sections[key];
  return section?.enabled === false ? { key, message: section.message || maintenanceMessage } : null;
};

const assertMarketplaceSectionOpenForProduct = async (product) => {
  const sections = await getMarketplaceSectionStatus();
  const maintenance = resolveProductMaintenance(sections, resolveSectionKeyForProduct(product), product.category?.storefrontAreaId);
  if (maintenance) {
    const error = new Error(maintenance.message);
    error.status = 503;
    error.sectionKey = maintenance.key;
    throw error;
  }
};

module.exports = {
  SECTION_KEYS,
  DEFAULT_SECTION_STATUS,
  normalizeSectionKey,
  getMarketplaceSectionStatus,
  saveMarketplaceSectionStatus,
  storefrontAreaStatusKey,
  resolveProductMaintenance,
  resolveSectionKeyForProduct,
  assertMarketplaceSectionOpenForProduct,
};
