async function checkout() {
  if (cart.length === 0) {
    return showToast("Keranjang masih kosong");
  }

  if (!db) {
    return showToast("Koneksi Supabase gagal");
  }

  if (!currentUser) {
    toggleCart(false);
    openAuth("login");
    return showToast("Masuk dulu untuk memesan");
  }

  const customerName = document.getElementById("customerName").value.trim();
  const customerPhone = document.getElementById("customerPhone").value.trim();
  const customerAddress = document.getElementById("customerAddress").value.trim();

  if (!customerName || !customerPhone || !customerAddress) {
    return showToast("Lengkapi semua data pemesanan");
  }

  const items = cart.map(item => {
    const p = products.find(x => x.id === item.id);

    return {
      product_name: p.name,
      price: p.price,
      quantity: item.qty,
      subtotal: p.price * item.qty,
      size: item.size
    };
  });

  const total = items.reduce((sum, item) => sum + item.subtotal, 0);

  const button = document.getElementById("checkout");
  button.disabled = true;
  button.textContent = "Menyimpan pesanan...";

  const waWindow = window.open("about:blank", "_blank");

  try {
    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        user_id: currentUser.id,
        customer_name: customerName,
        phone: customerPhone,
        address: customerAddress,
        total: total,
        status: "pending"
      })
      .select("id")
      .single();

    if (orderError) throw orderError;

    const orderItems = items.map(item => ({
      order_id: order.id,
      product_name: item.product_name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.subtotal,
      size: item.size
    }));

    const { error: itemsError } = await db
      .from("order_items")
      .insert(orderItems);

    if (itemsError) throw itemsError;

    let message = `Halo, saya ingin mengonfirmasi pesanan.\n`;
    message += `ID Pesanan: ${order.id}\n`;
    message += `Nama: ${customerName}\n`;
    message += `WhatsApp: ${customerPhone}\n`;
    message += `Alamat: ${customerAddress}\n\n`;

    items.forEach(item => {
      message += `- ${item.product_name} | Ukuran ${item.size} | ${item.quantity} pcs | ${rupiah(item.subtotal)}\n`;
    });

    message += `\nTotal: ${rupiah(total)}`;

    const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;

    cart = [];
    saveCart();
    renderCart();

    document.getElementById("customerName").value = "";
    document.getElementById("customerPhone").value = "";
    document.getElementById("customerAddress").value = "";

    showToast("Pesanan berhasil disimpan!");

    if (waWindow) {
      waWindow.location.href = waUrl;
    } else {
      window.location.href = waUrl;
    }

  } catch (error) {
    console.error("Checkout error:", error);

    if (waWindow) waWindow.close();

    showToast("Gagal menyimpan: " + error.message);

  } finally {
    button.disabled = false;
    button.textContent = "Simpan Pesanan & Lanjut WhatsApp";
  }
}
document.getElementById("checkout").addEventListener("click", checkout);
