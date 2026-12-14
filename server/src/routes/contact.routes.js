const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { protect } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/require-admin.middleware');
const rateLimit = require('express-rate-limit');
const { verifyTurnstile } = require('../middleware/turnstile.middleware');
const { DataTypes } = require('sequelize');
const contactPrivacy = require('../../../shared/contact-privacy.json');

let contactSchema;
function ensureContactConsentColumn() {
  contactSchema ??= (async () => {
    const table = Message.getTableName();
    const schema = Message.sequelize.getQueryInterface();
    if (!(await schema.describeTable(table)).privacyConsent) {
      try {
        await schema.addColumn(table, 'privacyConsent', { type: DataTypes.JSON, allowNull: true });
      } catch (error) {
        if (error.original?.code !== 'ER_DUP_FIELDNAME') throw error;
      }
    }
  })().catch(error => {
    contactSchema = undefined;
    throw error;
  });
  return contactSchema;
}

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 giờ
  max: 5, // Tối đa 5 tin nhắn mỗi IP mỗi giờ
  keyGenerator: (req) => req.ip,
  validate: { default: false },
  message: { message: 'Bạn đã gửi quá nhiều tin nhắn. Vui lòng đợi 1 tiếng nữa nhé!' }
});

// Public: Submit contact form
router.post('/', contactLimiter, verifyTurnstile, async (req, res) => {
  try {
    const { name, email, message: content, privacyConsent } = req.body || {};
    if (!name || !email || !content) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ các trường bắt buộc.' });
    }
    if (privacyConsent?.accepted !== true || privacyConsent.version !== contactPrivacy.version) {
      return res.status(400).json({ message: 'Vui lòng tải lại trang và xác nhận đồng ý xử lý dữ liệu cho yêu cầu liên hệ.' });
    }
    await ensureContactConsentColumn();
    await Message.create({ name, email, message: content, privacyConsent: {
      version: contactPrivacy.version, purpose: contactPrivacy.purpose, notice: contactPrivacy.notice,
      acceptedAt: new Date().toISOString(),
    } });
    res.status(201).json({ message: 'Cảm ơn bạn! Tin nhắn đã được gửi tới Sơn.' });
  } catch (error) {
    if (error.name === 'SequelizeValidationError') return res.status(400).json({ message: 'Thông tin liên hệ chưa hợp lệ.' });
    console.error('[Contact] Cannot save message:', error.original?.code || error.name);
    return res.status(500).json({ message: 'Chưa gửi được tin nhắn. Vui lòng thử lại sau.' });
  }
});

// Admin: Get all messages
router.get('/', protect, requireAdmin, async (req, res) => {
  try {
    await ensureContactConsentColumn();
    const messages = await Message.findAll({ order: [['createdAt', 'DESC']] });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: Update message status (mark as read)
router.put('/:id', protect, requireAdmin, async (req, res) => {
  try {
    await ensureContactConsentColumn();
    const message = await Message.findByPk(req.params.id);
    if (!message) return res.status(404).json({ message: 'Message not found' });
    
    await message.update({ status: 'read' });
    res.json(message);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
