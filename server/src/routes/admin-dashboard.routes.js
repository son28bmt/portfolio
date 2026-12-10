const express = require('express');
const { Op, col, fn } = require('sequelize');
const { sequelize } = require('../config/db');
const { protect } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/require-admin.middleware');
const { Project, Blog, Message, Donation, Order, WalletTopup } = require('../models');

const router = express.Router();

const toNumber = (value) => {
  const num = Number(value || 0);
  return Number.isFinite(num) ? num : 0;
};

const getPaidQrOrders = async () => {
  const where = { status: 'paid' };
  const orderColumns = await sequelize.getQueryInterface().describeTable('orders').catch(() => null);
  if (orderColumns?.payment_method) {
    where[Op.or] = [{ paymentMethod: 'qr' }, { paymentMethod: null }];
  }
  return where;
};

router.use(protect);
router.use(requireAdmin);

router.get('/summary', async (req, res) => {
  try {
    const orderWhere = await getPaidQrOrders();

    const [
      projects,
      blogs,
      messages,
      unreadMessages,
      recentMessages,
      donateReceived,
      walletReceived,
      orderReceived,
      paidDonateCount,
      paidTopupCount,
      paidOrderCount,
    ] = await Promise.all([
      Project.count(),
      Blog.count(),
      Message.count(),
      Message.count({ where: { status: 'unread' } }),
      Message.findAll({
        order: [['createdAt', 'DESC']],
        limit: 5,
        attributes: ['id', 'name', 'email', 'message', 'status', 'createdAt'],
      }),
      Donation.sum('amount', { where: { status: 'paid' } }),
      WalletTopup.sum('amount', { where: { status: 'paid' } }),
      Order.sum('amount', { where: orderWhere }),
      Donation.count({ where: { status: 'paid' } }),
      WalletTopup.count({ where: { status: 'paid' } }),
      Order.count({ where: orderWhere }),
    ]);

    const finance = {
      donateReceived: toNumber(donateReceived),
      walletReceived: toNumber(walletReceived),
      orderReceived: toNumber(orderReceived),
      paidDonateCount: toNumber(paidDonateCount),
      paidTopupCount: toNumber(paidTopupCount),
      paidOrderCount: toNumber(paidOrderCount),
    };

    return res.json({
      stats: {
        projects: toNumber(projects),
        blogs: toNumber(blogs),
        messages: toNumber(messages),
        unreadMessages: toNumber(unreadMessages),
      },
      finance: {
        ...finance,
        totalReceived:
          finance.donateReceived + finance.walletReceived + finance.orderReceived,
      },
      recentMessages,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      message: error.message || 'Không thể tải dữ liệu dashboard.',
    });
  }
});

const dayMs = 24 * 60 * 60 * 1000;
const vietnamOffsetMs = 7 * 60 * 60 * 1000;

router.get('/cashflow', async (req, res) => {
  const period = req.query.days ?? '7';
  if (!['7', '30'].includes(period)) {
    return res.status(400).json({ message: 'Chỉ hỗ trợ kỳ 7 hoặc 30 ngày.' });
  }
  const days = Number(period);

  try {
    const now = new Date();
    const today = Math.floor((now.getTime() + vietnamOffsetMs) / dayMs) * dayMs;
    const firstDay = today - (days - 1) * dayMs;
    const firstPayment = new Date(firstDay - vietnamOffsetMs);
    const sources = [
      { key: 'orders', model: Order, dateField: 'paid_at', where: await getPaidQrOrders() },
      { key: 'wallet', model: WalletTopup, dateField: 'paidAt', where: { status: 'paid' } },
      { key: 'donate', model: Donation, dateField: 'paidAt', where: { status: 'paid' } },
    ];
    const report = Array.from({ length: days }, (_, index) => ({
      date: new Date(firstDay + index * dayMs).toISOString().slice(0, 10),
      orders: 0,
      wallet: 0,
      donate: 0,
      transactions: 0,
    }));
    const byDate = new Map(report.map((day) => [day.date, day]));

    const dailyTotals = await Promise.all(sources.map(({ model, dateField, where }) => {
      const paymentColumn = model.rawAttributes[dateField].field;
      const paymentDay = fn('DATE_FORMAT', fn('CONVERT_TZ', col(paymentColumn), '+00:00', '+07:00'), '%Y-%m-%d');
      return model.findAll({
        attributes: [[paymentDay, 'day'], [fn('SUM', col('amount')), 'amount'], [fn('COUNT', col('id')), 'count']],
        where: { ...where, [dateField]: { [Op.between]: [firstPayment, now] } },
        group: [paymentDay],
        raw: true,
      });
    }));

    dailyTotals.forEach((rows, index) => {
      for (const { day, amount, count } of rows) {
        const entry = byDate.get(day);
        if (!entry) continue;
        entry[sources[index].key] = toNumber(amount);
        entry.transactions += toNumber(count);
      }
    });

    return res.json({ days: report });
  } catch (error) {
    console.error('[Admin dashboard] Cannot load cash flow:', error.message);
    return res.status(500).json({ message: 'Không thể tải dòng tiền theo ngày.' });
  }
});

module.exports = router;
