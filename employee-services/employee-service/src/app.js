const jwt = require('jsonwebtoken');
const { createService, HttpError, wrap } = require('./base');

function validate(b = {}) {
  const text = ['name', 'email', 'department'].map((f) => {
    if (typeof b[f] !== 'string' || !b[f].trim() || b[f].length > 100) throw new HttpError(400, `${f} is invalid`);
    return b[f].trim();
  });
  if (!/^\S+@\S+\.\S+$/.test(text[1])) throw new HttpError(400, 'email is invalid');
  if (typeof b.salary !== 'number' || b.salary < 0 || b.salary > 99999999) throw new HttpError(400, 'salary is invalid');
  return [...text, b.salary];
}

function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (e) {
    next(new HttpError(401, 'Login required'));
  }
}

module.exports = (pool) => createService(pool, (app) => {
  const find = async (id) => {
    const [rows] = await pool.execute('SELECT * FROM employees WHERE id = ?', [id]);
    if (!rows.length) throw new HttpError(404, 'Employee not found');
    return rows[0];
  };

  app.get('/api/employees', auth, wrap(async (req, res) => {
    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
    const [rows] = await pool.query('SELECT * FROM employees ORDER BY id LIMIT 20 OFFSET ?', [(page - 1) * 20]);
    res.json({ page, data: rows });
  }));
  app.get('/api/employees/:id', auth, wrap(async (req, res) => res.json(await find(req.params.id))));
  app.post('/api/employees', auth, wrap(async (req, res) => {
    const [r] = await pool.execute(
      'INSERT INTO employees (name, email, department, salary) VALUES (?, ?, ?, ?)', validate(req.body));
    res.status(201).json(await find(r.insertId));
  }));
  app.put('/api/employees/:id', auth, wrap(async (req, res) => {
    await pool.execute('UPDATE employees SET name=?, email=?, department=?, salary=? WHERE id=?',
      [...validate(req.body), req.params.id]);
    res.json(await find(req.params.id));
  }));
  app.delete('/api/employees/:id', auth, wrap(async (req, res) => {
    const [r] = await pool.execute('DELETE FROM employees WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Employee not found');
    res.status(204).end();
  }));
});
