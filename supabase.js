// ====== Koneksi dan fungsi Supabase ======
// Butuh: library Supabase (CDN) dan config.js dimuat lebih dulu.
const db = (window.supabase && CONFIG.SUPABASE_URL)
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY)
  : null;

// ---- Autentikasi ----
const signIn = (email, password) => db.auth.signInWithPassword({ email, password });
const signUp = (email, password) => db.auth.signUp({ email, password });
const signOut = () => db.auth.signOut();

async function getCurrentUser() {
  const { data } = await db.auth.getSession();
  return data.session?.user || null;
}

function onAuthChange(callback) {
  return db.auth.onAuthStateChange((_event, session) => callback(session?.user || null));
}

// ---- Produk ----
async function fetchProducts() {
  const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("id");
  if (error) throw error;
  return data;
}

// ---- Pesanan ----
// items: [{ product_id, size, qty, price }]. Mengembalikan id pesanan.
async function createOrder(total, items) {
  const { data: order, error } = await db
    .from("orders")
    .insert({ total })
    .select("id")
    .single();
  if (error) throw error;

  const rows = items.map(item => ({ order_id: order.id, ...item }));
  const { error: itemsError } = await db.from("order_items").insert(rows);
  if (itemsError) throw itemsError;

  return order.id;
}