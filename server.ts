import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  clearAllTransactions,
  createTransaction,
  deleteBudget,
  deleteTransaction,
  getSettings,
  getStorageMode,
  initDatabase,
  listBudgets,
  listTransactions,
  updateSettings,
  updateTransaction,
  upsertBudget,
} from './server/store.ts';
import {
  escapeCsvCell,
  sanitizeString,
  validateBudgetInput,
  validateSettingsInput,
  validateTransactionInput,
} from './server/validation.ts';

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: getStorageMode() });
  });

  app.get('/api/transactions', async (req, res) => {
    try {
      const type = sanitizeString(req.query.type, 20) ?? undefined;
      const category = sanitizeString(req.query.category, 50) ?? undefined;
      const currency = sanitizeString(req.query.currency, 10) ?? undefined;
      const month = sanitizeString(req.query.month, 7) ?? undefined;
      const search = sanitizeString(req.query.search, 80) ?? undefined;
      const transactions = await listTransactions({
        type,
        category,
        currency,
        month,
        search,
      });
      res.json({ transactions });
    } catch {
      res.status(500).json({ error: 'មិនអាចទាញយកទិន្នន័យប្រតិបត្តិការបានទេ។' });
    }
  });

  app.post('/api/transactions', async (req, res) => {
    try {
      const validation = validateTransactionInput(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }
      const transaction = await createTransaction(validation.data);
      res.status(201).json({ transaction });
    } catch {
      res.status(500).json({ error: 'មិនអាចរក្សាទុកប្រតិបត្តិការបានទេ។' });
    }
  });

  app.put('/api/transactions/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 64);
      if (!id) {
        res.status(400).json({ error: 'លេខសម្គាល់មិនត្រឹមត្រូវ។' });
        return;
      }
      const validation = validateTransactionInput(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }
      const transaction = await updateTransaction(id, validation.data);
      if (!transaction) {
        res.status(404).json({ error: 'រកមិនឃើញប្រតិបត្តិការនេះទេ។' });
        return;
      }
      res.json({ transaction });
    } catch {
      res.status(500).json({ error: 'មិនអាចកែប្រែប្រតិបត្តិការបានទេ។' });
    }
  });

  app.delete('/api/transactions/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 64);
      if (!id) {
        res.status(400).json({ error: 'លេខសម្គាល់មិនត្រឹមត្រូវ។' });
        return;
      }
      const deleted = await deleteTransaction(id);
      if (!deleted) {
        res.status(404).json({ error: 'រកមិនឃើញប្រតិបត្តិការនេះទេ។' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'មិនអាចលុបប្រតិបត្តិការបានទេ។' });
    }
  });

  app.delete('/api/transactions', async (_req, res) => {
    try {
      await clearAllTransactions();
      res.json({ cleared: true });
    } catch {
      res.status(500).json({ error: 'មិនអាចសម្អាតទិន្នន័យបានទេ។' });
    }
  });

  app.get('/api/budgets', async (req, res) => {
    try {
      const month = sanitizeString(req.query.month, 7) ?? undefined;
      const budgets = await listBudgets(month);
      res.json({ budgets });
    } catch {
      res.status(500).json({ error: 'មិនអាចទាញយកទិន្នន័យថវិកាបានទេ។' });
    }
  });

  app.put('/api/budgets', async (req, res) => {
    try {
      const validation = validateBudgetInput(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }
      const budget = await upsertBudget(validation.data);
      res.json({ budget });
    } catch {
      res.status(500).json({ error: 'មិនអាចរក្សាទុកថវិកាបានទេ។' });
    }
  });

  app.delete('/api/budgets/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 64);
      if (!id) {
        res.status(400).json({ error: 'លេខសម្គាល់មិនត្រឹមត្រូវ។' });
        return;
      }
      const deleted = await deleteBudget(id);
      if (!deleted) {
        res.status(404).json({ error: 'រកមិនឃើញថវិកានេះទេ។' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'មិនអាចលុបថវិកាបានទេ។' });
    }
  });

  app.get('/api/settings', async (_req, res) => {
    try {
      const settings = await getSettings();
      res.json({ settings, storage: getStorageMode() });
    } catch {
      res.status(500).json({ error: 'មិនអាចទាញយកការកំណត់បានទេ។' });
    }
  });

  app.put('/api/settings', async (req, res) => {
    try {
      const validation = validateSettingsInput(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }
      const settings = await updateSettings(validation.data);
      res.json({ settings });
    } catch {
      res.status(500).json({ error: 'មិនអាចរក្សាទុកការកំណត់បានទេ។' });
    }
  });

  app.get('/api/export/csv', async (req, res) => {
    try {
      const month = sanitizeString(req.query.month, 7) ?? undefined;
      const type = sanitizeString(req.query.type, 20) ?? undefined;
      const transactions = await listTransactions({ month, type });
      const header = [
        'Date',
        'Type',
        'Title',
        'Category',
        'Amount',
        'Currency',
        'PaymentMethod',
        'Note',
      ].join(',');

      const rows = transactions.map((tx) =>
        [
          escapeCsvCell(tx.date),
          escapeCsvCell(tx.type === 'income' ? 'ចំណូល' : 'ចំណាយ'),
          escapeCsvCell(tx.title),
          escapeCsvCell(tx.category),
          escapeCsvCell(tx.amount),
          escapeCsvCell(tx.currency),
          escapeCsvCell(tx.paymentMethod),
          escapeCsvCell(tx.note),
        ].join(',')
      );

      const csvContent = '\uFEFF' + [header, ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="raksa-ledger-${month || 'all'}.csv"`
      );
      res.send(csvContent);
    } catch {
      res.status(500).json({ error: 'មិនអាចនាំចេញឯកសារ CSV បានទេ។' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
