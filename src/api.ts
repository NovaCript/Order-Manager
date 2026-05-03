const API_URL = '/api';

export async function fetchOrders() {
  const res = await fetch(`${API_URL}/orders`);
  if (!res.ok) throw new Error("Failed to fetch orders");
  return res.json();
}

export async function fetchOrderDetails(id: number) {
  const res = await fetch(`${API_URL}/orders/${id}`);
  if (!res.ok) throw new Error("Failed to fetch order details");
  return res.json();
}

export async function createOrder(data: any) {
  const res = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to create order");
  return res.json();
}

export async function updateOrder(id: number, data: any) {
  const res = await fetch(`${API_URL}/orders/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to update order");
  return res.json();
}

export async function updateOrderStatus(id: number, status: string) {
  const res = await fetch(`${API_URL}/orders/${id}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error("Failed to update status");
  return res.json();
}

export async function deleteOrder(id: number) {
  const res = await fetch(`${API_URL}/orders/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete order");
  return res.json();
}

export async function restoreOrder(id: number) {
  const res = await fetch(`${API_URL}/orders/${id}/restore`, { method: "PUT" });
  if (!res.ok) throw new Error("Failed to restore order");
  return res.json();
}

export async function addComment(orderId: number, text: string) {
  const res = await fetch(`${API_URL}/orders/${orderId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  if (!res.ok) throw new Error("Failed to add comment");
  return res.json();
}

export async function uploadPhoto(orderId: number, file: File, type: string) {
  const formData = new FormData();
  formData.append("photo", file);
  formData.append("type", type);
  const res = await fetch(`${API_URL}/orders/${orderId}/photos`, {
    method: "POST",
    body: formData
  });
  if (!res.ok) throw new Error("Failed to upload photo");
  return res.json();
}

export async function deletePhoto(photoId: number) {
  const res = await fetch(`${API_URL}/photos/${photoId}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete photo");
  return res.json();
}
