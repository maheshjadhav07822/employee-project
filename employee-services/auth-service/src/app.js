const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createService, HttpError, wrap } = require('./base');

module.exports = (pool) => createService(pool, (app) => {
  app.post('/api/auth/login', wrap(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      throw new HttpError(400, 'username and password are required');
    }
    const [rows] = await pool.execute('SELECT id, password_hash FROM users WHERE username = ?', [username]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      throw new HttpError(401, 'Invalid credentials');
    }
    const token = jwt.sign({ sub: String(rows[0].id) }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
  }));
});
