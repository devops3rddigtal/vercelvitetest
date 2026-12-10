import { useEffect, useState } from "react";
import api from "../api/axios";

const empty = { name: "", description: "", price: "", stock: "" };

export default function Products() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // resets the file input
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const { data } = await api.get("/products", { params: { search } });
    setItems(data.items);
  };

  useEffect(() => {
    load();
  }, [search]);

  const reset = () => {
    setForm(empty);
    setFile(null);
    setFileKey((k) => k + 1);
    setEditingId(null);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");

    const body = new FormData();
    body.append("name", form.name);
    body.append("description", form.description);
    body.append("price", form.price);
    body.append("stock", form.stock);
    if (file) body.append("image", file);

    try {
      if (editingId) await api.put(`/products/${editingId}`, body);
      else await api.post("/products", body);
      reset();
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save product");
    }
  };

  const edit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description,
      price: p.price,
      stock: p.stock,
    });
    setFile(null);
    setFileKey((k) => k + 1);
  };

  const remove = async (id) => {
    if (!confirm("Delete this product?")) return;
    await api.delete(`/products/${id}`);
    load();
  };

  return (
    <div style={{ maxWidth: 800, margin: "20px auto", padding: 16 }}>
      <h2>Products</h2>

      <form onSubmit={save} style={{ display: "grid", gap: 8, marginBottom: 24 }}>
        {error && <p style={{ color: "crimson", margin: 0 }}>{error}</p>}
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          placeholder="Price"
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
        <input
          placeholder="Stock"
          type="number"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: e.target.value })}
        />
        <label>
          Image (JPG, PNG, WEBP or GIF, max 4 MB){editingId && " - leave empty to keep current"}
          <input
            key={fileKey}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setFile(e.target.files[0] || null)}
            style={{ display: "block", marginTop: 4 }}
          />
        </label>
        {file && (
          <img
            src={URL.createObjectURL(file)}
            alt="preview"
            style={{ width: 80, height: 80, objectFit: "cover" }}
          />
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">{editingId ? "Update" : "Add"} product</button>
          {editingId && (
            <button type="button" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <input
        placeholder="Search..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 12, width: "100%" }}
      />

      <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Image</th>
            <th>Name</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id}>
              <td>
                {p.imageUrl ? (
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    style={{ width: 56, height: 56, objectFit: "cover" }}
                  />
                ) : (
                  "-"
                )}
              </td>
              <td>{p.name}</td>
              <td>{p.price}</td>
              <td>{p.stock}</td>
              <td>
                <button onClick={() => edit(p)}>Edit</button>{" "}
                <button onClick={() => remove(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
