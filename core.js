export function generateId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9);
}

export function validateJar(jar) {
  const errors = {};
  const name = jar?.name != null ? String(jar.name).trim() : '';
  if (!name) errors.name = 'Name is required';
  const target = Number(jar?.target);
  if (jar?.target == null || jar?.target === '' || !Number.isFinite(target) || target <= 0) {
    errors.target = 'Target must be a positive number';
  }
  return { valid: !Object.keys(errors).length, errors };
}

export function validateDeposit(deposit) {
  const errors = {};
  const amount = Number(deposit?.amount);
  if (deposit?.amount == null || deposit?.amount === '' || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be a positive number';
  }
  return { valid: !Object.keys(errors).length, errors };
}

export function calculateSavedAmount(deposits = []) {
  if (!Array.isArray(deposits)) return 0;
  const total = deposits.reduce((sum, dep) => {
    const amt = Number(dep?.amount);
    return Number.isFinite(amt) && amt > 0 ? sum + amt : sum;
  }, 0);
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

export function calculateProgressPercent(savedAmount, targetAmount) {
  const saved = Number(savedAmount), target = Number(targetAmount);
  if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((saved / target) * 100)));
}

export function deriveStatus(savedAmount, targetAmount) {
  const saved = Number(savedAmount) || 0, target = Number(targetAmount) || 0;
  if (saved === 0) return "Not Started";
  if (saved > 0 && saved < target) return "In Progress";
  return "Reached 🎉";
}

export function truncateHistory(deposits = [], limit = 5) {
  if (!Array.isArray(deposits)) return [];
  return [...deposits].sort((a, b) => new Date(b?.date || b?.createdAt || 0) - new Date(a?.date || a?.createdAt || 0)).slice(0, limit);
}

export function normalizePersistedData(rawData) {
  let parsed = rawData;
  if (typeof rawData === 'string') {
    try { parsed = JSON.parse(rawData); } catch { return { jars: [] }; }
  }
  if (!parsed || typeof parsed !== 'object') return { jars: [] };
  const jarsList = Array.isArray(parsed.jars) ? parsed.jars : [];
  const jars = jarsList
    .filter(j => j && typeof j === 'object' && j.id && validateJar(j).valid)
    .map(j => ({
      id: String(j.id),
      name: String(j.name).trim(),
      target: Number(j.target),
      emoji: j.emoji ? String(j.emoji) : '🫙',
      deposits: (Array.isArray(j.deposits) ? j.deposits : [])
        .filter(d => d && typeof d === 'object' && d.id && validateDeposit(d).valid)
        .map(d => ({
          id: String(d.id),
          amount: Number(d.amount),
          note: d.note ? String(d.note) : '',
          date: d.date ? String(d.date) : (d.createdAt ? String(d.createdAt) : new Date().toISOString())
        }))
    }));
  return { jars };
}
