import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';

declare global {
  namespace Express {
    interface Request { user: any }
  }
}

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: true, credentials: true } });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 60_000, limit: 300 }));

const users = [
  { id: 'u1', name: 'Aarav Mehta', email: 'student@campuscircle.demo', password: bcrypt.hashSync('student123', 8), role: 'STUDENT', college: 'BVRIT Hyderabad' },
  { id: 'u2', name: 'Meera Rao', email: 'meera@campuscircle.demo', password: bcrypt.hashSync('student123', 8), role: 'STUDENT', college: 'BVRIT Hyderabad' },
  { id: 'u3', name: 'Campus Kitchen', email: 'restaurant@campuscircle.demo', password: bcrypt.hashSync('restaurant123', 8), role: 'RESTAURANT', college: 'Partner' },
  { id: 'u4', name: 'Campus Circle Admin', email: 'admin@campuscircle.demo', password: bcrypt.hashSync('admin123', 8), role: 'ADMIN', college: 'Campus Circle' },
];

const restaurants = [
  { id: 'r1', name: 'Dum & Done', cuisine: 'Biryani', rating: 4.7, deliveryMinutes: 25, price: '₹₹', image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=900&auto=format', offer: 'Free delivery on ₹499+', veg: false },
  { id: 'r2', name: 'Campus Crust', cuisine: 'Pizza', rating: 4.6, deliveryMinutes: 30, price: '₹₹', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900&auto=format', offer: '2 medium pizzas, save 15%', veg: true },
  { id: 'r3', name: 'The Burger Barn', cuisine: 'Burgers', rating: 4.5, deliveryMinutes: 20, price: '₹', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format', offer: 'Circle combo under ₹299', veg: true },
  { id: 'r4', name: 'Tiffin Tides', cuisine: 'South Indian', rating: 4.8, deliveryMinutes: 18, price: '₹', image: 'https://images.unsplash.com/photo-1630409346824-4f0e7b080087?w=900&auto=format', offer: 'Breakfast group deal', veg: true },
  { id: 'r5', name: 'Wok & Roll', cuisine: 'Asian', rating: 4.4, deliveryMinutes: 28, price: '₹₹', image: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=900&auto=format', offer: 'Add sides for ₹99', veg: true },
  { id: 'r6', name: 'Nizam Nights', cuisine: 'North Indian', rating: 4.6, deliveryMinutes: 32, price: '₹₹', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format', offer: '3-person feast', veg: false },
  { id: 'r7', name: 'Frost & Foam', cuisine: 'Beverages', rating: 4.3, deliveryMinutes: 15, price: '₹', image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=900&auto=format', offer: 'Buy 3, get 10% off', veg: true },
  { id: 'r8', name: 'Sweet Theory', cuisine: 'Desserts', rating: 4.7, deliveryMinutes: 22, price: '₹₹', image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=900&auto=format', offer: 'Dessert combo', veg: true },
];

const menuItems: Record<string, any[]> = {};
for (const r of restaurants) {
  const names = r.cuisine === 'Biryani' ? ['Chicken Dum Biryani','Paneer Tikka Biryani','Mirchi Ka Salan','Double Ka Meetha'] : r.cuisine === 'Pizza' ? ['Margherita','Farmhouse','Paneer Peri Peri','Garlic Bread'] : r.cuisine === 'Burgers' ? ['Classic Veg Burger','Smoky Paneer Burger','Peri Peri Fries','Cold Coffee'] : r.cuisine === 'South Indian' ? ['Masala Dosa','Idli Sambar','Pesarattu','Filter Coffee'] : r.cuisine === 'North Indian' ? ['Paneer Butter Masala','Chicken Curry','Butter Naan','Jeera Rice'] : r.cuisine === 'Asian' ? ['Hakka Noodles','Manchurian','Spring Rolls','Mango Iced Tea'] : r.cuisine === 'Beverages' ? ['Cold Coffee','Mango Shake','Mint Mojito','Fresh Lime'] : ['Choco Brownie','Cheesecake','Cookie Sundae','Berry Waffle'];
  menuItems[r.id] = names.map((name, i) => ({ id: `${r.id}-m${i}`, restaurantId: r.id, name, description: i % 2 ? 'Fresh, flavourful and portioned for sharing' : 'Campus favourite, freshly prepared', price: [189,249,149,99][i], veg: i !== 0 || r.cuisine !== 'Biryani', category: i < 2 ? 'Popular' : 'Sides', image: r.image, available: true }));
}

const dataFile = path.join(process.cwd(), 'campus-circle-state.json');
let persisted: any = {};
try { persisted = JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch {}
const rooms: any[] = persisted.rooms || [{ id: 'room-demo', code: 'NXT240', name: 'BVRIT Late Lunch', restaurantId: 'r1', hostId: 'u1', status: 'OPEN', budget: 900, participants: [{ id: 'u1', name: 'Aarav Mehta' }], cart: [] }];
const orders: any[] = persisted.orders || [{ id: 'CC-10428', roomId: 'room-demo', restaurantId: 'r1', status: 'Preparing food', total: 927, participants: 3, createdAt: new Date().toISOString() }];
function persistState() { fs.writeFileSync(dataFile, JSON.stringify({ rooms, orders }, null, 2)); }

function signToken(user: any) { return jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '12h' }); }
function auth(req: any, res: any, next: any) { const token = req.headers.authorization?.replace('Bearer ', ''); if (!token) return res.status(401).json({ error: 'Authentication required' }); try { req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret'); next(); } catch { res.status(401).json({ error: 'Invalid or expired session' }); } }
function requireRole(...roles: string[]) { return (req: any, res: any, next: any) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Forbidden for this role' }); }

app.get('/api/health', (_req, res) => res.json({ status: 'ok', demo: true }));
app.post('/api/auth/login', (req, res) => { const schema = z.object({ email: z.string().email(), password: z.string().min(6) }); const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Invalid login details' }); const user = users.find(u => u.email === parsed.data.email && bcrypt.compareSync(parsed.data.password, u.password)); if (!user) return res.status(401).json({ error: 'Demo account or password is incorrect' }); const { password, ...publicUser } = user; res.json({ token: signToken(user), user: publicUser }); });
app.post('/api/auth/signup', (req, res) => { const schema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), college: z.string().min(2) }); const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message }); const exists = users.some(u => u.email === parsed.data.email); if (exists) return res.status(409).json({ error: 'Email already registered in this demo' }); const user = { id: `u${users.length + 1}`, ...parsed.data, password: bcrypt.hashSync(parsed.data.password, 8), role: 'STUDENT' }; users.push(user); const { password, ...publicUser } = user; res.status(201).json({ token: signToken(user), user: publicUser }); });
app.get('/api/restaurants', (_req, res) => res.json(restaurants));
app.get('/api/restaurants/:id/menu', (req, res) => { const restaurant = restaurants.find(r => r.id === req.params.id); if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' }); res.json({ restaurant, items: menuItems[req.params.id] || [] }); });

app.post('/api/rooms', auth, requireRole('STUDENT'), (req, res) => { const schema = z.object({ name: z.string().min(2), restaurantId: z.string(), budget: z.number().optional() }); const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Check group name and restaurant' }); const code = Math.random().toString(36).slice(2, 8).toUpperCase(); const room = { id: `room-${code}`, code, ...parsed.data, hostId: req.user.id, status: 'OPEN', participants: [{ id: req.user.id, name: req.user.name }], cart: [] }; rooms.push(room); persistState(); io.emit('room-created', room); res.status(201).json(room); });
app.get('/api/rooms/:code', (req, res) => { const room = rooms.find(r => r.code === req.params.code.toUpperCase() || r.id === req.params.code); if (!room) return res.status(404).json({ error: 'Room not found. Check the invitation code.' }); res.json(room); });
app.post('/api/rooms/:code/join', auth, requireRole('STUDENT'), (req, res) => { const room = rooms.find(r => r.code === req.params.code.toUpperCase() || r.id === req.params.code); if (!room) return res.status(404).json({ error: 'Room not found' }); if (!room.participants.some((p: any) => p.id === req.user.id)) room.participants.push({ id: req.user.id, name: req.user.name }); persistState(); io.to(room.id).emit('room-updated', room); io.to(room.code).emit('room-updated', room); res.json(room); });
app.post('/api/rooms/:code/cart', auth, requireRole('STUDENT'), (req, res) => { const room = rooms.find(r => r.code === req.params.code.toUpperCase() || r.id === req.params.code); if (!room) return res.status(404).json({ error: 'Room not found' }); const schema = z.object({ itemId: z.string(), quantity: z.number().int().min(0).max(20) }); const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Invalid cart item' }); const menuItem = (menuItems[room.restaurantId] || []).find((item: any) => item.id === parsed.data.itemId);
 if (!menuItem || menuItem.available === false) return res.status(400).json({ error: 'Menu item is unavailable or invalid for this restaurant' });
 const existing = room.cart.find((c: any) => c.userId === req.user.id && c.itemId === parsed.data.itemId); if (parsed.data.quantity === 0) room.cart = room.cart.filter((c: any) => !(c.userId === req.user.id && c.itemId === parsed.data.itemId)); else if (existing) existing.quantity = parsed.data.quantity; else room.cart.push({ userId: req.user.id, name: req.user.name, ...parsed.data }); persistState(); io.to(room.id).emit('cart-updated', room); io.to(room.code).emit('cart-updated', room); res.json(room); });
app.post('/api/rooms/:code/checkout', auth, requireRole('STUDENT'), (req, res) => { const room = rooms.find(r => r.code === req.params.code.toUpperCase() || r.id === req.params.code); if (!room) return res.status(404).json({ error: 'Room not found' }); if (!room.cart.length) return res.status(400).json({ error: 'Add at least one item before checkout' });
 const modeParsed = z.enum(['Individual split', 'Equal split', 'Host pays']).safeParse(req.body.paymentMode || 'Individual split');
 if (!modeParsed.success) return res.status(400).json({ error: 'Invalid payment split mode' });
 if (req.body.simulateFailure === true) return res.status(402).json({ error: 'Simulated payment failed. No payment was collected.' });
 let subtotal = 0; for (const c of room.cart) for (const i of menuItems[room.restaurantId] || []) if (i.id === c.itemId) subtotal += i.price * c.quantity; const total = subtotal + 49 - (subtotal >= 499 ? 50 : 0); const count = room.participants.length || 1;
 let splits: any[];
 if (modeParsed.data === 'Host pays') {
   splits = room.participants.map((participant: any) => ({ userId: participant.id, name: participant.name, amount: participant.id === room.hostId ? total : 0, status: 'PAID_SIMULATED' }));
 } else if (modeParsed.data === 'Equal split') {
   const equalBase = Math.floor(total / count);
   splits = room.participants.map((participant: any, index: number) => ({ userId: participant.id, name: participant.name, amount: index === 0 ? equalBase + (total - equalBase * count) : equalBase, status: 'PAID_SIMULATED' }));
 } else {
   const commonCharge = 49 - (subtotal >= 499 ? 50 : 0);
   const commonBase = Math.floor(commonCharge / count);
   const commonRemainder = commonCharge - commonBase * count;
   const individualAmounts = room.participants.map((participant: any, index: number) => {
     const itemSubtotal = room.cart.filter((cartItem: any) => cartItem.userId === participant.id).reduce((sum: number, cartItem: any) => { const menuItem = (menuItems[room.restaurantId] || []).find((item: any) => item.id === cartItem.itemId); return sum + (menuItem?.price || 0) * cartItem.quantity; }, 0);
     return itemSubtotal + commonBase + (index < commonRemainder ? 1 : 0);
   });
   splits = room.participants.map((participant: any, index: number) => ({ userId: participant.id, name: participant.name, amount: individualAmounts[index], status: 'PAID_SIMULATED' }));
 }
 const order = { id: `CC-${10429 + orders.length}`, roomId: room.id, restaurantId: room.restaurantId, status: 'Order placed', total, participants: room.participants.length, createdAt: new Date().toISOString(), paymentMode: modeParsed.data, splits, simulated: true }; orders.unshift(order); room.status = 'CHECKED_OUT'; persistState(); io.emit('order-updated', order); res.status(201).json(order); });
app.post('/api/orders/:id/status', auth, requireRole('RESTAURANT', 'ADMIN'), (req, res) => { const order = orders.find(o => o.id === req.params.id); if (!order) return res.status(404).json({ error: 'Order not found' }); const allowed = ['Restaurant accepted','Preparing food','Ready for pickup','Out for delivery','Delivered','Rejected']; const index = allowed.indexOf(req.body.status); if (index < 0) return res.status(400).json({ error: 'Invalid status' }); order.status = req.body.status; persistState(); io.emit('order-updated', order); res.json(order); });
app.get('/api/orders', auth, (req, res) => res.json(req.user.role === 'STUDENT' ? orders.filter((order: any) => !order.roomId || rooms.find((room: any) => room.id === order.roomId)?.participants?.some((participant: any) => participant.id === req.user.id)) : orders));
app.get('/api/analytics/export', auth, requireRole('ADMIN'), (_req, res) => { const actualOrders = orders.filter((order: any) => order.status !== 'Rejected'); const rows = ['orderId,restaurantId,status,total,participants,paymentMode,createdAt', ...actualOrders.map((order: any) => [order.id, order.restaurantId, `"${order.status}"`, order.total, order.participants, `"${order.paymentMode || ''}"`, order.createdAt].join(','))]; res.setHeader('Content-Type','text/csv'); res.send(rows.join('\n')); });
app.get('/api/analytics', auth, requireRole('ADMIN'), (_req, res) => { const actualOrders = orders.filter((order: any) => order.status !== 'Rejected'); const groupOrders = actualOrders.filter((order: any) => order.participants > 1); const gmv = actualOrders.reduce((sum: number, order: any) => sum + order.total, 0); const groupParticipants = groupOrders.reduce((sum: number, order: any) => sum + (order.participants || 0), 0); res.json({ students: users.filter((user: any) => user.role === 'STUDENT').length, activeUsers: users.filter((user: any) => user.role === 'STUDENT').length, orders: actualOrders.length, groupOrders: groupOrders.length, individualOrders: actualOrders.length - groupOrders.length, gmv, restaurants: restaurants.length, avgOrder: actualOrders.length ? Math.round(gmv / actualOrders.length) : 0, repeatRate: actualOrders.length ? Math.round((groupOrders.length / actualOrders.length) * 100) : 0, avgGroupSize: groupOrders.length ? Number((groupParticipants / groupOrders.length).toFixed(1)) : 0, demo: true, databaseDriven: true }); });

app.patch('/api/restaurants/:id/menu/:itemId', auth, requireRole('RESTAURANT', 'ADMIN'), (req, res) => { const items = menuItems[req.params.id]; if (!items) return res.status(404).json({ error: 'Restaurant not found' }); const item = items.find((entry: any) => entry.id === req.params.itemId); if (!item) return res.status(404).json({ error: 'Menu item not found' }); const patch = z.object({ price: z.number().int().positive().optional(), available: z.boolean().optional(), name: z.string().min(2).optional() }).safeParse(req.body); if (!patch.success) return res.status(400).json({ error: 'Invalid menu update' }); Object.assign(item, patch.data); persistState(); res.json(item); });

let surveyResponses: any[] = [];
app.post('/api/research/import', auth, requireRole('ADMIN'), (req, res) => { const schema = z.object({ csv: z.string().min(1) }); const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'CSV content is required' }); const lines = parsed.data.csv.replace(/\r/g, '').split('\n').filter(Boolean); if (lines.length < 2) return res.status(400).json({ error: 'CSV must include a header and at least one response' }); const headers = lines.shift()?.split(',').map((value: string) => value.trim()) || []; surveyResponses = lines.map((line: string) => { const values = line.split(',').map((value: string) => value.trim()); return Object.fromEntries(headers.map((header: string, index: number) => [header, values[index] || ''])); }); persistState(); res.status(201).json({ count: surveyResponses.length, imported: true, demo: false, surveyResponses }); });
app.get('/api/research/responses', auth, requireRole('ADMIN'), (_req, res) => res.json({ count: surveyResponses.length, responses: surveyResponses, demo: false }));

io.on('connection', socket => { socket.on('join-room', (roomId: string) => { socket.join(roomId); const room = rooms.find((item: any) => item.id === roomId || item.code === roomId); if (room) socket.join(room.id); }); socket.on('disconnect', () => {}); });

const port = Number(process.env.PORT || 4000);
httpServer.listen(port, () => console.log(`Campus Circle API listening on http://localhost:${port}`));
